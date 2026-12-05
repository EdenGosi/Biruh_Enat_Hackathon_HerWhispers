-- Privacy cleanup: the bot no longer collects names, usernames or phone
-- numbers, and the dashboard no longer shows them. This removes what was
-- stored before. It permanently deletes that data; it cannot be undone.
--
-- Safe to run before or after deploying: the app no longer reads these
-- columns.

ALTER TABLE students DROP COLUMN IF EXISTS first_name;
ALTER TABLE students DROP COLUMN IF EXISTS last_name;
ALTER TABLE students DROP COLUMN IF EXISTS telegram_username;
ALTER TABLE students DROP COLUMN IF EXISTS phone;

-- Consent records (already created).
CREATE TABLE IF NOT EXISTS bot_privacy_consents (
  telegram_id bigint PRIMARY KEY,
  accepted_at timestamptz NOT NULL DEFAULT now()
);
