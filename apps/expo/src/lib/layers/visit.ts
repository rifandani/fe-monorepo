import { makeVisit } from "@workspace/core/telemetry/visit";
import { Effect } from "effect";

export const visit = Effect.runSync(makeVisit());
