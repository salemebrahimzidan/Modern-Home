-- Guest checkout without auth.users / anonymous sign-in.
-- Orders may have null user_id and a secret guest_access_token for later lookup.

ALTER TABLE public.orders
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS guest_access_token uuid;

COMMENT ON COLUMN public.orders.guest_access_token IS
  'Secret token returned to guest shoppers so they can view the order without an account.';

CREATE UNIQUE INDEX IF NOT EXISTS orders_guest_access_token_uidx
  ON public.orders (guest_access_token)
  WHERE guest_access_token IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS orders_guest_idempotency_uidx
  ON public.orders (idempotency_key)
  WHERE user_id IS NULL;

CREATE OR REPLACE FUNCTION public.protect_order_items()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP <> 'INSERT'
    OR pg_catalog.current_setting('app.checkout', true) IS DISTINCT FROM 'on'
  THEN
    RAISE EXCEPTION 'ORDER_ITEM_LOCKED' USING ERRCODE = '42501';
  END IF;

  IF NEW.currency IS DISTINCT FROM 'EGP'
    OR NOT EXISTS (
      SELECT 1
      FROM public.orders
      WHERE id = NEW.order_id
        AND user_id IS NOT DISTINCT FROM auth.uid()
    )
    OR NOT EXISTS (
      SELECT 1
      FROM public.product_variants AS variant
      JOIN public.products AS product ON product.id = variant.product_id
      JOIN public.categories AS category ON category.id = product.category_id
      WHERE variant.id = NEW.variant_id
        AND product.id = NEW.product_id
        AND variant.is_active
        AND product.is_visible
        AND category.is_visible
        AND variant.stock_quantity >= NEW.quantity
        AND variant.color = NEW.color
        AND variant.size = NEW.size
        AND variant.sku IS NOT DISTINCT FROM NEW.sku
        AND COALESCE(variant.price_egp, product.price_egp) = NEW.unit_price_egp
        AND product.slug = NEW.product_slug
        AND product.name_ar = NEW.product_name_ar
        AND product.name_en = NEW.product_name_en
        AND product.currency = 'EGP'
    )
  THEN
    RAISE EXCEPTION 'ORDER_ITEM_PRICE_MISMATCH' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.protect_order_status_events()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP <> 'INSERT'
    OR pg_catalog.current_setting('app.order_status', true) IS DISTINCT FROM 'on'
  THEN
    RAISE EXCEPTION 'ORDER_HISTORY_LOCKED' USING ERRCODE = '42501';
  END IF;

  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.from_status IS NOT NULL
    OR NEW.to_status IS DISTINCT FROM 'pending'
    OR NEW.customer_message <> ''
    OR NOT EXISTS (
      SELECT 1
      FROM public.orders
      WHERE id = NEW.order_id
        AND user_id IS NOT DISTINCT FROM auth.uid()
    )
  THEN
    RAISE EXCEPTION 'ORDER_HISTORY_LOCKED' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.checkout_guest_order(
  p_delivery jsonb,
  p_lines jsonb,
  p_payment_method public.payment_method,
  p_idempotency_key uuid,
  p_customer_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.orders%ROWTYPE;
  v_order_id uuid;
  v_token uuid;
  v_reference text;
  v_note text := COALESCE(pg_catalog.btrim(p_customer_note), '');
  v_subtotal numeric(12, 2) := 0;
  v_seen integer := 0;
  v_item_count integer := 0;
  v_lines_total numeric(12, 2) := 0;
  v_lines_count integer := 0;
  v_updated integer := 0;
  v_attempt integer := 0;
  v_line record;
  v_variant public.product_variants%ROWTYPE;
  v_product public.products%ROWTYPE;
  v_price numeric(12, 2);
  v_category_visible boolean;
  v_name text := COALESCE(pg_catalog.btrim(p_delivery ->> 'recipient_name'), '');
  v_phone text := regexp_replace(COALESCE(p_delivery ->> 'phone', ''), '[[:space:]-]', '', 'g');
  v_governorate text := COALESCE(pg_catalog.btrim(p_delivery ->> 'governorate'), '');
  v_city text := COALESCE(pg_catalog.btrim(p_delivery ->> 'city'), '');
  v_area text := COALESCE(pg_catalog.btrim(p_delivery ->> 'area'), '');
  v_street text := COALESCE(pg_catalog.btrim(p_delivery ->> 'street'), '');
  v_building text := COALESCE(pg_catalog.btrim(p_delivery ->> 'building'), '');
  v_floor text := COALESCE(pg_catalog.btrim(p_delivery ->> 'floor'), '');
  v_apartment text := COALESCE(pg_catalog.btrim(p_delivery ->> 'apartment'), '');
  v_landmark text := COALESCE(pg_catalog.btrim(p_delivery ->> 'landmark'), '');
  v_delivery_notes text := COALESCE(pg_catalog.btrim(p_delivery ->> 'notes'), '');
  v_normalized jsonb;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'USE_AUTHENTICATED_CHECKOUT' USING ERRCODE = '22023';
  END IF;

  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'IDEMPOTENCY_KEY_REQUIRED' USING ERRCODE = '22023';
  END IF;

  IF p_payment_method IS NULL THEN
    RAISE EXCEPTION 'PAYMENT_METHOD_REQUIRED' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_lines) IS DISTINCT FROM 'array' OR jsonb_array_length(p_lines) < 1 THEN
    RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = 'P0002';
  END IF;

  IF char_length(v_note) > 500
    OR char_length(v_name) NOT BETWEEN 1 AND 120
    OR char_length(v_governorate) NOT BETWEEN 1 AND 80
    OR char_length(v_city) NOT BETWEEN 1 AND 80
    OR char_length(v_area) > 80
    OR char_length(v_street) NOT BETWEEN 1 AND 200
    OR char_length(v_building) > 40
    OR char_length(v_floor) > 20
    OR char_length(v_apartment) > 20
    OR char_length(v_landmark) > 160
    OR char_length(v_delivery_notes) > 500
    OR v_phone !~ '^(?:\+?20|0)?1[0125][0-9]{8}$'
  THEN
    RAISE EXCEPTION 'DELIVERY_INVALID' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_existing
  FROM public.orders
  WHERE user_id IS NULL
    AND idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'order_id', v_existing.id,
      'access_token', v_existing.guest_access_token,
      'reference', v_existing.reference
    );
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    871235,
    pg_catalog.hashtext(p_idempotency_key::text)
  );

  -- Merge duplicate variant lines from the client payload.
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'variant_id', merged.variant_id,
    'quantity', merged.quantity
  ) ORDER BY merged.variant_id), '[]'::jsonb)
  INTO v_normalized
  FROM (
    SELECT
      (line.value ->> 'variant_id')::uuid AS variant_id,
      sum((line.value ->> 'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_lines) AS line(value)
    GROUP BY (line.value ->> 'variant_id')::uuid
  ) AS merged
  WHERE merged.variant_id IS NOT NULL
    AND merged.quantity BETWEEN 1 AND 99;

  IF jsonb_typeof(v_normalized) IS DISTINCT FROM 'array' OR jsonb_array_length(v_normalized) < 1 THEN
    RAISE EXCEPTION 'CART_INVALID' USING ERRCODE = 'P0002';
  END IF;

  SELECT count(*) INTO v_item_count FROM jsonb_array_elements(v_normalized);
  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = 'P0002';
  END IF;

  PERFORM 1
  FROM public.product_variants
  WHERE id IN (
    SELECT (value ->> 'variant_id')::uuid
    FROM jsonb_array_elements(v_normalized)
  )
  ORDER BY id
  FOR UPDATE;

  FOR v_line IN
    SELECT
      (value ->> 'variant_id')::uuid AS variant_id,
      (value ->> 'quantity')::integer AS quantity
    FROM jsonb_array_elements(v_normalized)
    ORDER BY 1
  LOOP
    SELECT * INTO v_variant FROM public.product_variants WHERE id = v_line.variant_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'PRODUCT_UNAVAILABLE' USING ERRCODE = 'P0002';
    END IF;

    SELECT * INTO v_product FROM public.products WHERE id = v_variant.product_id;
    SELECT is_visible INTO v_category_visible FROM public.categories WHERE id = v_product.category_id;

    v_price := COALESCE(v_variant.price_egp, v_product.price_egp);

    IF v_variant.is_active IS NOT TRUE
      OR v_product.is_visible IS NOT TRUE
      OR v_category_visible IS NOT TRUE
      OR v_price IS NULL
      OR v_price <= 0
      OR v_product.currency IS DISTINCT FROM 'EGP'
    THEN
      RAISE EXCEPTION 'PRODUCT_UNAVAILABLE' USING ERRCODE = 'P0002';
    END IF;

    IF v_line.quantity > v_variant.stock_quantity THEN
      RAISE EXCEPTION 'INSUFFICIENT_STOCK' USING ERRCODE = 'P0002';
    END IF;

    v_subtotal := v_subtotal + round(v_price * v_line.quantity, 2);
    v_seen := v_seen + 1;
  END LOOP;

  IF v_seen <> v_item_count OR v_subtotal <= 0 THEN
    RAISE EXCEPTION 'CART_INVALID' USING ERRCODE = 'P0002';
  END IF;

  PERFORM pg_catalog.set_config('app.checkout', 'on', true);
  PERFORM pg_catalog.set_config('app.order_status', 'on', true);

  v_token := gen_random_uuid();

  <<insert_order>>
  LOOP
    v_attempt := v_attempt + 1;
    IF v_attempt > 5 THEN
      RAISE EXCEPTION 'ORDER_REFERENCE_EXHAUSTED' USING ERRCODE = 'P0001';
    END IF;

    v_reference := public.generate_order_reference();

    BEGIN
      INSERT INTO public.orders (
        user_id,
        address_id,
        reference,
        idempotency_key,
        guest_access_token,
        status,
        payment_method,
        currency,
        subtotal_egp,
        shipping_egp,
        total_egp,
        customer_note,
        recipient_name,
        recipient_phone,
        delivery_governorate,
        delivery_city,
        delivery_area,
        delivery_street,
        delivery_building,
        delivery_floor,
        delivery_apartment,
        delivery_landmark,
        delivery_notes
      )
      VALUES (
        NULL,
        NULL,
        v_reference,
        p_idempotency_key,
        v_token,
        'pending',
        p_payment_method,
        'EGP',
        v_subtotal,
        0,
        v_subtotal,
        v_note,
        v_name,
        v_phone,
        v_governorate,
        v_city,
        v_area,
        v_street,
        v_building,
        v_floor,
        v_apartment,
        v_landmark,
        v_delivery_notes
      )
      RETURNING id INTO v_order_id;

      EXIT insert_order;
    EXCEPTION
      WHEN unique_violation THEN
        SELECT *
        INTO v_existing
        FROM public.orders
        WHERE user_id IS NULL
          AND idempotency_key = p_idempotency_key;

        IF FOUND THEN
          RETURN jsonb_build_object(
            'order_id', v_existing.id,
            'access_token', v_existing.guest_access_token,
            'reference', v_existing.reference
          );
        END IF;
    END;
  END LOOP insert_order;

  INSERT INTO public.order_items (
    order_id,
    product_id,
    variant_id,
    product_slug,
    product_name_ar,
    product_name_en,
    color,
    size,
    sku,
    unit_price_egp,
    quantity,
    line_total_egp,
    currency
  )
  SELECT
    v_order_id,
    product.id,
    variant.id,
    product.slug,
    product.name_ar,
    product.name_en,
    variant.color,
    variant.size,
    variant.sku,
    COALESCE(variant.price_egp, product.price_egp),
    (line.value ->> 'quantity')::integer,
    round(
      COALESCE(variant.price_egp, product.price_egp) * (line.value ->> 'quantity')::integer,
      2
    ),
    'EGP'
  FROM jsonb_array_elements(v_normalized) AS line(value)
  JOIN public.product_variants AS variant
    ON variant.id = (line.value ->> 'variant_id')::uuid
  JOIN public.products AS product ON product.id = variant.product_id;

  SELECT COALESCE(sum(line_total_egp), 0), count(*)
  INTO v_lines_total, v_lines_count
  FROM public.order_items
  WHERE order_id = v_order_id;

  IF v_lines_count <> v_seen OR v_lines_total IS DISTINCT FROM v_subtotal THEN
    RAISE EXCEPTION 'ORDER_TOTAL_MISMATCH' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.product_variants AS variant
  SET stock_quantity = variant.stock_quantity - (line.value ->> 'quantity')::integer
  FROM jsonb_array_elements(v_normalized) AS line(value)
  WHERE variant.id = (line.value ->> 'variant_id')::uuid
    AND variant.stock_quantity >= (line.value ->> 'quantity')::integer;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated <> v_seen THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.payments (order_id, method, status, amount_egp, currency)
  VALUES (
    v_order_id,
    p_payment_method,
    CASE p_payment_method
      WHEN 'vodafone_cash' THEN 'awaiting_verification'::public.payment_status
      ELSE 'pending'::public.payment_status
    END,
    v_subtotal,
    'EGP'
  );

  INSERT INTO public.order_status_events (order_id, from_status, to_status, customer_message)
  VALUES (v_order_id, NULL, 'pending', '');

  INSERT INTO public.order_audit_log (order_id, actor_id, from_status, to_status, internal_note)
  VALUES (v_order_id, NULL, NULL, 'pending', 'guest checkout');

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'access_token', v_token,
    'reference', v_reference
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.fetch_guest_order(
  p_order_id uuid,
  p_access_token uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_payment public.payments%ROWTYPE;
BEGIN
  IF p_order_id IS NULL OR p_access_token IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT *
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
    AND guest_access_token = p_access_token
    AND user_id IS NULL;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_payment FROM public.payments WHERE order_id = v_order.id;

  RETURN jsonb_build_object(
    'id', v_order.id,
    'reference', v_order.reference,
    'status', v_order.status,
    'payment_method', v_order.payment_method,
    'total_egp', v_order.total_egp,
    'created_at', v_order.created_at,
    'recipient_name', v_order.recipient_name,
    'recipient_phone', v_order.recipient_phone,
    'delivery_street', v_order.delivery_street,
    'delivery_city', v_order.delivery_city,
    'delivery_area', v_order.delivery_area,
    'delivery_governorate', v_order.delivery_governorate,
    'delivery_building', v_order.delivery_building,
    'delivery_floor', v_order.delivery_floor,
    'delivery_apartment', v_order.delivery_apartment,
    'delivery_landmark', v_order.delivery_landmark,
    'delivery_notes', v_order.delivery_notes,
    'payment_status', v_payment.status,
    'transfer_reference', v_payment.transfer_reference,
    'items', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', item.id,
        'product_name_ar', item.product_name_ar,
        'product_name_en', item.product_name_en,
        'color', item.color,
        'size', item.size,
        'sku', item.sku,
        'unit_price_egp', item.unit_price_egp,
        'quantity', item.quantity,
        'line_total_egp', item.line_total_egp
      ) ORDER BY item.id)
      FROM public.order_items AS item
      WHERE item.order_id = v_order.id
    ), '[]'::jsonb),
    'events', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', event.id,
        'to_status', event.to_status,
        'customer_message', event.customer_message,
        'created_at', event.created_at
      ) ORDER BY event.created_at)
      FROM public.order_status_events AS event
      WHERE event.order_id = v_order.id
    ), '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_guest_vodafone_cash_proof(
  p_order_id uuid,
  p_access_token uuid,
  p_sender_phone text,
  p_transfer_reference text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone text := regexp_replace(COALESCE(p_sender_phone, ''), '[[:space:]-]', '', 'g');
  v_reference text := pg_catalog.btrim(COALESCE(p_transfer_reference, ''));
  v_updated integer := 0;
