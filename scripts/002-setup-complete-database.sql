-- Complete database setup script for Stripe Payment Gateway
-- Run this in your Supabase SQL Editor

-- 1. Create invoice_tags table
CREATE TABLE IF NOT EXISTS invoice_tags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Add tags column to invoices table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'invoices' AND column_name = 'tags') THEN
        ALTER TABLE invoices ADD COLUMN tags TEXT[] DEFAULT '{}';
        RAISE NOTICE 'Added tags column to invoices table';
    ELSE
        RAISE NOTICE 'Tags column already exists in invoices table';
    END IF;
END $$;

-- 3. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_invoices_order_id ON invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_tags ON invoices USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_invoice_tags_name ON invoice_tags(name);

-- 4. Insert system tags
INSERT INTO invoice_tags (id, name, color, is_system) VALUES 
    ('tag_deposit', 'Deposit', '#3B82F6', true),
    ('tag_final', 'Final Payment', '#F97316', true),
    ('tag_extended', 'Extended Payment Date', '#10B981', true)
ON CONFLICT (name) DO NOTHING;

-- 5. Verify setup
SELECT 'Setup completed successfully!' as status;
SELECT 'System tags created:' as info;
SELECT name, color, is_system FROM invoice_tags WHERE is_system = true;
