-- Add stripe_session_id column to invoices table
-- Run this in Supabase SQL Editor

-- First, check if the column already exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'stripe_session_id'
        AND table_schema = 'public'
    ) THEN
        -- Add the column
        ALTER TABLE public.invoices ADD COLUMN stripe_session_id TEXT;
        
        -- Add an index for performance
        CREATE INDEX idx_invoices_stripe_session_id ON public.invoices(stripe_session_id);
        
        RAISE NOTICE 'Successfully added stripe_session_id column to invoices table';
    ELSE
        RAISE NOTICE 'stripe_session_id column already exists in invoices table';
    END IF;
    
    -- Refresh the schema cache
    NOTIFY pgrst, 'reload schema';
    
END $$;

-- Verify the column was added
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'invoices' 
AND table_schema = 'public'
ORDER BY ordinal_position;
