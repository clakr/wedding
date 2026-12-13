import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeEach } from "vitest";

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

beforeEach(async () => {
  await env.DB.batch(
    [
      "invitation_directory",
      "invitation_directory_guest",
      "rsvp_invitation",
      "rsvp_guest",
      "rsvp_open_plus_one_slots",
      "rsvp_answer",
      "rsvp_message",
    ].map((table) =>
      env.DB.prepare(`DELETE FROM ${table}`),
    ),
  );
});
