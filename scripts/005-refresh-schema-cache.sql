-- Force refresh of Supabase schema cache
-- This helps resolve column recognition issues

-- First verify the column exists
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'invoices' 
AND column_name = 'stripe_session_id';

-- Update a test record to verify the column works
-- (This will fail gracefully if no records exist)
UPDATE invoices 
SET stripe_session_id = stripe_session_id 
WHERE id = (SELECT id FROM invoices LIMIT 1);

-- Create a simple test function that uses the column
CREATE OR REPLACE FUNCTION test_stripe_session_column()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    result TEXT;
BEGIN
    -- Try to select from the column
    SELECT 'Column exists and is accessible' INTO result
    FROM invoices 
    WHERE stripe_session_id IS NULL OR stripe_session_id IS NOT NULL
    LIMIT 1;
    
    IF result IS NULL THEN
        result := 'Column exists but table is empty';
    END IF;
    
    RETURN result;
EXCEPTION
    WHEN OTHERS THEN
        RETURN 'Column access failed: ' || SQLERRM;
END;
$$;

-- Test the column access
SELECT test_stripe_session_column() as column_test_result;

-- Clean up test function
DROP FUNCTION IF EXISTS test_stripe_session_column();

-- Show final verification
SELECT 
    'Schema refresh complete' as status,
    COUNT(*) as total_columns
FROM information_schema.columns 
WHERE table_name = 'invoices';
