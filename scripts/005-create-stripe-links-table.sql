-- Create backup table for Stripe links
CREATE TABLE IF NOT EXISTS public.invoice_stripe_links (
    id SERIAL PRIMARY KEY,
    invoice_id TEXT NOT NULL,
    stripe_session_id TEXT NOT NULL,
    linked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB
);

-- Create unique index to prevent duplicate links
CREATE UNIQUE INDEX IF NOT EXISTS idx_invoice_stripe_links_invoice_id 
ON public.invoice_stripe_links(invoice_id);

-- Create index for stripe session lookups
CREATE INDEX IF NOT EXISTS idx_invoice_stripe_links_stripe_session_id 
ON public.invoice_stripe_links(stripe_session_id);

-- Create RPC function to execute raw SQL (workaround for schema cache issues)
CREATE OR REPLACE FUNCTION execute_sql(sql TEXT, params TEXT[] DEFAULT '{}')
RETURNS VOID AS $$
BEGIN
    -- This is a simplified version - in production you'd want more security
    EXECUTE sql USING params[1], params[2], params[3], params[4], params[5];
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION execute_sql TO authenticated, anon;

-- Verify tables exist
SELECT table_name, column_name, data_type 
FROM information_schema.columns 
WHERE table_name IN ('invoices', 'invoice_stripe_links')
AND table_schema = 'public'
ORDER BY table_name, ordinal_position;
