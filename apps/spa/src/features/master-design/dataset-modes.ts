export const datasetModes = ["demo", "worst", "empty", "one", "huge"] as const;

export type DatasetMode = (typeof datasetModes)[number];
