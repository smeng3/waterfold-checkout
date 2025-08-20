-- Create invoice_tags table
CREATE TABLE IF NOT EXISTS invoice_tags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add tags column to invoices table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'invoices' AND column_name = 'tags') THEN
        ALTER TABLE invoices ADD COLUMN tags TEXT[] DEFAULT '{}';
    END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_invoices_order_id ON invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_tags ON invoices USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_invoice_tags_name ON invoice_tags(name);

-- Insert system tags with proper error handling
INSERT INTO invoice_tags (id, name, color, is_system) VALUES 
    ('tag_deposit', 'Deposit', '#3B82F6', true),
    ('tag_final', 'Final Payment', '#F97316', true),
    ('tag_extended', 'Extended Payment Date', '#10B981', true)
ON CONFLICT (name) DO NOTHING;
