/*
  # Add activation codes table for subscription management

  1. New Tables
    - `activation_codes`
      - `id` (varchar, primary key)
      - `code` (varchar, unique activation code)
      - `email` (varchar, customer email)
      - `subscription_plan` (varchar, plan type)
      - `qr_code_limit` (integer, QR code limit)
      - `duration_days` (integer, subscription duration)
      - `is_used` (boolean, usage status)
      - `used_by` (varchar, user who used the code)
      - `used_at` (timestamp, when code was used)
      - `created_by` (varchar, admin who created the code)
      - `created_at` (timestamp, creation time)
      - `expires_at` (timestamp, expiration time)

  2. Security
    - Enable RLS on `activation_codes` table
    - Add policy for admins to manage activation codes
    - Add policy for users to use their own activation codes

  3. Changes
    - Add missing `role` column to users table if not exists
    - Create indexes for performance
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

-- Enable RLS on activation codes table
ALTER TABLE activation_codes ENABLE ROW LEVEL SECURITY;

-- Policy for admins to manage activation codes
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

-- Policy for users to view codes sent to their email
CREATE POLICY "Users can view codes for their email"
  ON activation_codes
  FOR SELECT
  TO authenticated
  USING (
    email = (
      SELECT email FROM users 
      WHERE users.id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_activation_codes_email ON activation_codes(email);
CREATE INDEX IF NOT EXISTS idx_activation_codes_code ON activation_codes(code);
CREATE INDEX IF NOT EXISTS idx_activation_codes_expires_at ON activation_codes(expires_at);
CREATE INDEX IF NOT EXISTS idx_qr_codes_user_id ON qr_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_qr_codes_short_code ON qr_codes(short_code);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_qr_code_id ON qr_code_scans(qr_code_id);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_scanned_at ON qr_code_scans(scanned_at);