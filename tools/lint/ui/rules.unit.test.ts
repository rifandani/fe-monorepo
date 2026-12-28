import { RuleTester } from "oxlint/plugins-dev";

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

const tester = new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
});

const reports =
  (...messageIds: readonly string[]) =>
  (code: string) => ({
    code,
    errors: messageIds.map((messageId) => ({ messageId })),
  });

tester.run("ui/no-decorative-style", noDecorativeStyle, {
  valid: [
    '<p className="text-sm font-semibold shadow-xs">Password</p>;',
    "<p>Use one uppercase letter</p>;",
    'const hint = "one uppercase letter";',
    '<div className="shadow-lg drop-shadow-xl shadow-black/5" />;',
    '<div className="animate-spin" />;',
    'const style = { textTransform: "none" };',
  ],
  invalid: [
    reports("allCaps")('<h2 className="text-sm uppercase">Team</h2>;'),
    reports("allCaps")('cn("text-sm", isSmall && "sm:uppercase");'),
    reports("allCaps")('const style = { textTransform: "uppercase" };'),
    reports("allCaps")("const css = `h2 { text-transform: uppercase; }`;"),
    reports("gradient")('<div className="bg-linear-to-r from-red-500" />;'),
    reports("gradient")('<div className="hover:bg-gradient-to-r!" />;'),
    reports("gradient")(
      '<div style={{ background: "linear-gradient(red, blue)" }} />;'
    ),
    reports("gradient")("<LinearGradient colors={colors} />;"),
    reports("attention")('<span className="size-2 animate-pulse" />;'),
    reports("glow")('<div className="shadow-lg shadow-primary/40" />;'),
    reports("glow")('const cardClass = "drop-shadow-blue-500";'),
    reports("allCaps", "gradient")('<div className="uppercase bg-radial" />;'),
  ],
});

tester.run("ui/no-colored-side-border", noColoredSideBorder, {
  valid: [
    '<aside className="border-r border-border" />;',
    '<div className="border border-danger" />;',
    '<div className="border-b border-primary" />;',
    '<div className="absolute inset-y-0 left-0 w-64 bg-primary" />;',
    '<div className="border-l" /> && <div className="border border-primary" />;',
    'const style = { boxShadow: "inset 0 0 0 1px red" };',
  ],
  invalid: [
    reports("stripe")('<div className="border-l-4 border-primary" />;'),
    reports("stripe")('<div className="border-s-2 border-s-blue-500" />;'),
    reports("stripe")(
      'cn("border-l border-transparent", isActive && "border-primary");'
    ),
    reports("stripe")(
      '<span className="absolute inset-y-0 left-0 w-0.5 bg-blue-500" />;'
    ),
    reports("stripe")(
      '<div className="shadow-[inset_2px_0_0_var(--accent)]" />;'
    ),
    reports("stripe")(
      'const style = { boxShadow: "inset 2px 0 0 var(--accent)" };'
    ),
  ],
});

tester.run("ui/no-sparkle-icon", noSparkleIcon, {
  valid: [
    'import { HiUser } from "react-icons/hi2";',
    'const note = "The sparkle rule";',
  ],
  invalid: [
    reports("sparkle")('import { HiSparkles } from "react-icons/hi2";'),
    reports("sparkle")(
      'import { HiOutlineSparkles as Magic } from "react-icons/hi2";'
    ),
    reports(
      "sparkle",
      "sparkle"
    )(
      'Icon.select({ ios: "sparkles", android: import("@expo/material-symbols/sparkles.xml") });'
    ),
  ],
});

tester.run("ui/plain-copy", plainCopy, {
  valid: [
    "const value: number | string = <p>Read and write</p>;",
    '<div className="a | b" data-id="a · b" />;',
    "<p>{t(isDark ? 'dark' : 'light')}</p>;",
    "<p>2026-01-02</p>;",
    'const log = "🔵 Checking";',
    {
      code: 'export default { a: "Log in" };',
      options: [{ everyString: true }],
    },
  ],
  invalid: [
    reports("separator")("<p>{count} components · dev only</p>;"),
    reports("separator")("<p>{first} | {second}</p>;"),
    reports(
      "separator",
      "separator"
    )('<p title={isPro ? "Pro · $29" : "Free · $0"}>x</p>;'),
    reports("emoji")("<h2>🚀 Launch</h2>;"),
    reports("emoji")('<Button label={isHot ? "🔥" : "Cold"} />;'),
    reports("symbol")("<h2>§ Terms</h2>;"),
    reports("paddedNumber")("<span>01</span>;"),
    {
      ...reports("separator")('export default { a: "Pro · $29" };'),
      options: [{ everyString: true }],
    },
  ],
});

