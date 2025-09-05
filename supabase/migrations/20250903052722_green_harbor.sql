/*
  # Complete QRFlow Database Schema Recreation

  1. New Tables
    - `sessions` - Session storage for authentication (required for Replit Auth)
    - `users` - User accounts with subscription management and admin roles
    - `qr_codes` - Dynamic QR codes with tracking capabilities
    - `qr_code_scans` - Detailed scan analytics and tracking
    - `activation_codes` - Subscription activation codes managed by admins

  2. Security
    - Enable RLS on all user-facing tables
    - Add policies for authenticated users to access their own data
    - Add admin-only policies for user management
    - Add public access for QR code redirects

  3. Features
    - Complete subscription management system
    - Admin role and activation code system
    - Detailed scan tracking and analytics
    - Automatic triggers for updating timestamps and counters
*/

-- Drop existing tables in correct order (foreign keys first)
DROP TABLE IF EXISTS qr_code_scans CASCADE;
DROP TABLE IF EXISTS qr_codes CASCADE;
DROP TABLE IF EXISTS activation_codes CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;

-- Drop any existing functions
DROP FUNCTION IF EXISTS increment_scan_counter CASCADE;
DROP FUNCTION IF EXISTS update_qr_code_timestamp CASCADE;
DROP FUNCTION IF EXISTS create_user_profile CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;
DROP FUNCTION IF EXISTS handle_updated_at CASCADE;
DROP FUNCTION IF EXISTS handle_new_user CASCADE;

-- Session storage table (MANDATORY for Replit Auth)
CREATE TABLE sessions (
    sid VARCHAR PRIMARY KEY,
    sess JSONB NOT NULL,
    expire TIMESTAMP NOT NULL
);

CREATE INDEX IDX_session_expire ON sessions (expire);

-- Users table with subscription management and admin roles
CREATE TABLE users (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR NOT NULL UNIQUE,
    password VARCHAR NOT NULL,
    first_name VARCHAR DEFAULT '',
    last_name VARCHAR DEFAULT '',
    profile_image_url VARCHAR,
    role VARCHAR DEFAULT 'user', -- 'user' or 'admin'
    stripe_customer_id VARCHAR,
    stripe_subscription_id VARCHAR,
    subscription_status VARCHAR DEFAULT 'free', -- 'free', 'active', 'canceled', 'past_due'
    subscription_plan VARCHAR DEFAULT 'free', -- 'free', 'basic', 'pro', 'enterprise'
    qr_code_limit INTEGER DEFAULT 10,
    qr_codes_used INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Activation codes table for subscription management
CREATE TABLE activation_codes (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR NOT NULL UNIQUE,
    email VARCHAR NOT NULL,
    subscription_plan VARCHAR NOT NULL, -- 'basic', 'pro', 'enterprise'
    qr_code_limit INTEGER NOT NULL,
    duration_days INTEGER NOT NULL,
    is_used BOOLEAN DEFAULT false,
    used_by VARCHAR REFERENCES users(id),
    used_at TIMESTAMP,
    created_by VARCHAR NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP NOT NULL
);

-- QR Codes table
CREATE TABLE qr_codes (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    destination_url TEXT NOT NULL,
    short_code VARCHAR NOT NULL UNIQUE,
    redirect_url TEXT NOT NULL,
    qr_code_image TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    scan_count INTEGER DEFAULT 0,
    last_scanned_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- QR Code scan analytics table
CREATE TABLE qr_code_scans (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    qr_code_id VARCHAR NOT NULL REFERENCES qr_codes(id) ON DELETE CASCADE,
    scanned_at TIMESTAMP DEFAULT NOW(),
    ip_address VARCHAR,
    user_agent TEXT,
    referer VARCHAR,
    country VARCHAR,
    city VARCHAR,
    device VARCHAR,
    browser VARCHAR
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_code_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE activation_codes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can read own data"
    ON users
    FOR SELECT
    TO authenticated
    USING (auth.uid()::text = id);

CREATE POLICY "Users can update own data"
    ON users
    FOR UPDATE
    TO authenticated
    USING (auth.uid()::text = id);

-- RLS Policies for qr_codes table
CREATE POLICY "Users can read own QR codes"
    ON qr_codes
    FOR SELECT
    TO authenticated
    USING (auth.uid()::text = user_id);

CREATE POLICY "Users can create own QR codes"
    ON qr_codes
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own QR codes"
    ON qr_codes
    FOR UPDATE
    TO authenticated
    USING (auth.uid()::text = user_id);

CREATE POLICY "Users can delete own QR codes"
    ON qr_codes
    FOR DELETE
    TO authenticated
    USING (auth.uid()::text = user_id);

-- Public access for QR code redirects (no auth required)
CREATE POLICY "Public can read active QR codes for redirects"
    ON qr_codes
    FOR SELECT
    TO anon
    USING (is_active = true);

-- RLS Policies for qr_code_scans table
CREATE POLICY "Users can read scans of own QR codes"
    ON qr_code_scans
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM qr_codes 
            WHERE qr_codes.id = qr_code_scans.qr_code_id 
            AND qr_codes.user_id = auth.uid()::text
        )
    );

CREATE POLICY "Public can create scan records"
    ON qr_code_scans
    FOR INSERT
    TO anon
    WITH CHECK (true);

-- RLS Policies for activation_codes table (admin only)
CREATE POLICY "Admins can manage activation codes"
    ON activation_codes
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid()::text 
            AND users.role = 'admin'
        )
    );

