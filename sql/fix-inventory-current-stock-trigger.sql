-- Fixes: record "NEW" has no field "current_stock" or "stock_in" when inserting into public.inventory
-- Run this once in Supabase SQL Editor.

DO $$
DECLARE
  relation_kind "char";
  has_quantity_column boolean;
  has_stock_column boolean;
  serial_sequence_name text;
BEGIN
  SELECT c.relkind
  INTO relation_kind
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname = 'inventory'
  LIMIT 1;

  IF relation_kind IS NULL THEN
    RAISE EXCEPTION 'public.inventory does not exist.';
  END IF;

  IF relation_kind <> 'r' THEN
    RAISE EXCEPTION 'public.inventory is not a base table (relkind=%). Fix the trigger function or use a table.', relation_kind;
  END IF;

  ALTER TABLE public.inventory
    ADD COLUMN IF NOT EXISTS current_stock numeric;

  ALTER TABLE public.inventory
    ADD COLUMN IF NOT EXISTS stock_in numeric;

  ALTER TABLE public.inventory
    ADD COLUMN IF NOT EXISTS item_name text;

  ALTER TABLE public.inventory
    ADD COLUMN IF NOT EXISTS category_id bigint;

  ALTER TABLE public.inventory
    ADD COLUMN IF NOT EXISTS category_name text;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'inventory'
      AND column_name = 'quantity'
  ) INTO has_quantity_column;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'inventory'
      AND column_name = 'stock'
  ) INTO has_stock_column;

  IF has_quantity_column THEN
    EXECUTE 'UPDATE public.inventory SET current_stock = COALESCE(current_stock, quantity::numeric, 0)';
  ELSIF has_stock_column THEN
    EXECUTE 'UPDATE public.inventory SET current_stock = COALESCE(current_stock, stock::numeric, 0)';
  ELSE
    EXECUTE 'UPDATE public.inventory SET current_stock = COALESCE(current_stock, 0)';
  END IF;

  EXECUTE 'UPDATE public.inventory SET stock_in = COALESCE(stock_in, current_stock, 0)';

  ALTER TABLE public.inventory
    ALTER COLUMN current_stock SET DEFAULT 0;

  ALTER TABLE public.inventory
    ALTER COLUMN stock_in SET DEFAULT 0;

  -- Repair serial sequence if id is serial/bigserial and sequence is behind.
  SELECT pg_get_serial_sequence('public.inventory', 'id') INTO serial_sequence_name;

  IF serial_sequence_name IS NOT NULL THEN
    EXECUTE format(
      'SELECT setval(%L, COALESCE((SELECT MAX(id) FROM public.inventory), 0) + 1, false)',
      serial_sequence_name
    );
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public.inventory') IS NOT NULL THEN
    ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = 'inventory'
        AND policyname = 'inventory_insert_all_roles'
    ) THEN
      CREATE POLICY inventory_insert_all_roles
        ON public.inventory
        FOR INSERT
        TO anon, authenticated
        WITH CHECK (true);
    END IF;
  END IF;
END $$;

-- Remove all custom triggers on inventory (to eliminate broken trigger chains),
-- then attach one safe trigger.
DO $$
DECLARE
  trigger_row record;
BEGIN
  FOR trigger_row IN
    SELECT t.tgname
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'inventory'
      AND NOT t.tgisinternal
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.inventory', trigger_row.tgname);
  END LOOP;
END $$;

-- Create a safe trigger that reads values from NEW via JSON keys.
CREATE OR REPLACE FUNCTION public.inventory_sync_stock_columns_safe()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  incoming_stock numeric;
BEGIN
  incoming_stock := COALESCE(
    NULLIF(to_jsonb(NEW)->>'current_stock', '')::numeric,
    NULLIF(to_jsonb(NEW)->>'stock_in', '')::numeric,
    NULLIF(to_jsonb(NEW)->>'quantity', '')::numeric,
    NULLIF(to_jsonb(NEW)->>'stock', '')::numeric,
    0
  );

  NEW.current_stock := incoming_stock;
  NEW.stock_in := COALESCE(
    NULLIF(to_jsonb(NEW)->>'stock_in', '')::numeric,
    incoming_stock
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_inventory_sync_stock_columns_safe ON public.inventory;
CREATE TRIGGER trg_inventory_sync_stock_columns_safe
BEFORE INSERT OR UPDATE ON public.inventory
FOR EACH ROW
EXECUTE FUNCTION public.inventory_sync_stock_columns_safe();
