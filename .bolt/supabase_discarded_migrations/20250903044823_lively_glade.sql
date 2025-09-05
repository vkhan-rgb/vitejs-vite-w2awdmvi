/*
  # Добавление таблицы кодов активации

  1. Новые таблицы
    - `activation_codes`
      - `id` (varchar, primary key)
      - `code` (varchar, unique) - уникальный код активации
      - `email` (varchar) - email для отправки кода
      - `subscription_plan` (varchar) - план подписки
      - `qr_code_limit` (integer) - лимит QR кодов
      - `duration_days` (integer) - длительность подписки в днях
      - `is_used` (boolean) - использован ли код
      - `used_by` (varchar) - кто использовал код
      - `used_at` (timestamp) - когда использован
      - `created_by` (varchar) - кто создал код (админ)
      - `created_at` (timestamp) - когда создан
      - `expires_at` (timestamp) - когда истекает

  2. Обновления существующих таблиц
    - Добавление поля `role` в таблицу `users` для разделения админов и пользователей

  3. Безопасность
    - Включение RLS для новой таблицы
    - Добавление политик для админов и пользователей
*/

-- Добавляем поле role в таблицу users если его нет
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'role'
  ) THEN
    ALTER TABLE users ADD COLUMN role VARCHAR DEFAULT 'user';
  END IF;
END $$;

-- Создаем таблицу кодов активации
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

-- Включаем RLS для таблицы activation_codes
ALTER TABLE activation_codes ENABLE ROW LEVEL SECURITY;

-- Политики для таблицы activation_codes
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

CREATE POLICY "Users can view their own activation codes"
  ON activation_codes
  FOR SELECT
  TO authenticated
  USING (used_by = auth.uid());

-- Включаем RLS для остальных таблиц если не включено
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_code_scans ENABLE ROW LEVEL SECURITY;

-- Политики для таблицы users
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

-- Политики для таблицы qr_codes
CREATE POLICY "Users can manage own QR codes"
  ON qr_codes
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id);

-- Политики для таблицы qr_code_scans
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

-- Создаем индексы для производительности
CREATE INDEX IF NOT EXISTS idx_activation_codes_code ON activation_codes(code);
CREATE INDEX IF NOT EXISTS idx_activation_codes_email ON activation_codes(email);
CREATE INDEX IF NOT EXISTS idx_activation_codes_expires_at ON activation_codes(expires_at);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_qr_codes_user_id ON qr_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_qr_codes_short_code ON qr_codes(short_code);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_qr_code_id ON qr_code_scans(qr_code_id);
CREATE INDEX IF NOT EXISTS idx_qr_code_scans_scanned_at ON qr_code_scans(scanned_at);