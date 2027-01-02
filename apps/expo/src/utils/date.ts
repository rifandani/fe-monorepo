import { defaultLocale } from "@workspace/core/i18n/locale";
import type { Locale } from "@workspace/core/i18n/locale";
import type { Locale as DateFnsLocale } from "date-fns";
import { format } from "date-fns/format";
import { isValid } from "date-fns/isValid";
import { enUS } from "date-fns/locale/en-US";
import { id } from "date-fns/locale/id";
import { parse } from "date-fns/parse";
import { parseISO } from "date-fns/parseISO";

const dateFnsLocales: Record<Locale, DateFnsLocale> = {
  "en-us": enUS,
  "id-id": id,
};

export const formatDisplayDate = (
  value: string,
  locale: Locale = defaultLocale
): string => {
  const parsed = parseISO(value);

  const date = isValid(parsed) ? parsed : parse(value, "yyyy-M-d", new Date(0));

  if (!isValid(date)) {
    return value;
  }

  return format(date, "PPP", { locale: dateFnsLocales[locale] });
};
