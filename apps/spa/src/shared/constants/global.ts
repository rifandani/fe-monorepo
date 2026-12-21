import metadata from "../../../package.json" with { type: "json" };

export const SERVICE_NAME = metadata.name;
export const SERVICE_VERSION = metadata.version;
export const TRACER_REACT_ENTRY = "reactEntry";
export const TRACER_REACT_ENTRY_ON_CAUGHT_ERROR = `${TRACER_REACT_ENTRY}.onCaughtError`;
export const TRACER_REACT_ENTRY_ON_UNCAUGHT_ERROR = `${TRACER_REACT_ENTRY}.onUncaughtError`;
export const TRACER_REACT_ENTRY_ON_RECOVERABLE_ERROR = `${TRACER_REACT_ENTRY}.onRecoverableError`;
const TRACER_ROUTER = "router";
export const TRACER_ROUTER_ON_ERROR = `${TRACER_ROUTER}.onError`;
const TRACER_MUTATION = "mutation";
export const TRACER_MUTATION_ON_ERROR = `${TRACER_MUTATION}.onError`;
const TRACER_SERVICE_WORKER = "serviceWorker";
export const TRACER_SERVICE_WORKER_ON_REGISTER_ERROR = `${TRACER_SERVICE_WORKER}.onRegisterError`;
