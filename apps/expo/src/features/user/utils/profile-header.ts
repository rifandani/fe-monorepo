import type { Locale } from "@workspace/core/i18n/locale";

import type { GetUserApiResponseSchema } from "@/features/user/schemas";
import { formatDisplayDate } from "@/utils/date";

interface ProfileHeaderView {
  username: string;
  email: string;
  image: string | null;
  birthDate: string | null;
}

const emptyProfileHeaderView: ProfileHeaderView = {
  username: "",
  email: "",
  image: null,
  birthDate: null,
};

export const toProfileHeaderView = (
  user: GetUserApiResponseSchema | undefined,
  locale: Locale
): ProfileHeaderView => {
  if (user === undefined) {
    return emptyProfileHeaderView;
  }

  return {
    username: user.username,
    email: user.email,
    image: user.image,
    birthDate:
      user.birthDate === "" ? null : formatDisplayDate(user.birthDate, locale),
  };
};
