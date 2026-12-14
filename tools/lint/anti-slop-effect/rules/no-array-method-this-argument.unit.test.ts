import { RuleTester } from "oxlint/plugins-dev";

import { noArrayMethodThisArgumentRule } from "./no-array-method-this-argument.ts";

new RuleTester().run(
  "no-array-method-this-argument",
  noArrayMethodThisArgumentRule,
  {
    valid: [
      "const names = users.map((user) => user.name);",
      'import { Array } from "effect"; const names = Array.map(users, (user) => user.name);',
      'import { Record } from "effect"; const prices = Record.map(items, (item) => item.price);',
      'import * as Option from "effect/Option"; const adult = Option.filter(maybeUser, (user) => user.age > 17);',
      'import { Array } from "effect"; const ids = Array.fromIterable(set);',
      "const copies = Array.from(items, (item) => item.id);",
    ],
    invalid: [
      {
        code: "const names = users.map(function () { return this.name; }, context);",
        errors: [{ messageId: "thisArgument" }],
      },
      {
        code: "const ids = Array.from(items, function () { return this.id; }, context);",
        errors: [{ messageId: "thisArgument" }],
      },
      {
        code: 'import { Record } from "./record.ts"; const prices = Record.map(items, mapper);',
        errors: [{ messageId: "thisArgument" }],
      },
      {
        code: 'import { Array } from "effect"; const run = (Array) => Array.map(users, mapper);',
        errors: [{ messageId: "thisArgument" }],
      },
    ],
  }
);
