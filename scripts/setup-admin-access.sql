-- Create admin_access table if it doesn't exist
CREATE TABLE IF NOT EXISTS admin_access (
    id SERIAL PRIMARY KEY,
    passcode TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert a default admin passcode (change this!)
INSERT INTO admin_access (passcode) VALUES ('admin123') 
ON CONFLICT DO NOTHING;

-- Verify the setup
SELECT 'Admin access table created successfully!' as status;
SELECT COUNT(*) as passcode_count FROM admin_access;
