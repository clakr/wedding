import { SERVER_KEY_ENV } from "@wedding/domain/couple.middleware";
import { Random } from "alchemy/Random";
import * as Effect from "effect/Effect";

export const serverKeyEnv = Random("ServerKey").pipe(
  Effect.map((random) => ({ [SERVER_KEY_ENV]: random.text })),
);
