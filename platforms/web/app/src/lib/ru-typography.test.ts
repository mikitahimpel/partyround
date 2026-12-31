import { describe, expect, it } from "vitest";
import ru from "../../messages/ru.json";

const strings = (value: unknown): ReadonlyArray<string> => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value !== null && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
};

const messages = strings(ru);

describe("the Russian copy", () => {
  // A narrow heading would otherwise wrap the name into «Кто / я».
  it("keeps «Кто я» on one line", () => {
    expect(messages.filter((text) => /Кто[ \t]я/.test(text))).toEqual([]);
  });

  // The site speaks to one person as «ты». A plural imperative stays legal where the whole
  // group is addressed at once (the TV lobby's «Берите телефон»), so only the pronouns are held.
  it("addresses the reader as «ты», not «вы»", () => {
    const politeYou = /(?<![а-яё])(вы|вас|вам|вами|ваш[а-яё]*)(?![а-яё])/iu;
    expect(messages.filter((text) => politeYou.test(text))).toEqual([]);
  });

  // Russian quotes are «…», with „…“ for a quote inside a quote; never English “…” or straight ones.
  it("quotes with «…» and „…“", () => {
    const strayClosing = /”|"/;
    const unpairedOpening = /(?<!„[^“]*)“/;
    const wrong = messages.filter(
      (text) => strayClosing.test(text) || unpairedOpening.test(text),
    );
    expect(wrong).toEqual([]);
  });
});
