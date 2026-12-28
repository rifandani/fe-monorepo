import { defaultLocale } from "@workspace/core/i18n/locale";
import type { Locale } from "@workspace/core/i18n/locale";
import type { Locale as DateFnsLocale } from "date-fns";
import { format } from "date-fns/format";
import { isValid } from "date-fns/isValid";
import { enUS } from "date-fns/locale/en-US";
import { id } from "date-fns/locale/id";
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
  const date = isValid(parsed) ? parsed : new Date(value);

  if (!isValid(date)) {
    return value;
  }

  return format(date, "PPP", { locale: dateFnsLocales[locale] });
};
