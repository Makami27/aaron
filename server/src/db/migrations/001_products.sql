-- Products. Money is whole kobo, never a float.
CREATE TABLE products (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug         TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  description  TEXT NOT NULL,
  price_kobo   INTEGER NOT NULL CHECK (price_kobo > 0),
  -- Units we physically have. The CHECK is the last line of defence against overselling.
  stock        INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  case_metal   TEXT NOT NULL CHECK (case_metal IN ('steel', 'gold')),
  case_size_mm INTEGER NOT NULL CHECK (case_size_mm BETWEEN 28 AND 50),
  strap        TEXT NOT NULL,
  ground_color TEXT NOT NULL CHECK (ground_color ~ '^#[0-9a-f]{6}$'),
  image_front  TEXT NOT NULL,
  image_side   TEXT NOT NULL,
  image_stone  TEXT NOT NULL,
  -- Hidden, never deleted: old orders still point here.
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
