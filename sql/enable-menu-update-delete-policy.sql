-- Enables UPDATE and DELETE access for Menu rows when Row Level Security is enabled.
-- Run this in Supabase SQL Editor if edit/delete actions return "No matching row"
-- while rows are still visible in SELECT queries.

DO $$
BEGIN
  IF to_regclass('public."Menu"') IS NOT NULL THEN
    ALTER TABLE public."Menu" ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS menu_update_all_roles ON public."Menu";
    CREATE POLICY menu_update_all_roles
      ON public."Menu"
      FOR UPDATE
      TO anon, authenticated
      USING (true)
      WITH CHECK (true);

    DROP POLICY IF EXISTS menu_delete_all_roles ON public."Menu";
    CREATE POLICY menu_delete_all_roles
      ON public."Menu"
      FOR DELETE
      TO anon, authenticated
      USING (true);
  END IF;
END $$;
