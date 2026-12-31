import { defineRulebook, ROOM_MAX_PLAYERS } from "@partyround/game-sdk";
import { MIN_PLAYERS } from "./transition";

export const WhoAmIRulebook = defineRulebook({
  players: { min: MIN_PLAYERS, max: ROOM_MAX_PLAYERS },
  guides: {
    en: {
      title: "Who Am I",
      summary:
        "Each player gets a secret role everyone else can see, asks yes/no questions on their " +
        "turn and guesses who they are.",
      host:
        "Starts the round and plays like everyone else. With a pack loaded, the host deals its " +
        "roles instead of everyone writing them, and starts the next round at the end.",
      players:
        "Write a role for the player next to you, then take turns: ask the group yes/no " +
        "questions out loud and type your guess on the phone.",
      scoring:
        "No points and no teams: a right guess reveals your role and you are done. The round " +
        "ends when every role is guessed.",
      screen:
        "Whose turn it is and who has guessed. Roles stay hidden until they are guessed, since " +
        "everyone can see the screen.",
      rules: [
        {
          heading: "How a round goes",
          ordered: true,
          items: [
            "**Writing.** Every player writes a role for the player next to them: a famous " +
              "person, a character, an animal, an object. With a pack, the host deals its " +
              "roles instead.",
            "**Guessing.** Players take turns. On your turn ask the group yes/no questions out " +
              'loud ("Am I alive?", "Am I a cartoon?"), then type a guess. Everyone except ' +
              "you sees your role on their phone.",
            "A right guess reveals your role and you are done; a wrong guess passes the turn.",
            "The round ends when every role is guessed. The host can start another round.",
          ],
        },
      ],
      authoring: {
        heading: "Good roles",
        items: [
          "Known to the whole group: check the audience's age, country and language.",
          "Guessable with yes/no questions in a few minutes; avoid obscure or near-duplicate " +
            "names.",
          "Keep a theme together (movie villains, scientists, office life) and add a short " +
            "hint for the harder ones.",
        ],
      },
    },
    ru: {
      title: "Кто\u00a0я",
      summary:
        "Каждому достаётся тайная роль, которую видят все, кроме него. В свой ход игрок задаёт " +
        "вопросы «да/нет» и угадывает, кто он.",
      host:
        "Запускает раунд и играет, как все. Если загружен набор, ведущий раздаёт роли из него " +
        "вместо того, чтобы их писали игроки, а в конце начинает следующий раунд.",
      players:
        "Пишут роль соседу, затем ходят по очереди: задают компании вопросы «да/нет» вслух и " +
        "вводят догадку на телефоне.",
      scoring:
        "Без очков и команд: верная догадка открывает твою роль, и ты выбываешь. Раунд " +
        "заканчивается, когда угаданы все роли.",
      screen: "Чей ход и кто уже угадал. Роли скрыты, пока их не угадают: экран видят все.",
      rules: [
        {
          heading: "Как идёт раунд",
          ordered: true,
          items: [
            "**Роли.** Каждый пишет роль соседу: известного человека, персонажа, животное, " +
              "предмет. С набором ведущий раздаёт роли из него.",
            "**Угадывание.** Игроки ходят по очереди. В свой ход задавай вопросы «да/нет» " +
              "вслух («Я живой?», «Я из мультфильма?»), затем вводи догадку. Твою роль на " +
              "телефонах видят все, кроме тебя.",
            "Верная догадка открывает роль, и ты выбываешь; неверная передаёт ход.",
            "Раунд заканчивается, когда угаданы все роли. Ведущий может начать следующий.",
          ],
        },
      ],
      authoring: {
        heading: "Хорошие роли",
        items: [
          "Знакомы всей компании: учитывай возраст, страну и язык.",
          "Угадываются вопросами «да/нет» за несколько минут; без малоизвестных и похожих имён.",
          "Держи одну тему (злодеи кино, учёные, офисная жизнь) и добавляй короткую " +
            "подсказку к сложным.",
        ],
      },
    },
  },
});