-- Trigger functions for automatic updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_qr_codes_updated_at 
    BEFORE UPDATE ON qr_codes 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to increment scan counter and update timestamp
CREATE OR REPLACE FUNCTION increment_scan_counter()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE qr_codes 
    SET 
        scan_count = scan_count + 1,
        last_scanned_at = NEW.scanned_at,
        updated_at = NOW()
    WHERE id = NEW.qr_code_id;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update scan count when scan is recorded
CREATE TRIGGER update_qr_code_scan_count
    AFTER INSERT ON qr_code_scans
    FOR EACH ROW EXECUTE FUNCTION increment_scan_counter();

-- Function to update user's QR codes used count
CREATE OR REPLACE FUNCTION handle_qr_code_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Increment user's QR codes used count
        UPDATE users 
        SET 
            qr_codes_used = qr_codes_used + 1,
            updated_at = NOW()
        WHERE id = NEW.user_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        -- Decrement user's QR codes used count
        UPDATE users 
        SET 
            qr_codes_used = GREATEST(qr_codes_used - 1, 0),
            updated_at = NOW()
        WHERE id = OLD.user_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

-- Triggers for QR code count management
CREATE TRIGGER handle_qr_code_insert
    AFTER INSERT ON qr_codes
    FOR EACH ROW EXECUTE FUNCTION handle_qr_code_changes();

CREATE TRIGGER handle_qr_code_delete
    AFTER DELETE ON qr_codes
    FOR EACH ROW EXECUTE FUNCTION handle_qr_code_changes();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_qr_codes_user_id ON qr_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_qr_codes_short_code ON qr_codes(short_code);
CREATE INDEX IF NOT EXISTS idx_qr_codes_active ON qr_codes(is_active);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_qr_code_id ON qr_code_scans(qr_code_id);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_scanned_at ON qr_code_scans(scanned_at);
CREATE INDEX IF NOT EXISTS idx_activation_codes_code ON activation_codes(code);
CREATE INDEX IF NOT EXISTS idx_activation_codes_email ON activation_codes(email);
CREATE INDEX IF NOT EXISTS idx_activation_codes_used ON activation_codes(is_used);

-- Insert default admin user (password: admin123)
INSERT INTO users (
    id,
    email, 
    password, 
    first_name, 
    last_name, 
    role,
    subscription_plan,
    subscription_status,
    qr_code_limit,
    is_active
) VALUES (
    'admin_default_001',
    'admin@qrflow.com',
    '$2a$12$LQv3c1yqBwEHxPiEWoeGeOeEh4TlHI5Z1N8DRTx3jKHF8Qv7qJKxG', -- bcrypt hash of 'admin123'
    'Admin',
    'User',
    'admin',
    'enterprise',
    'active',
    10000,
    true
) ON CONFLICT (email) DO NOTHING;