import { describe, expect, it } from "vitest";
import { accountEmail, emailLocaleOf } from "./account-email";

describe("emailLocaleOf", () => {
  it("follows the language cookie first", () => {
    const headers = new Headers({
      cookie: "theme=dark; PARAGLIDE_LOCALE=ru",
      referer: "https://partyround.day/login",
    });
    expect(emailLocaleOf(headers)).toBe("ru");
  });

  it("reads a /ru/ page when there is no cookie", () => {
    expect(emailLocaleOf(new Headers({ referer: "https://partyround.day/ru/login" }))).toBe("ru");
    expect(emailLocaleOf(new Headers({ referer: "https://partyround.day/rules" }))).toBe("en");
  });

  it("falls back to the browser's first language, then English", () => {
    expect(emailLocaleOf(new Headers({ "accept-language": "ru-RU,en;q=0.8" }))).toBe("ru");
    expect(emailLocaleOf(new Headers())).toBe("en");
  });
});

describe("accountEmail", () => {
  it("carries the link in both parts", () => {
    const url = "https://partyround.day/api/auth/verify-email?token=t&callbackURL=x";
    const email = accountEmail({
      kind: "verify-email",
      locale: "en",
      to: "sam@example.com",
      url,
    });

    expect(email.text).toContain(url);
    expect(email.html).toContain(url.replace("&", "&amp;"));
  });

  it("escapes what it quotes in the HTML", () => {
    const email = accountEmail({
      kind: "reset-password",
      locale: "ru",
      to: "<script>@example.com",
      url: "https://partyround.day/?a=1&b=2",
    });

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("a=1&amp;b=2");
    expect(email.subject).toBe("Новый пароль для PartyRound");
  });
});
