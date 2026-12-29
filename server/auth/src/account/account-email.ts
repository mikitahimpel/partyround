/** The languages the web app speaks; mail goes out in the one the user was using. */
export type EmailLocale = "en" | "ru";

export type EmailKind = "verify-email" | "reset-password";

export type OutgoingEmail = {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
};

type EmailInput = {
  readonly kind: EmailKind;
  readonly locale: EmailLocale;
  readonly to: string;
  readonly name: string;
  readonly url: string;
};

type Copy = {
  readonly subject: string;
  readonly greeting: (name: string) => string;
  readonly body: (email: string) => ReadonlyArray<string>;
  readonly action: string;
  readonly footer: ReadonlyArray<string>;
};

// The reset link lives for better-auth's default hour.
const COPY: Readonly<Record<EmailKind, Readonly<Record<EmailLocale, Copy>>>> = {
  "verify-email": {
    en: {
      subject: "Confirm your PartyRound address",
      greeting: (name) => `Hi ${name},`,
      body: (email) => [
        `Confirm that ${email} is yours to finish setting up your PartyRound account.`,
        "Once it is confirmed, Continue with Google on the sign-in page opens this same " +
          "account, if your Google account uses this address.",
      ],
      action: "Confirm address",
      footer: [
        "If you did not create a PartyRound account, do not open the link: someone typed your " +
          "address by mistake, and without the link the account stays unconfirmed.",
      ],
    },
    ru: {
      subject: "Подтвердите адрес в PartyRound",
      greeting: (name) => `Привет, ${name}!`,
      body: (email) => [
        `Подтвердите, что адрес ${email} ваш, — так вы закончите создание аккаунта PartyRound.`,
        "После этого «Продолжить с Google» на странице входа откроет этот же аккаунт, если " +
          "ваш Google-аккаунт на этот адрес.",
      ],
      action: "Подтвердить адрес",
      footer: [
        "Если вы не создавали аккаунт в PartyRound, не открывайте ссылку: кто-то ввёл ваш " +
          "адрес по ошибке, и без ссылки аккаунт останется неподтверждённым.",
      ],
    },
  },
  "reset-password": {
    en: {
      subject: "Set a new PartyRound password",
      greeting: (name) => `Hi ${name},`,
      body: (email) => [
        `Someone asked to set a new password for the PartyRound account at ${email}.`,
        "The new password also confirms this address and signs out every other device. " +
          "The link works for one hour.",
      ],
      action: "Set a new password",
      footer: ["If it was not you, ignore this email: your password stays as it is."],
    },
    ru: {
      subject: "Новый пароль для PartyRound",
      greeting: (name) => `Привет, ${name}!`,
      body: (email) => [
        `Кто-то попросил задать новый пароль для аккаунта PartyRound с адресом ${email}.`,
        "Новый пароль заодно подтвердит этот адрес и выйдет из аккаунта на всех других " +
          "устройствах. Ссылка действует один час.",
      ],
      action: "Задать новый пароль",
      footer: ["Если это были не вы, просто удалите письмо: пароль останется прежним."],
    },
  },
};

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]!);

const paragraph = (text: string) =>
  `<p style="margin:0 0 16px;line-height:1.5">${escapeHtml(text)}</p>`;

const button = (label: string, url: string) =>
  `<p style="margin:24px 0"><a href="${escapeHtml(url)}" style="display:inline-block;` +
  `padding:12px 20px;border-radius:10px;background:#1c1917;color:#fafaf9;` +
  `text-decoration:none;font-weight:600">${escapeHtml(label)}</a></p>`;

const muted = (text: string) =>
  `<p style="margin:0 0 12px;line-height:1.5;color:#78716c;font-size:13px">` +
  `${escapeHtml(text)}</p>`;

/** The confirmation or reset email in the user's language, as plain text and HTML. */
export const accountEmail = ({ kind, locale, to, name, url }: EmailInput): OutgoingEmail => {
  const copy = COPY[kind][locale];
  const body = copy.body(to);
  const text = [copy.greeting(name), ...body, `${copy.action}: ${url}`, ...copy.footer].join(
    "\n\n",
  );
  const html =
    `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#1c1917;` +
    `max-width:480px">` +
    [paragraph(copy.greeting(name)), ...body.map(paragraph), button(copy.action, url)].join("") +
    copy.footer.map(muted).join("") +
    `</div>`;
  return { to, subject: copy.subject, text, html };
};

// The web app keeps the chosen language in Paraglide's cookie; a page under /ru/ is Russian.
const LOCALE_COOKIE = /(?:^|;\s*)PARAGLIDE_LOCALE=(en|ru)\b/;
const RUSSIAN_PATH = /^\/ru(?:\/|$)/;
const RUSSIAN_LANGUAGE = /^ru\b/i;

const pathOf = (url: string | null) => {
  if (!url) return null;
  try {
    return new URL(url).pathname;
  } catch {
    return null;
  }
};

/** The language of the page that asked for the email. */
export const emailLocaleOf = (headers: Headers): EmailLocale => {
  const cookie = LOCALE_COOKIE.exec(headers.get("cookie") ?? "")?.[1];
  if (cookie === "en" || cookie === "ru") return cookie;
  const referrer = pathOf(headers.get("referer"));
  if (referrer !== null) return RUSSIAN_PATH.test(referrer) ? "ru" : "en";
  const preferred = headers.get("accept-language")?.split(",")[0]?.trim() ?? "";
  return RUSSIAN_LANGUAGE.test(preferred) ? "ru" : "en";
};
