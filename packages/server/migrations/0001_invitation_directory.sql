CREATE TABLE invitation_directory (
  invitation_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  guests TEXT NOT NULL,
  code TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX invitation_directory_created_at ON invitation_directory (created_at DESC, invitation_id);
