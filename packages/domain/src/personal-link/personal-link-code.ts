import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Base64Url from "effect/encoding/Base64Url";
import * as Schema from "effect/Schema";

/** 128 random bits, base64url without padding: 22 characters. */
export const PersonalLinkCode = Schema.String.check(Schema.isPattern(/^[A-Za-z0-9_-]{22}$/)).pipe(
  Schema.brand("PersonalLinkCode"),
);
export type PersonalLinkCode = typeof PersonalLinkCode.Type;

export const newPersonalLinkCode = Effect.gen(function* () {
  const random = yield* SecureRandom.SecureRandom;
  const bytes = yield* random.randomBytes(16);
  return PersonalLinkCode.make(Base64Url.encode(bytes));
});
