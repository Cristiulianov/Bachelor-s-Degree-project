-- Verifică dacă tabelele există și creează-le dacă nu
CREATE TABLE IF NOT EXISTS hospital_chains (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hospitals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    chain_id UUID REFERENCES hospital_chains(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Activează RLS
ALTER TABLE hospital_chains ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;

-- Șterge politicile existente
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON hospital_chains;
DROP POLICY IF EXISTS "Enable insert for admin users" ON hospital_chains;
DROP POLICY IF EXISTS "Enable update for admin users" ON hospital_chains;
DROP POLICY IF EXISTS "Enable delete for admin users" ON hospital_chains;

-- Creează politici noi simplificate
CREATE POLICY "Enable all for admin users"
    ON hospital_chains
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

CREATE POLICY "Enable read for all authenticated users"
    ON hospital_chains
    FOR SELECT
    TO authenticated
    USING (true);

-- Grant permissions
GRANT ALL ON hospital_chains TO authenticated;
GRANT ALL ON hospitals TO authenticated;

-- Verifică dacă funcția de trigger există
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Recreează trigger-urile
DROP TRIGGER IF EXISTS update_hospital_chains_updated_at ON hospital_chains;
CREATE TRIGGER update_hospital_chains_updated_at
    BEFORE UPDATE ON hospital_chains
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_hospitals_updated_at ON hospitals;
CREATE TRIGGER update_hospitals_updated_at
    BEFORE UPDATE ON hospitals
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column(); 