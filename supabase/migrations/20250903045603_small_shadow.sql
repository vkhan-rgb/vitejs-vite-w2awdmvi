/*
  # Add admin role and activation codes system

  1. Schema Updates
    - Add `role` column to users table (user, admin)
    - Create `activation_codes` table for subscription management
    
  2. New Tables
    - `activation_codes`
      - `id` (varchar, primary key)
      - `code` (varchar, unique activation code)
      - `email` (varchar, target email)
      - `subscription_plan` (varchar, plan type)
      - `qr_code_limit` (integer, QR code limit)
      - `duration_days` (integer, subscription duration)
      - `is_used` (boolean, usage status)
      - `used_by` (varchar, user who used it)
      - `used_at` (timestamp, when used)
      - `created_by` (varchar, admin who created)
      - `created_at` (timestamp, creation time)
      - `expires_at` (timestamp, expiration time)
      
  3. Security
    - Enable RLS on activation_codes table
    - Add policies for admin access only
    
  4. Triggers
    - Auto-update timestamps on record changes
*/

-- Add role column to users table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'role'
  ) THEN
    ALTER TABLE users ADD COLUMN role VARCHAR DEFAULT 'user';
  END IF;
END $$;

-- Create activation codes table
CREATE TABLE IF NOT EXISTS activation_codes (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR NOT NULL UNIQUE,
    email VARCHAR NOT NULL,
    subscription_plan VARCHAR NOT NULL,
    qr_code_limit INTEGER NOT NULL,
    duration_days INTEGER NOT NULL,
    is_used BOOLEAN DEFAULT false,
    used_by VARCHAR REFERENCES users(id),
    used_at TIMESTAMP,
    created_by VARCHAR NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP NOT NULL
);

-- Enable RLS on activation_codes table
ALTER TABLE activation_codes ENABLE ROW LEVEL SECURITY;

-- Create policies for activation_codes
CREATE POLICY "Admins can manage activation codes"
  ON activation_codes
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin'
    )
  );

-- Create policy for users to use their own activation codes
CREATE POLICY "Users can use activation codes sent to their email"
  ON activation_codes
  FOR SELECT
  TO authenticated
  USING (
    email = (
      SELECT email FROM users 
      WHERE users.id = auth.uid()
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_activation_codes_email ON activation_codes(email);
CREATE INDEX IF NOT EXISTS idx_activation_codes_code ON activation_codes(code);
CREATE INDEX IF NOT EXISTS idx_activation_codes_expires_at ON activation_codes(expires_at);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Create trigger function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for auto-updating timestamps
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_users_updated_at'
  ) THEN
    CREATE TRIGGER update_users_updated_at
      BEFORE UPDATE ON users
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_qr_codes_updated_at'
  ) THEN
    CREATE TRIGGER update_qr_codes_updated_at
      BEFORE UPDATE ON qr_codes
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;