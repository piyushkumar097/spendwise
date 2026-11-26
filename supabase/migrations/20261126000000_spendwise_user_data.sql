-- SpendWise per-user storage. This is additive and does not alter existing tables.
CREATE TABLE IF NOT EXISTS public.spendwise_user_data (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(payload) = 'object'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.spendwise_user_data ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.spendwise_user_data FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.spendwise_user_data TO authenticated;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'spendwise_user_data'
          AND policyname = 'Users manage only their SpendWise data'
    ) THEN
        CREATE POLICY "Users manage only their SpendWise data"
            ON public.spendwise_user_data
            FOR ALL
            TO authenticated
            USING ((SELECT auth.uid()) = user_id)
            WITH CHECK ((SELECT auth.uid()) = user_id);
    END IF;
END;
$$;
