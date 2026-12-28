import { createFileRoute, notFound } from "@tanstack/react-router";
import { Effect, Schema } from "effect";
import { lazy } from "react";

import { datasetModes } from "@/features/master-design/dataset-modes";
import { isFeatureEnabled } from "@/lib/feature-flags/is-enabled";

const MasterDesignPage = import.meta.env.DEV
  ? lazy(async () => {
      const m = await import("@/features/master-design/catalog-page");

      return { default: m.MasterDesignPage };
    })
  : () => null;

const masterDesignSearchSchema = Schema.Struct({
  data: Schema.optionalKey(
    Schema.UndefinedOr(Schema.Literals(datasetModes)).pipe(
      Schema.catchDecoding(() => Effect.succeedSome(undefined))
    )
  ),
  filter: Schema.optionalKey(
    Schema.UndefinedOr(Schema.String).pipe(
      Schema.catchDecoding(() => Effect.succeedSome(undefined))
    )
  ),
});

export const Route = createFileRoute("/master-design")({
  validateSearch: Schema.toStandardSchemaV1(masterDesignSearchSchema),
  beforeLoad: () => {
    if (!isFeatureEnabled("componentCatalog")) {
      throw notFound();
    }
  },
  component: MasterDesignPage,
});
