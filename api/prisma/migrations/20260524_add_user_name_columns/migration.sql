-- Add missing user name columns to support authentication flows and legacy data sync.
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "firstName" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "lastName" VARCHAR(100);
