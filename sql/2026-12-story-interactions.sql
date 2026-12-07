-- Tablas para «¿Y tú qué harías?» y «¿Qué le dirías a…?» de la serie de cuentos.
-- En desarrollo TypeORM las crea solo (synchronize). En producción synchronize está apagado:
-- ejecutar este script una vez en la base de datos antes de desplegar el backend.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS story_poll_votes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "storySlug" varchar(80) NOT NULL,
  "optionId" varchar(20) NOT NULL,
  "voterHash" varchar(64) NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "UQ_story_poll_votes_story_voter"
  ON story_poll_votes ("storySlug", "voterHash");
CREATE INDEX IF NOT EXISTS "IDX_story_poll_votes_story_option"
  ON story_poll_votes ("storySlug", "optionId");

DO $$ BEGIN
  CREATE TYPE story_comments_status_enum AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS story_comments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "storySlug" varchar(80) NOT NULL,
  message text NOT NULL,
  status story_comments_status_enum NOT NULL DEFAULT 'pending',
  "reviewedAt" timestamp NULL,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "IDX_story_comments_story_status_created"
  ON story_comments ("storySlug", status, "createdAt");
CREATE INDEX IF NOT EXISTS "IDX_story_comments_status_created"
  ON story_comments (status, "createdAt");
