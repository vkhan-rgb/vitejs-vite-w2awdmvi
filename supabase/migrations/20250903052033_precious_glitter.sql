/*
  # Add activation codes table and role field

  1. New Tables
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

  2. Schema Updates
    - Add `role` field to `users` table (user, admin)

  3. Security
    - Enable RLS on `activation_codes` table
    - Add policies for admin access only
*/

-- Add role field to users table if it doesn't exist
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

-- Create policies for activation codes (admin only)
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