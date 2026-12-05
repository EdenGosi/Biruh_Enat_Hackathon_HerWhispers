-- Reference data the app expects. Safe to run more than once.
INSERT INTO health_categories (name, sort_order) VALUES
  ('Menstrual health', 1),
  ('Reproductive health', 2),
  ('Sexual health', 3),
  ('Mental health', 4),
  ('Nutrition', 5),
  ('Skin & hygiene', 6),
  ('Other', 7)
ON CONFLICT (name) DO NOTHING;
