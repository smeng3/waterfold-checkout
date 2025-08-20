-- Create invoice_tags table
CREATE TABLE IF NOT EXISTS invoice_tags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Update invoices table structure
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_invoices_order_id ON invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_tags ON invoices USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_invoice_tags_name ON invoice_tags(name);

-- Insert system tags
INSERT INTO invoice_tags (id, name, color, is_system) VALUES 
    ('tag_deposit', 'Deposit', '#3B82F6', true),
    ('tag_final', 'Final Payment', '#F97316', true),
    ('tag_extended', 'Extended Payment Date', '#10B981', true)
ON CONFLICT (name) DO NOTHING;