tester.run("ui/mono-for-code-only", monoForCodeOnly, {
  valid: [
    '<code className="font-mono text-xs">{id}</code>;',
    '<p className="font-sans">Text</p>;',
  ],
  invalid: [
    reports("mono")('<h2 className="font-mono">Welcome</h2>;'),
    reports("mono")('<MenuItem className={cn("p-2", "font-mono")} />;'),
  ],
});

tester.run("ui/no-state-font-weight", noStateFontWeight, {
  valid: [
    '<a className="font-medium hover:text-foreground">Home</a>;',
    '<a className={cn("text-sm", isActive && "text-foreground")}>Home</a>;',
    '<a className={isLarge ? "font-bold" : "font-medium"}>Home</a>;',
    '<a className="md:font-medium">Home</a>;',
  ],
  invalid: [
    reports("weight")('<a className="hover:font-semibold">Home</a>;'),
    reports("weight")('<label className="has-checked:font-medium" />;'),
    reports("weight")(
      '<a className={cn("text-sm", isActive && "font-medium")}>Home</a>;'
    ),
    reports(
      "weight",
      "weight"
    )(
      '<a className={tab === selected ? "font-bold" : "font-normal"}>Home</a>;'
    ),
  ],
});

tester.run("ui/no-text-max-width", noTextMaxWidth, {
  valid: [
    '<form className="max-w-md" />;',
    '<p className="max-w-full">Text</p>;',
  ],
  invalid: [
    reports("maxWidth")('<p className="max-w-prose">Text</p>;'),
    reports("maxWidth")('<h1 className="md:max-w-[60ch]">Text</h1>;'),
  ],
});

tester.run("ui/single-input-label", singleInputLabel, {
  valid: [
    "<TextField><Label>Email</Label><Input /></TextField>;",
    '<SearchField aria-label="Filter"><SearchInput /></SearchField>;',
    '<TextField><Label>Email</Label><Input /><Button aria-label="Clear" /></TextField>;',
  ],
  invalid: [
    reports("twoLabels")(
      "<TextField><Label>Email</Label><Input aria-label={label} /></TextField>;"
    ),
    reports("twoLabels")(
      '<TextField aria-label="Email"><Label>Email</Label><Input /></TextField>;'
    ),
  ],
});

tester.run("ui/one-primary-button", onePrimaryButton, {
  valid: [
    '<div><Button>Save</Button><Button intent="outline">Cancel</Button></div>;',
    '<div><Button label="Save" /><Button variant="outlined" label="Cancel" /></div>;',
    "<div>{isNew ? <Button>Create</Button> : <Button>Save</Button>}</div>;",
    "<div><Button>Invite</Button><ModalContent><Button>Send</Button></ModalContent></div>;",
  ],
  invalid: [
    reports("manyPrimary")(
      '<div><Button>Save</Button><p><Button intent="primary">Send</Button></p></div>;'
    ),
    reports("manyPrimary")(
      "<><Button>Save</Button>{isNew && <Button>Send</Button>}</>;"
    ),
    reports("manyPrimary")(
      "<div><ModalContent><Button>Save</Button><Button>Send</Button></ModalContent></div>;"
    ),
  ],
});

tester.run("ui/no-nested-modal", noNestedModal, {
  valid: [
    "<Modal><Button /><ModalContent><p>Text</p></ModalContent></Modal>;",
    "<ModalContent><Popover><p>Help</p></Popover></ModalContent>;",
  ],
  invalid: [
    reports("nested")(
      "<ModalContent><Modal><Button /></Modal></ModalContent>;"
    ),
    reports("nested")(
      "<SheetContent><div>{isOpen && <ModalContent />}</div></SheetContent>;"
    ),
  ],
});

tester.run("ui/filter-state-in-url", filterStateInUrl, {
  valid: [
    "const [open, setOpen] = useState(false);",
    "const [filter, setFilter] = useCatalogFilter();",
  ],
  invalid: [
    reports("localViewState")('const [filter, setFilter] = useState("");'),
    reports("localViewState")('const [activeTab] = React.useState("all");'),
  ],
});
