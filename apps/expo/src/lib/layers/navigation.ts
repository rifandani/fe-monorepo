import { makeNavigation } from "@workspace/core/telemetry/navigation";

import { queryClient } from "@/providers/query/client";

export const navigation = makeNavigation({
  busy: () => queryClient.isFetching() + queryClient.isMutating() > 0,
});
