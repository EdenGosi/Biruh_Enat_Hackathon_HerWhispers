-- Migration: Add Amharic language support
ALTER TABLE students ADD COLUMN IF NOT EXISTS language VARCHAR(10) NOT NULL DEFAULT 'en';

ALTER TABLE questions ADD COLUMN IF NOT EXISTS prompt_am TEXT;

ALTER TABLE answer_options ADD COLUMN IF NOT EXISTS label_am TEXT;

ALTER TABLE assessments ADD COLUMN IF NOT EXISTS title_am VARCHAR(200);
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS description_am TEXT;

ALTER TABLE health_categories ADD COLUMN IF NOT EXISTS name_am VARCHAR(100);

ALTER TABLE eligibility_rules ADD COLUMN IF NOT EXISTS reason_am TEXT;

ALTER TABLE assessments ALTER COLUMN title_am SET NOT NULL;
