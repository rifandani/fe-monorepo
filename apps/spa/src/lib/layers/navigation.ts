import {
  makeNavigation,
  queryClientBusy,
} from "@workspace/core/telemetry/navigation";

import { queryClient } from "@/providers/query/client";

export const navigation = makeNavigation({
  busy: queryClientBusy(queryClient),
});
