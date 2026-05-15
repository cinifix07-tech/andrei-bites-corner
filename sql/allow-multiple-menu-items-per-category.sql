-- Allows multiple menu items to share the same category.
-- Run this once in Supabase SQL Editor.

DO $$
BEGIN
  IF to_regclass('public."Menu"') IS NOT NULL THEN
    IF EXISTS (
      SELECT 1
      FROM pg_constraint c
      JOIN pg_class t ON c.conrelid = t.oid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      WHERE n.nspname = 'public'
        AND t.relname = 'Menu'
        AND c.conname = 'Menu_category_id_key'
    ) THEN
      ALTER TABLE public."Menu" DROP CONSTRAINT "Menu_category_id_key";
    END IF;

    CREATE INDEX IF NOT EXISTS idx_menu_category_id ON public."Menu"(category_id);
  END IF;
END $$;
