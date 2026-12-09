-- "Active / inactive" overlapped with the archive and is retired: archiving is the only way to take
-- a client out of use. Every client marked inactive and not yet archived is archived (soft delete only).
-- The column stays for now, unused by the app.
UPDATE clients
SET deleted_at = now(),
    deletion_reason = COALESCE(deletion_reason, 'לא פעילה (הועברה לארכיון בביטול מצב "לא פעיל")')
WHERE is_active = false
  AND deleted_at IS NULL;

COMMENT ON COLUMN clients.is_active IS 'Unused since 2026-12-08: a client is taken out of use by archiving (deleted_at).';
