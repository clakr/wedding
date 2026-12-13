-- Only columns and tables are added, so a server still on the previous code keeps working
-- until the deploy reaches it.

CREATE TABLE invitation_directory_guest (
  invitation_id TEXT NOT NULL,
  guest_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  name TEXT NOT NULL,
  name_seq INTEGER NOT NULL,
  removed_seq INTEGER,
  PRIMARY KEY (invitation_id, guest_id)
);

INSERT INTO invitation_directory_guest (invitation_id, guest_id, position, name, name_seq)
SELECT d.invitation_id, d.invitation_id || '.' || (g.key + 1), g.key, g.value, 1
FROM invitation_directory d, json_each(d.guests) g;

ALTER TABLE rsvp_guest ADD COLUMN name_seq INTEGER NOT NULL DEFAULT 1;
ALTER TABLE rsvp_guest ADD COLUMN plus_one INTEGER NOT NULL DEFAULT 0;
ALTER TABLE rsvp_guest ADD COLUMN removed_seq INTEGER;

CREATE UNIQUE INDEX rsvp_guest_guest_id ON rsvp_guest (invitation_id, guest_id);

CREATE TABLE rsvp_open_plus_one_slots (
  invitation_id TEXT PRIMARY KEY,
  open_slots INTEGER NOT NULL,
  seq INTEGER NOT NULL
);
