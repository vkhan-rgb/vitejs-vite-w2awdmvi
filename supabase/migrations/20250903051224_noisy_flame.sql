/*
  # Add missing schema elements for QRFlow

  1. Schema Updates
    - Add `role` column to `users` table for admin functionality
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
    - Enable RLS on `activation_codes` table
    - Add policies for admin access to activation codes
    - Add policies for user access to their own activation codes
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

-- Create policies for activation codes
CREATE POLICY "Admins can manage all activation codes"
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

CREATE POLICY "Users can view codes assigned to their email"
  ON activation_codes
  FOR SELECT
  TO authenticated
  USING (
    email = (
      SELECT users.email FROM users 
      WHERE users.id = auth.uid()
    )
  );

-- Enable RLS on existing tables if not already enabled
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_code_scans ENABLE ROW LEVEL SECURITY;

-- Create policies for users table
CREATE POLICY "Users can read own data"
  ON users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own data"
  ON users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can read all users"
  ON users
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update all users"
  ON users
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin'
    )
  );

-- Create policies for qr_codes table
CREATE POLICY "Users can manage own QR codes"
  ON qr_codes
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id);

-- Create policies for qr_code_scans table
CREATE POLICY "Users can view scans of own QR codes"
  ON qr_code_scans
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM qr_codes 
      WHERE qr_codes.id = qr_code_scans.qr_code_id 
      AND qr_codes.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert scan data"
  ON qr_code_scans
  FOR INSERT
  TO authenticated
  WITH CHECK (true);