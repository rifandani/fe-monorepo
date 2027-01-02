import { Result, Schema } from "effect";

const SecurityPropertiesSchema = Schema.Struct({
  "security-severity": Schema.optionalKey(
    Schema.Union([Schema.String, Schema.Finite])
  ),
});

const SarifRuleSchema = Schema.Struct({
  id: Schema.String,
  properties: Schema.optionalKey(SecurityPropertiesSchema),
  defaultConfiguration: Schema.optionalKey(
    Schema.Struct({ level: Schema.optionalKey(Schema.String) })
  ),
});

const SarifResultSchema = Schema.Struct({
  ruleId: Schema.optionalKey(Schema.String),
  level: Schema.optionalKey(Schema.String),
  message: Schema.optionalKey(
    Schema.Struct({ text: Schema.optionalKey(Schema.String) })
  ),
  properties: Schema.optionalKey(SecurityPropertiesSchema),
  locations: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        physicalLocation: Schema.optionalKey(
          Schema.Struct({
            artifactLocation: Schema.optionalKey(
              Schema.Struct({ uri: Schema.optionalKey(Schema.String) })
            ),
          })
        ),
      })
    )
  ),
});

const SarifToolComponentSchema = Schema.Struct({
  rules: Schema.optionalKey(Schema.Array(SarifRuleSchema)),
});

const SarifRunSchema = Schema.Struct({
  tool: Schema.optionalKey(
    Schema.Struct({
      driver: Schema.optionalKey(SarifToolComponentSchema),
      extensions: Schema.optionalKey(Schema.Array(SarifToolComponentSchema)),
    })
  ),
  results: Schema.optionalKey(Schema.Array(SarifResultSchema)),
});

const SarifLogSchema = Schema.Struct({
  runs: Schema.Array(SarifRunSchema),
});

type SarifLog = typeof SarifLogSchema.Type;

export type SarifRun = typeof SarifRunSchema.Type;

interface Blocker {
  ruleId: string;
  severity: number | undefined;
  message: string;
  file: string | undefined;
}

type Decoded<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string };

const decodeSarif = Schema.decodeUnknownResult(
  Schema.fromJsonString(SarifLogSchema)
);

export const readSarif = (text: string): Decoded<SarifLog> => {
  const result = decodeSarif(text);

  return Result.isSuccess(result)
    ? { ok: true, value: result.success }
    : { ok: false, error: result.failure.message };
};

const VENDORED_PATH = /(?:^|\/)repos\//u;

const rulesById = ({ tool }: SarifRun) =>
  new Map(
    [tool?.driver, ...(tool?.extensions ?? [])]
      .flatMap((component) => component?.rules ?? [])
      .map((rule) => [rule.id, rule] as const)
  );

const parseSeverity = (
  score: string | number | undefined
): number | undefined => {
  if (score === undefined || String(score).trim() === "") {
    return undefined;
  }

  const parsed = Number(score);

  return Number.isFinite(parsed) ? parsed : undefined;
};

const findRunBlockers = (run: SarifRun, minSeverity: number): Blocker[] => {
  const rules = rulesById(run);

  return (run.results ?? []).flatMap((result) => {
    const ruleId = result.ruleId ?? "unknown";
    const rule = rules.get(ruleId);

    const score =
      result.properties?.["security-severity"] ??
      rule?.properties?.["security-severity"];

    const severity = parseSeverity(score);

    const level = result.level ?? rule?.defaultConfiguration?.level;

    const isHigh =
      severity === undefined ? level === "error" : severity >= minSeverity;

    const file = result.locations?.[0]?.physicalLocation?.artifactLocation?.uri;

    return isHigh && !VENDORED_PATH.test(file ?? "")
      ? [{ ruleId, severity, message: result.message?.text ?? "", file }]
      : [];
  });
};

export const findBlockers = (sarif: SarifLog, minSeverity: number) =>
  sarif.runs.flatMap((run) => findRunBlockers(run, minSeverity));
