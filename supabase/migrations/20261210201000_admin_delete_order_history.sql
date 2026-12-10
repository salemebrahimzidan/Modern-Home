-- Guest checkout replaced the order history and item guards and dropped the
-- admin-delete exception. Deleting an order then stops on ORDER_HISTORY_LOCKED.
-- Apply this file in the Supabase SQL Editor.

CREATE OR REPLACE FUNCTION public.protect_order_items()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' AND pg_catalog.current_setting('app.order_delete', true) = 'on' THEN
    RETURN OLD;
  END IF;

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
  IF TG_OP = 'DELETE' AND pg_catalog.current_setting('app.order_delete', true) = 'on' THEN
    RETURN OLD;
  END IF;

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
