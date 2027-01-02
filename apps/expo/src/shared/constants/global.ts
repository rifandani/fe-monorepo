export const BLURHASH =
  "|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[";

export {
  name as SERVICE_NAME,
  version as SERVICE_VERSION,
} from "../../../package.json";

const TRACER_MUTATION = "mutation";
export const TRACER_MUTATION_ON_ERROR = `${TRACER_MUTATION}.onError`;
const TRACER_QUERY = "query";
export const TRACER_QUERY_ON_ERROR = `${TRACER_QUERY}.onError`;
const TRACER_ERROR_BOUNDARY = "errorBoundary";
export const TRACER_ERROR_BOUNDARY_ON_ERROR = `${TRACER_ERROR_BOUNDARY}.onError`;
