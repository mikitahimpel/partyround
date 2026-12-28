// The privacy policy and terms, written in full for each language rather than split into one
// message per sentence: a legal text is read and reviewed as a whole.

export type LegalSection = { readonly heading: string; readonly paragraphs: ReadonlyArray<string> };
export type LegalText = {
  readonly title: string;
  readonly description: string;
  readonly updated: string;
  readonly sections: ReadonlyArray<LegalSection>;
};

const SOURCE = "https://github.com/mikitahimpel/partyround";
const CONTACT = `${SOURCE}/issues`;

const privacyEn: LegalText = {
  title: "Privacy policy",
  description: "What PartyRound stores about you, why, and how to have it deleted.",
  updated: "Last updated 28 December 2026",
  sections: [
    {
      heading: "Who we are",
      paragraphs: [
        `PartyRound (partyround.day) is a set of party games played in the browser and on Apple TV. Its source code is public at ${SOURCE}.`,
      ],
    },
    {
      heading: "What we store",
      paragraphs: [
        "Account: your name, email address and a hashed password. If you sign in with Google, we receive your name, email address and profile picture from Google and nothing else.",
        "Guests: a player who joins by code without an account gives only a display name. It is kept with the room, and the device keeps a signed token for 24 hours so the player can rejoin.",
        "Games: the rooms you open, the players in them, scores, and the question packs, decks and pictures you create.",
        "Connected apps: if you connect an assistant over MCP, we keep the access it was granted until you revoke it.",
      ],
    },
    {
      heading: "How it is used",
      paragraphs: [
        "Only to run the games: to sign you in, show your rooms and content, and connect players and screens. There are no ads, no analytics trackers, and your data is never sold.",
        "When you ask the AI helper to write questions or draw a picture, the text of that request is sent to the AI provider (Google Gemini or Anthropic) to produce the answer.",
      ],
    },
    {
      heading: "Where it lives",
      paragraphs: [
        "PartyRound runs on Cloudflare (servers, database, file storage and logs). Logs used to fix problems are kept for a limited time.",
        "Your browser keeps your session in a cookie and in local storage, along with your theme and language. Clearing them signs you out.",
      ],
    },
    {
      heading: "Your choices",
      paragraphs: [
        `To see, correct or delete your account and everything it holds, open an issue at ${CONTACT} (do not post personal details there; we will reply on how to verify the account privately). Revoking Google's access in your Google account stops future Google sign-ins.`,
      ],
    },
  ],
};

const privacyRu: LegalText = {
  title: "Политика конфиденциальности",
  description: "Что PartyRound хранит о вас, зачем и как это удалить.",
  updated: "Обновлено 28 декабря 2026",
  sections: [
    {
      heading: "Кто мы",
      paragraphs: [
        `PartyRound (partyround.day) — набор игр для компании в браузере и на Apple TV. Исходный код открыт: ${SOURCE}.`,
      ],
    },
    {
      heading: "Что мы храним",
      paragraphs: [
        "Аккаунт: имя, адрес почты и хеш пароля. При входе через Google мы получаем от Google только имя, почту и фото профиля.",
        "Гости: игрок, который входит по коду без аккаунта, указывает только имя. Оно хранится вместе с комнатой, а устройство 24 часа держит подписанный токен, чтобы игрок мог вернуться.",
        "Игры: комнаты, которые вы открываете, игроки в них, очки, а также наборы вопросов, колоды и картинки, которые вы создаёте.",
        "Подключённые приложения: если вы подключили ассистента по MCP, мы храним выданный ему доступ, пока вы его не отзовёте.",
      ],
    },
    {
      heading: "Как это используется",
      paragraphs: [
        "Только чтобы игры работали: вход, ваши комнаты и материалы, связь игроков и экранов. Нет рекламы и трекеров аналитики, данные не продаются.",
        "Когда вы просите ИИ-помощника написать вопросы или нарисовать картинку, текст запроса уходит провайдеру ИИ (Google Gemini или Anthropic), чтобы получить ответ.",
      ],
    },
    {
      heading: "Где это хранится",
      paragraphs: [
        "PartyRound работает на Cloudflare (серверы, база данных, хранилище файлов и логи). Логи для разбора ошибок хранятся ограниченное время.",
        "Браузер хранит вашу сессию в cookie и в локальном хранилище, вместе с темой и языком. Если их очистить, вы выйдете из аккаунта.",
      ],
    },
    {
      heading: "Ваш выбор",
      paragraphs: [
        `Чтобы посмотреть, исправить или удалить аккаунт и всё, что в нём есть, создайте issue на ${CONTACT} (не пишите там личных данных; мы ответим, как подтвердить аккаунт приватно). Если отозвать доступ PartyRound в аккаунте Google, вход через Google перестанет работать.`,
      ],
    },
  ],
};

const termsEn: LegalText = {
  title: "Terms of use",
  description: "The rules for using PartyRound.",
  updated: "Last updated 28 December 2026",
  sections: [
    {
      heading: "Using PartyRound",
      paragraphs: [
        "PartyRound is free to use for playing with friends. Keep what you create and share in rooms legal and respectful; we may remove content or accounts that are used to harm others.",
        "You keep the rights to the questions, decks and pictures you make, and you let us store and show them to the players you share them with.",
        "AI-written questions and pictures can be wrong or odd; check them before a game that matters.",
      ],
    },
    {
      heading: "No warranty",
      paragraphs: [
        "PartyRound is provided as is, without guarantees that it is always available or error free. We are not liable for losses from using it, to the extent the law allows.",
      ],
    },
    {
      heading: "Changes and contact",
      paragraphs: [
        `These terms may change; the date above shows the latest version. Questions go to ${CONTACT}.`,
      ],
    },
  ],
};

const termsRu: LegalText = {
  title: "Условия использования",
  description: "Правила использования PartyRound.",
  updated: "Обновлено 28 декабря 2026",
  sections: [
    {
      heading: "Как пользоваться PartyRound",
      paragraphs: [
        "PartyRound бесплатен для игры с друзьями. То, что вы создаёте и показываете в комнатах, должно быть законным и уважительным; мы можем удалить материалы или аккаунты, которые используют во вред другим.",
        "Права на ваши вопросы, колоды и картинки остаются за вами; вы разрешаете нам хранить их и показывать игрокам, с которыми вы ими делитесь.",
        "Вопросы и картинки от ИИ могут быть неточными или странными: проверьте их перед важной игрой.",
      ],
    },
    {
      heading: "Без гарантий",
      paragraphs: [
        "PartyRound предоставляется как есть, без гарантий постоянной доступности и отсутствия ошибок. В пределах, допустимых законом, мы не отвечаем за убытки от его использования.",
      ],
    },
    {
      heading: "Изменения и связь",
      paragraphs: [
        `Условия могут меняться; дата выше показывает последнюю версию. Вопросы — на ${CONTACT}.`,
      ],
    },
  ],
};

export const legalTexts = {
  privacy: { en: privacyEn, ru: privacyRu },
  terms: { en: termsEn, ru: termsRu },
} as const;
