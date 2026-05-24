-- Drop existing policies
DROP POLICY IF EXISTS "Allow public read access to hospital_chains" ON hospital_chains;
DROP POLICY IF EXISTS "Allow admin to manage hospital_chains" ON hospital_chains;
DROP POLICY IF EXISTS "Allow public read access to hospitals" ON hospitals;
DROP POLICY IF EXISTS "Allow admin to manage hospitals" ON hospitals;

-- Create new policies for hospital_chains
CREATE POLICY "Enable read access for authenticated users"
    ON hospital_chains
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Enable insert for admin users"
    ON hospital_chains
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() IN (
            SELECT id FROM profiles WHERE role = 'admin'
        )
    );

CREATE POLICY "Enable update for admin users"
    ON hospital_chains
    FOR UPDATE
    TO authenticated
    USING (
        auth.uid() IN (
            SELECT id FROM profiles WHERE role = 'admin'
        )
    )
    WITH CHECK (
        auth.uid() IN (
            SELECT id FROM profiles WHERE role = 'admin'
        )
    );

CREATE POLICY "Enable delete for admin users"
    ON hospital_chains
    FOR DELETE
    TO authenticated
    USING (
        auth.uid() IN (
            SELECT id FROM profiles WHERE role = 'admin'
        )
    );

-- Create new policies for hospitals
CREATE POLICY "Enable read access for authenticated users"
    ON hospitals
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Enable insert for admin users"
    ON hospitals
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() IN (
            SELECT id FROM profiles WHERE role = 'admin'
        )
    );

CREATE POLICY "Enable update for admin users"
    ON hospitals
    FOR UPDATE
    TO authenticated
    USING (
        auth.uid() IN (
            SELECT id FROM profiles WHERE role = 'admin'
        )
    )
    WITH CHECK (
        auth.uid() IN (
            SELECT id FROM profiles WHERE role = 'admin'
        )
    );

CREATE POLICY "Enable delete for admin users"
    ON hospitals
    FOR DELETE
    TO authenticated
    USING (
        auth.uid() IN (
            SELECT id FROM profiles WHERE role = 'admin'
        )
    ); 