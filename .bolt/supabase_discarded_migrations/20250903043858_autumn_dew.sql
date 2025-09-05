/*
  # Initial Database Schema for QRFlow

  1. New Tables
    - `users` - User accounts with subscription management
      - `id` (uuid, primary key)
      - `email` (text, unique)
      - `password` (text, hashed)
      - `first_name` (text)
      - `last_name` (text)
      - `profile_image_url` (text, nullable)
      - `role` (text, default 'user')
      - `stripe_customer_id` (text, nullable)
      - `stripe_subscription_id` (text, nullable)
      - `subscription_status` (text, default 'free')
      - `subscription_plan` (text, default 'free')
      - `qr_code_limit` (integer, default 10)
      - `qr_codes_used` (integer, default 0)
      - `is_active` (boolean, default true)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

    - `qr_codes` - QR code management
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users)
      - `name` (text)
      - `destination_url` (text)
      - `short_code` (text, unique)
      - `redirect_url` (text)
      - `qr_code_image` (text)
      - `is_active` (boolean, default true)
      - `scan_count` (integer, default 0)
      - `last_scanned_at` (timestamptz, nullable)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

    - `qr_code_scans` - Analytics tracking
      - `id` (uuid, primary key)
      - `qr_code_id` (uuid, foreign key to qr_codes)
      - `scanned_at` (timestamptz, default now())
      - `ip_address` (text, nullable)
      - `user_agent` (text, nullable)
      - `referer` (text, nullable)
      - `country` (text, nullable)
      - `city` (text, nullable)
      - `device` (text, nullable)
      - `browser` (text, nullable)

    - `activation_codes` - Subscription activation codes
      - `id` (uuid, primary key)
      - `code` (text, unique)
      - `email` (text)
      - `subscription_plan` (text)
      - `qr_code_limit` (integer)
      - `duration_days` (integer)
      - `is_used` (boolean, default false)
      - `used_by` (uuid, nullable, foreign key to users)
      - `used_at` (timestamptz, nullable)
      - `created_by` (uuid, foreign key to users)
      - `created_at` (timestamptz, default now())
      - `expires_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to access their own data
    - Add admin policies for user management
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password text NOT NULL,
  first_name text DEFAULT '',
  last_name text DEFAULT '',
  profile_image_url text,
  role text DEFAULT 'user',
  stripe_customer_id text,
  stripe_subscription_id text,
  subscription_status text DEFAULT 'free',
  subscription_plan text DEFAULT 'free',
  qr_code_limit integer DEFAULT 10,
  qr_codes_used integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create qr_codes table
CREATE TABLE IF NOT EXISTS qr_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  destination_url text NOT NULL,
  short_code text UNIQUE NOT NULL,
  redirect_url text NOT NULL,
  qr_code_image text NOT NULL,
  is_active boolean DEFAULT true,
  scan_count integer DEFAULT 0,
  last_scanned_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create qr_code_scans table
CREATE TABLE IF NOT EXISTS qr_code_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_code_id uuid NOT NULL REFERENCES qr_codes(id) ON DELETE CASCADE,
  scanned_at timestamptz DEFAULT now(),
  ip_address text,
  user_agent text,
  referer text,
  country text,
  city text,
  device text,
  browser text
);

-- Create activation_codes table
CREATE TABLE IF NOT EXISTS activation_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  email text NOT NULL,
  subscription_plan text NOT NULL,
  qr_code_limit integer NOT NULL,
  duration_days integer NOT NULL,
  is_used boolean DEFAULT false,
  used_by uuid REFERENCES users(id),
  used_at timestamptz,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_code_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE activation_codes ENABLE ROW LEVEL SECURITY;

-- Users policies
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

-- QR codes policies
CREATE POLICY "Users can read own QR codes"
  ON qr_codes
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create own QR codes"
  ON qr_codes
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own QR codes"
  ON qr_codes
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own QR codes"
  ON qr_codes
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- QR code scans policies
CREATE POLICY "Users can read scans for own QR codes"
  ON qr_code_scans
  FOR SELECT
  TO authenticated
  USING (
    qr_code_id IN (
      SELECT id FROM qr_codes WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Allow public scan tracking"
  ON qr_code_scans
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Activation codes policies
CREATE POLICY "Admins can manage activation codes"
  ON activation_codes
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_qr_codes_user_id ON qr_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_qr_codes_short_code ON qr_codes(short_code);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_qr_code_id ON qr_code_scans(qr_code_id);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_scanned_at ON qr_code_scans(scanned_at);
CREATE INDEX IF NOT EXISTS idx_activation_codes_code ON activation_codes(code);
CREATE INDEX IF NOT EXISTS idx_activation_codes_email ON activation_codes(email);