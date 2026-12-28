import { definePlugin } from "@oxlint/plugins";

import { filterStateInUrl } from "./rules/filter-state-in-url.ts";
import { monoForCodeOnly } from "./rules/mono-for-code-only.ts";
import { noColoredSideBorder } from "./rules/no-colored-side-border.ts";
import { noDecorativeStyle } from "./rules/no-decorative-style.ts";
import { noNestedModal } from "./rules/no-nested-modal.ts";
import { noSparkleIcon } from "./rules/no-sparkle-icon.ts";
import { noStateFontWeight } from "./rules/no-state-font-weight.ts";
import { noTextMaxWidth } from "./rules/no-text-max-width.ts";
import { onePrimaryButton } from "./rules/one-primary-button.ts";
import { plainCopy } from "./rules/plain-copy.ts";
import { singleInputLabel } from "./rules/single-input-label.ts";

export default definePlugin({
  meta: { name: "ui" },
  rules: {
    "filter-state-in-url": filterStateInUrl,
    "mono-for-code-only": monoForCodeOnly,
    "no-colored-side-border": noColoredSideBorder,
    "no-decorative-style": noDecorativeStyle,
    "no-nested-modal": noNestedModal,
    "no-sparkle-icon": noSparkleIcon,
    "no-state-font-weight": noStateFontWeight,
    "no-text-max-width": noTextMaxWidth,
    "one-primary-button": onePrimaryButton,
    "plain-copy": plainCopy,
    "single-input-label": singleInputLabel,
  },
});
