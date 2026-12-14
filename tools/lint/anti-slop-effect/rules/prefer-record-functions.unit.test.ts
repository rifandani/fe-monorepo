import { RuleTester } from "oxlint/plugins-dev";

import { preferRecordFunctionsRule } from "./prefer-record-functions.ts";

new RuleTester().run("prefer-record-functions", preferRecordFunctionsRule, {
  valid: [
    "const prices = Record.map(items, (item) => item.price);",
    "const copy = Object.fromEntries(Object.entries(headers));",
    "const lookup = Object.fromEntries(pairs.map(([key, value]) => [key, value]));",
    "const names = Object.entries(users).map(([id, user]) => id + user.name);",
    "const keys = Object.fromEntries(Object.keys(flags).map((key) => [key, true]));",
    "const lookup = Object.fromEntries(Object.entries(users).sort());",
  ],
  invalid: [
    {
      code: "const prices = Object.fromEntries(Object.entries(items).map(([key, item]) => [key, item.price]));",
      errors: [{ messageId: "preferRecord" }],
    },
    {
      code: "const active = Object.fromEntries(Object.entries(flags).filter(([, enabled]) => enabled));",
      errors: [{ messageId: "preferRecord" }],
    },
    {
      code: "const visible = Object.fromEntries(Object.entries(users).filter(([, user]) => user.visible).map(([id, user]) => [id, user.name]));",
      errors: [{ messageId: "preferRecord" }],
    },
    {
      code: "const pairs = Object.fromEntries(Object.entries(groups).flatMap(([key, values]) => values.map((value) => [key + value, value])));",
      errors: [{ messageId: "preferRecord" }],
    },
  ],
});
