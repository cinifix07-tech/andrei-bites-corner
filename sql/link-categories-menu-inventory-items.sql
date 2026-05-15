-- Links categories/menu/inventory_items and auto-manages stock status in Supabase.
-- Run this in Supabase SQL Editor.

DO $$
BEGIN
  IF to_regclass('public.inventory_items') IS NULL THEN
    RAISE NOTICE 'public.inventory_items does not exist. Skipping migration.';
    RETURN;
  END IF;

  ALTER TABLE public.inventory_items
    ADD COLUMN IF NOT EXISTS category_id bigint;

  ALTER TABLE public.inventory_items
    ADD COLUMN IF NOT EXISTS low_stock_threshold integer DEFAULT 20;

  ALTER TABLE public.inventory_items
    ADD COLUMN IF NOT EXISTS status text;
END;
$$;

DO $$
BEGIN
  IF to_regclass('public.inventory_items') IS NULL OR to_regclass('public.categories') IS NULL THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'categories'
      AND column_name = 'category_id'
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint
      WHERE conname = 'inventory_items_category_id_fkey'
    ) THEN
      ALTER TABLE public.inventory_items
        ADD CONSTRAINT inventory_items_category_id_fkey
        FOREIGN KEY (category_id)
        REFERENCES public.categories(category_id)
        ON UPDATE CASCADE
        ON DELETE SET NULL;
    END IF;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.inventory_items_sync_status()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  resolved_stock numeric;
  resolved_threshold integer;
BEGIN
  resolved_stock := COALESCE(
    NEW.current_stock_production,
    NEW.current_stock,
    NEW.stock,
    NEW.quantity,
    0
  );

  resolved_threshold := GREATEST(1, COALESCE(NEW.low_stock_threshold, 20));

  IF resolved_stock <= 0 THEN
    NEW.status := 'Out of Stock';
  ELSIF resolved_stock <= resolved_threshold THEN
    NEW.status := 'Low Stock';
  ELSE
    NEW.status := 'In Stock';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_inventory_items_sync_status ON public.inventory_items;
CREATE TRIGGER trg_inventory_items_sync_status
BEFORE INSERT OR UPDATE ON public.inventory_items
FOR EACH ROW
EXECUTE FUNCTION public.inventory_items_sync_status();

UPDATE public.inventory_items
SET status = CASE
  WHEN COALESCE(current_stock_production, current_stock, stock, quantity, 0) <= 0 THEN 'Out of Stock'
  WHEN COALESCE(current_stock_production, current_stock, stock, quantity, 0) <= GREATEST(1, COALESCE(low_stock_threshold, 20)) THEN 'Low Stock'
  ELSE 'In Stock'
END;
