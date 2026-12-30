import type { WhoAmIPackContent } from "./content";

const rolesOf = (names: ReadonlyArray<string>) => names.map((name) => ({ name }));

// Known across ages and countries, so a mixed group can guess them in a few questions.
const FAMOUS_EN: WhoAmIPackContent = {
  theme: "Characters everyone knows",
  roles: rolesOf([
    "Harry Potter",
    "Sherlock Holmes",
    "Mickey Mouse",
    "Batman",
    "Spider-Man",
    "Cinderella",
    "Darth Vader",
    "Shrek",
    "Pikachu",
    "Mario",
    "Homer Simpson",
    "SpongeBob",
    "Superman",
    "Elsa",
    "Winnie the Pooh",
    "James Bond",
    "Santa Claus",
    "Dracula",
    "Robin Hood",
    "Peter Pan",
    "Tarzan",
    "Gandalf",
    "Yoda",
    "Captain Hook",
  ]),
};

const FAMOUS_RU: WhoAmIPackContent = {
  theme: "Персонажи, которых знают все",
  roles: rolesOf([
    "Гарри Поттер",
    "Шерлок Холмс",
    "Чебурашка",
    "Бэтмен",
    "Человек-паук",
    "Золушка",
    "Дарт Вейдер",
    "Шрек",
    "Винни-Пух",
    "Карлсон",
    "Буратино",
    "Колобок",
    "Баба-яга",
    "Дед Мороз",
    "Кощей Бессмертный",
    "Джеймс Бонд",
    "Дракула",
    "Робин Гуд",
    "Питер Пэн",
    "Маша из «Маши и Медведя»",
    "Крокодил Гена",
    "Волк из «Ну, погоди!»",
    "Микки Маус",
    "Супермен",
  ]),
};

/** A pack the game ships with, in one language. */
export interface WhoAmIBuiltInPack {
  readonly locale: "en" | "ru";
  readonly title: string;
  readonly content: WhoAmIPackContent;
}

export const WHO_AM_I_BUILT_IN_PACKS: ReadonlyArray<WhoAmIBuiltInPack> = [
  { locale: "en", title: "Famous characters", content: FAMOUS_EN },
  { locale: "ru", title: "Знаменитые персонажи", content: FAMOUS_RU },
];
