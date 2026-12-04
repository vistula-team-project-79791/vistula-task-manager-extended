-- One category can have many tasks (one-to-many relationship).

CREATE TABLE categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE tasks (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN NOT NULL DEFAULT false,
  category_id BIGINT REFERENCES categories(id)
);

-- Allow the website (anon role) to use the tables through the REST API.
GRANT SELECT, INSERT ON categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON tasks TO anon;

-- Row Level Security: this is a public demo without login,
-- so every visitor can work with the demo data.
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read categories" ON categories FOR SELECT TO anon USING (true);
CREATE POLICY "Add categories" ON categories FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Read tasks" ON tasks FOR SELECT TO anon USING (true);
CREATE POLICY "Add tasks" ON tasks FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Update tasks" ON tasks FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Delete tasks" ON tasks FOR DELETE TO anon USING (true);

-- Example categories
INSERT INTO categories (name) VALUES ('University'), ('Work'), ('Personal');
