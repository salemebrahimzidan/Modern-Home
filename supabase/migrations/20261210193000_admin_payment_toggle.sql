-- Admins can switch a payment between paid and not paid, including after it was
-- already reviewed. "Not paid" returns cash-on-delivery to pending and Vodafone
-- Cash to awaiting verification. Apply this file in the Supabase SQL Editor.

CREATE OR REPLACE FUNCTION public.admin_review_payment(
  p_order_id uuid,
  p_status public.payment_status,
  p_customer_message text DEFAULT '',
  p_internal_note text DEFAULT ''
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_order public.orders%ROWTYPE;
  v_payment public.payments%ROWTYPE;
  v_message text := COALESCE(pg_catalog.btrim(p_customer_message), '');
  v_note text := COALESCE(pg_catalog.btrim(p_internal_note), '');
  v_next public.payment_status;
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'ADMIN_REQUIRED' USING ERRCODE = '42501';
  END IF;

  IF char_length(v_message) > 300 OR char_length(v_note) > 500 THEN
    RAISE EXCEPTION 'NOTE_TOO_LONG' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT *
  INTO v_payment
  FROM public.payments
  WHERE order_id = v_order.id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF p_status = 'paid' THEN
    v_next := 'paid';
  ELSIF p_status IN ('pending', 'awaiting_verification', 'rejected') THEN
    v_next := CASE
      WHEN v_payment.method = 'cod' THEN 'pending'::public.payment_status
      ELSE 'awaiting_verification'::public.payment_status
    END;
  ELSE
    RAISE EXCEPTION 'INVALID_PAYMENT_TRANSITION' USING ERRCODE = '22023';
  END IF;

  IF v_payment.status = 'cancelled' OR (v_order.status = 'cancelled' AND v_next = 'paid') THEN
    RAISE EXCEPTION 'ORDER_CANCELLED' USING ERRCODE = '22023';
  END IF;

  IF v_payment.method = 'vodafone_cash'
    AND v_next = 'paid'
    AND (v_payment.sender_phone IS NULL OR v_payment.transfer_reference IS NULL)
  THEN
    RAISE EXCEPTION 'PAYMENT_PROOF_REQUIRED' USING ERRCODE = '22023';
  END IF;

  IF v_payment.status = v_next THEN
    RETURN;
  END IF;

  PERFORM pg_catalog.set_config('app.payment_review', 'on', true);

  UPDATE public.payments
  SET
    status = v_next,
    customer_message = v_message
  WHERE id = v_payment.id;

  INSERT INTO public.payment_audit (payment_id, actor_id, from_status, to_status, internal_note)
  VALUES (v_payment.id, v_actor, v_payment.status, v_next, v_note);
END;
$$;

COMMENT ON FUNCTION public.admin_review_payment(uuid, public.payment_status, text, text) IS
  'Admin switch between paid and not paid. Not paid is pending for cash on delivery and awaiting verification for Vodafone Cash.';
