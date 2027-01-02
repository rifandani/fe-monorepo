interface CookieAttributes {
  value: string;
  "max-age"?: number | undefined;
  expires?: Date | undefined;
  domain?: string | undefined;
  path?: string | undefined;
  secure?: boolean;
  httponly?: boolean;
  samesite?: "strict" | "lax" | "none" | undefined;
  [key: string]: string | number | boolean | Date | undefined;
}

type CookieAttrHandler = (attrObj: CookieAttributes, attrValue: string) => void;

const trimOrUndefined = (value: string): string | undefined =>
  value ? value.trim() : undefined;

const isSameSite = (
  value: string
): value is NonNullable<CookieAttributes["samesite"]> =>
  value === "strict" || value === "lax" || value === "none";

const COOKIE_ATTR_HANDLERS = {
  "max-age": (attrObj, attrValue) => {
    attrObj["max-age"] = attrValue
      ? Math.trunc(Number(attrValue.trim()))
      : undefined;
  },
  expires: (attrObj, attrValue) => {
    attrObj.expires = attrValue ? new Date(attrValue.trim()) : undefined;
  },
  domain: (attrObj, attrValue) => {
    attrObj.domain = trimOrUndefined(attrValue);
  },
  path: (attrObj, attrValue) => {
    attrObj.path = trimOrUndefined(attrValue);
  },
  secure: (attrObj) => {
    attrObj.secure = true;
  },
  httponly: (attrObj) => {
    attrObj.httponly = true;
  },
  samesite: (attrObj, attrValue) => {
    const sameSite = attrValue.trim().toLowerCase();

    attrObj.samesite = isSameSite(sameSite) ? sameSite : undefined;
  },
} satisfies Record<string, CookieAttrHandler>;

const isKnownCookieAttr = (
  name: string
): name is keyof typeof COOKIE_ATTR_HANDLERS =>
  Object.hasOwn(COOKIE_ATTR_HANDLERS, name);

const applyCookieAttribute = (
  attrObj: CookieAttributes,
  attribute: string
): void => {
  const separatorIndex = attribute.indexOf("=");
  const hasValue = separatorIndex !== -1;
  const attrValue = hasValue ? attribute.slice(separatorIndex + 1) : "";

  const normalizedAttrName = (
    hasValue ? attribute.slice(0, separatorIndex) : attribute
  )
    .trim()
    .toLowerCase();

  if (isKnownCookieAttr(normalizedAttrName)) {
    COOKIE_ATTR_HANDLERS[normalizedAttrName](attrObj, attrValue);

    return;
  }

  attrObj[normalizedAttrName] = attrValue ? attrValue.trim() : true;
};

const COOKIE_SEPARATOR = /(?<!;\s*expires=[a-z]+), /iu;

export const parseSetCookieHeader = (
  setCookie: string
): Map<string, CookieAttributes> => {
  const cookies = new Map<string, CookieAttributes>();
  const cookieArray = setCookie.split(COOKIE_SEPARATOR);

  for (const cookieString of cookieArray) {
    const semicolonIndex = cookieString.indexOf(";");
    const hasAttributes = semicolonIndex !== -1;

    const nameValue = (
      hasAttributes ? cookieString.slice(0, semicolonIndex) : cookieString
    ).trim();

    const attributes = hasAttributes
      ? cookieString
          .slice(semicolonIndex + 1)
          .split(";")
          .map((part) => part.trim())
      : [];

    const equalsIndex = nameValue.indexOf("=");

    const name =
      equalsIndex === -1 ? nameValue : nameValue.slice(0, equalsIndex);

    const value = equalsIndex === -1 ? "" : nameValue.slice(equalsIndex + 1);

    if (!name) {
      continue;
    }

    const attrObj: CookieAttributes = { value };

    for (const attribute of attributes) {
      applyCookieAttribute(attrObj, attribute);
    }

    cookies.set(name, attrObj);
  }

  return cookies;
};
