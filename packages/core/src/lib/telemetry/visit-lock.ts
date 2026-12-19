import { memoryVisitLock } from "@workspace/core/telemetry/visit";
import type { VisitLock } from "@workspace/core/telemetry/visit";

const keepVisitWithoutLock = (): void => undefined;

export const makeWebVisitLock = (name: string): VisitLock => {
  const locks = globalThis.navigator?.locks;

  if (locks === undefined) {
    return memoryVisitLock;
  }

  return {
    hold: (id, onRefused) => {
      const released = Promise.withResolvers<boolean>();

      locks
        .request(`${name}:${id}`, { ifAvailable: true }, async (lock) => {
          if (lock === null) {
            onRefused();

            return;
          }

          await released.promise;
        })
        .catch(keepVisitWithoutLock);

      return () => {
        released.resolve(true);
      };
    },
  };
};