BEGIN
  IF p_order_id IS NULL OR p_access_token IS NULL THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_phone !~ '^(?:\+?20|0)?1[0125][0-9]{8}$' THEN
    RAISE EXCEPTION 'SENDER_PHONE_INVALID' USING ERRCODE = '22023';
  END IF;

  IF char_length(v_reference) < 4 OR char_length(v_reference) > 80 THEN
    RAISE EXCEPTION 'TRANSFER_REFERENCE_INVALID' USING ERRCODE = '22023';
  END IF;

  UPDATE public.payments AS payment
  SET
    sender_phone = v_phone,
    transfer_reference = v_reference,
    proof_submitted_at = now(),
    status = 'awaiting_verification',
    updated_at = now()
  FROM public.orders AS customer_order
  WHERE payment.order_id = p_order_id
    AND customer_order.id = p_order_id
    AND customer_order.guest_access_token = p_access_token
    AND customer_order.user_id IS NULL
    AND customer_order.payment_method = 'vodafone_cash'
    AND payment.method = 'vodafone_cash'
    AND payment.status IN ('pending', 'awaiting_verification', 'rejected');

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated = 0 THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.checkout_guest_order(jsonb, jsonb, public.payment_method, uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.fetch_guest_order(uuid, uuid)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.submit_guest_vodafone_cash_proof(uuid, uuid, text, text)
  FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.checkout_guest_order(jsonb, jsonb, public.payment_method, uuid, text) TO anon;
GRANT EXECUTE ON FUNCTION public.fetch_guest_order(uuid, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_guest_vodafone_cash_proof(uuid, uuid, text, text) TO anon, authenticated;
