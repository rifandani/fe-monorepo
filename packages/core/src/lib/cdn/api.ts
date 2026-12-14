import type {
  GetCdnFileRequestSchema,
  GetCdnFileSuccessSchema,
} from "@workspace/core/cdn/schemas";
import { DateTime, Effect } from "effect";
import { HttpClient } from "effect/http";

export const cdnApi = {
  getCdnFile: Effect.fn("cdnApi.getCdnFile")(function* ({
    url,
  }: GetCdnFileRequestSchema) {
    const baseClient = yield* HttpClient.HttpClient;
    const client = HttpClient.filterStatusOk(baseClient);
    const response = yield* client.get(url);
    const buffer = yield* response.arrayBuffer;
    const headers = Object.fromEntries(Object.entries(response.headers));
    const blob = new Blob([buffer], { type: headers["content-type"] ?? "" });

    return { blob, headers, response } satisfies GetCdnFileSuccessSchema;
  }),
} as const;

export const toCdnFile = (blob?: Blob, filename?: string) =>
  blob
    ? new File([blob], filename ?? "unknown-filename", {
        lastModified: DateTime.toEpochMillis(DateTime.nowUnsafe()),
        type: blob.type,
      })
    : null;
