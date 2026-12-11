-- The RsvpBook projection. Rows are only ever inserted, keyed by the event's place
-- in its Invitation's stream (seq), so a redelivered event changes nothing.
CREATE TABLE rsvp_invitation (
  invitation_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX rsvp_invitation_created_at ON rsvp_invitation (created_at DESC, invitation_id);

CREATE TABLE rsvp_guest (
  invitation_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  guest_id TEXT NOT NULL,
  name TEXT NOT NULL,
  PRIMARY KEY (invitation_id, position)
);

-- One row per Guest per submission. A Guest's current RSVP is their row with the highest seq.
CREATE TABLE rsvp_answer (
  invitation_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  guest_id TEXT NOT NULL,
  attending INTEGER NOT NULL,
  dietary_notes TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  PRIMARY KEY (invitation_id, seq, guest_id)
);

CREATE INDEX rsvp_answer_latest ON rsvp_answer (invitation_id, guest_id, seq DESC);

CREATE TABLE rsvp_message (
  invitation_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  message TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  PRIMARY KEY (invitation_id, seq)
);
