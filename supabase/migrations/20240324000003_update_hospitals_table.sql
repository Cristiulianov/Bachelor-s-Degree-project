-- Add chain_id column to hospitals table
ALTER TABLE hospitals 
ADD COLUMN IF NOT EXISTS chain_id UUID REFERENCES hospital_chains(id);

-- Enable RLS if not already enabled
ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON hospitals;
DROP POLICY IF EXISTS "Enable all for admin users" ON hospitals;

-- Create policies for hospitals table
CREATE POLICY "Enable read access for authenticated users"
    ON hospitals
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Enable all for admin users"
    ON hospitals
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 
            FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Make sure the trigger function exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at if it doesn't exist
DROP TRIGGER IF EXISTS update_hospitals_updated_at ON hospitals;
CREATE TRIGGER update_hospitals_updated_at
    BEFORE UPDATE ON hospitals
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions
GRANT ALL ON hospitals TO authenticated; 