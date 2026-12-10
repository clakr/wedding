-- A cancelled Personal link leaves an Invitation with no code. SQLite can't drop
-- NOT NULL in place, so the table is rebuilt with the same rows.
CREATE TABLE invitation_directory_next (
  invitation_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  guests TEXT NOT NULL,
  code TEXT,
  created_at TEXT NOT NULL
);

INSERT INTO invitation_directory_next (invitation_id, label, guests, code, created_at)
SELECT invitation_id, label, guests, code, created_at FROM invitation_directory;

DROP TABLE invitation_directory;

ALTER TABLE invitation_directory_next RENAME TO invitation_directory;

CREATE INDEX invitation_directory_created_at ON invitation_directory (created_at DESC, invitation_id);

-- Opening a Personal link looks its code up. Codes never repeat; cancelled rows hold NULL.
CREATE UNIQUE INDEX invitation_directory_code ON invitation_directory (code);
