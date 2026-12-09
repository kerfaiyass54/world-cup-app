CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS profiles (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    nationality TEXT NOT NULL,
    description TEXT,
    living BOOLEAN NOT NULL,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users (id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_email ON users (email);
