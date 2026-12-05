-- Clients module: align dev with the canonical schema and add a human-readable client number
ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS allow_marketing      BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS marketing_consent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS marketing_revoked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS client_number        INTEGER GENERATED ALWAYS AS IDENTITY;
ALTER TABLE clients ADD CONSTRAINT clients_client_number_key UNIQUE (client_number);
