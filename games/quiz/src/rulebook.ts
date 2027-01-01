import { defineRulebook, ROOM_MAX_PLAYERS } from "@partyround/game-sdk";
import { MIN_PLAYERS } from "./transition";

// A question without its own `points` is worth this much; `scoring.ts` applies it.
const DEFAULT_POINTS = 10;

export const QuizRulebook = defineRulebook({
  players: { min: MIN_PLAYERS, max: ROOM_MAX_PLAYERS },
  guides: {
    en: {
      title: "Quiz",
      summary:
        "Trivia rounds answered on every player's phone. Correct answers score points for the " +
        "player or their team, one answer per team; a topic-grid round lets teams take turns " +
        "picking a theme and a price. The best score after the last question wins.",
      host:
        "Loads a pack of questions (your own, or one drafted by AI from a theme), splits the " +
        "room into teams if you like, and starts. The host answers too, like everyone else.",
      players:
        "Join with the room code, read each question on the phone or the big screen and pick " +
        "or type an answer before the others.",
      scoring:
        `A correct answer scores the question's points (${DEFAULT_POINTS} unless the pack sets ` +
        "others); a wrong one scores nothing. With teams, a team answers once: the first of its " +
        "players to answer answers for all of them.",
      screen:
        "The question with its pictures and options, who has answered, and the standings at the " +
        "end. Players' answers never appear on it.",
      rules: [
        {
          heading: "How a round goes",
          ordered: true,
          items: [
            "The host loads a pack and, optionally, splits the players into teams.",
            "Questions come one at a time. A question closes when every side has answered, its " +
              "time runs out or the host presses **Show the answer**.",
            "Then every screen shows the right answer, the explanation and who got it right, " +
              "and the host moves on with **Next question**. The button opens after a few " +
              "seconds, so everyone has time to read; the host can hold it down to go at once.",
            "A correct answer scores for the player, or for their team when teams are on.",
            "**A team answers once.** The first of its players to answer answers for the whole " +
              "team, and the others' phones show that their team has answered. A team scores a " +
              "question at most once, so agree on the answer before tapping.",
            "After the last question the round ends with team and player standings; the host " +
              "can start another round with a new pack.",
          ],
        },
        {
          heading: "Topic-grid rounds",
          ordered: true,
          items: [
            "A round can be a topic grid (a round setting, off by default). Every question then " +
              "has a theme and a price, and the host's screen and the TV show the grid: a column " +
              "per theme, a square per price.",
            "One side has the pick: a team, or a player when there are no teams. Any player of " +
              "that side picks a square on their phone; the host can pick for anyone. The last " +
              "square of a grid is no choice and opens by itself.",
            "The question opens to everyone and is answered as usual, one answer per team.",
            "A correct answer from the side that picked scores the full price; from any other " +
              "side, half of it, rounded down. A wrong answer scores nothing, so everyone answers.",
            "After the answer is shown the host goes **Back to the topic grid**. The square goes " +
              "dark and the pick passes to the next side, whatever the answer was. " +
              "When the grid is empty, the round ends with the standings.",
          ],
        },
        {
          heading: "Question types",
          items: [
            "**One answer**: pick the one correct option.",
            "**Several answers**: pick every correct option and nothing else.",
            "**Typed answer**: type it; capital letters don't matter, and the pack lists every " +
              "spelling it accepts.",
          ],
        },
      ],
      authoring: {
        heading: "Good questions",
        items: [
          "Short enough to read aloud in one breath, with one unambiguous answer.",
          "Three or four options for choice questions; plausible wrong options, no joke ones.",
          "Mix difficulties within a round, easier ones first.",
          "Add a one-line explanation when the answer is surprising.",
        ],
      },
    },
    ru: {
      title: "Викторина",
      summary:
        "Раунды вопросов, на которые каждый отвечает со своего телефона. Верный ответ приносит " +
        "очки игроку или его команде, один ответ на команду; в раунде «Сетка тем» команды по " +
        "очереди выбирают тему и цену. После последнего вопроса побеждает лучший счёт.",
      host:
        "Загружает набор вопросов (свой или черновик от ИИ по теме), при желании делит комнату " +
        "на команды и запускает игру. Ведущий тоже отвечает, как все.",
      players:
        "Входят по коду комнаты, читают вопрос на телефоне или большом экране и выбирают или " +
        "пишут ответ.",
      scoring:
        `Верный ответ приносит очки вопроса (${DEFAULT_POINTS}, если набор не задал другие), ` +
        "неверный — ничего. В командах команда отвечает один раз: за всех отвечает тот, кто " +
        "ответил первым.",
      screen:
        "Вопрос с картинками и вариантами, кто уже ответил и таблица в конце. Ответы игроков " +
        "на нём не видны.",
      rules: [
        {
          heading: "Как идёт раунд",
          ordered: true,
          items: [
            "Ведущий загружает набор и, если хочет, делит игроков на команды.",
            "Вопросы идут по одному. Вопрос закрывается, когда ответили все, вышло время или " +
              "ведущий нажал **Показать ответ**.",
            "Тогда на всех экранах видны верный ответ, пояснение и кто ответил верно, а ведущий " +
              "переходит дальше кнопкой **Следующий вопрос**. Кнопка открывается через несколько " +
              "секунд, чтобы все успели прочитать; если удержать её, ведущий перейдёт сразу.",
            "Верный ответ приносит очки игроку, а с командами — его команде.",
            "**Команда отвечает один раз.** Первый ответивший отвечает за всю команду, а у " +
              "остальных на телефоне видно, что команда уже ответила. Команда получает очки за " +
              "вопрос не больше одного раза, так что договоритесь до того, как нажать.",
            "После последнего вопроса раунд заканчивается таблицей команд и игроков; ведущий " +
              "может начать новый раунд с другим набором.",
          ],
        },
        {
          heading: "Раунды «Сетка тем»",
          ordered: true,
          items: [
            "Раунд можно сыграть как «Сетку тем» (настройка раунда, по умолчанию выключена). " +
              "Тогда у каждого вопроса есть тема и цена, а на экране ведущего и на ТВ видна " +
              "сетка: столбец на тему, клетка на цену.",
            "Выбор за одной стороной: командой или игроком, если команд нет. Любой игрок этой " +
              "стороны выбирает клетку на телефоне; ведущий может выбрать за любого. Последняя " +
              "клетка сетки открывается сама: выбирать уже не из чего.",
            "Вопрос открывается всем, и на него отвечают как обычно, один ответ на команду.",
            "Верный ответ стороны, выбравшей клетку, приносит полную цену; любой другой стороны " +
              "— половину, с округлением вниз. Неверный не стоит ничего, так что отвечают все.",
            "После ответа ведущий возвращается **К сетке тем**. Клетка гаснет, и выбор " +
              "переходит к следующей стороне, каким бы ни был ответ. Когда " +
              "сетка пуста, раунд заканчивается таблицей.",
          ],
        },
        {
          heading: "Типы вопросов",
          items: [
            "**Один ответ**: выбери единственный верный вариант.",
            "**Несколько ответов**: отметь все верные варианты и ничего лишнего.",
            "**Ответ текстом**: напиши его; регистр букв не важен, а набор перечисляет все " +
              "написания, которые засчитываются.",
          ],
        },
      ],
      authoring: {
        heading: "Хорошие вопросы",
        items: [
          "Короткие, чтобы прочитать вслух на одном дыхании, с одним бесспорным ответом.",
          "Три-четыре варианта в вопросах с выбором; правдоподобные неверные, без шуточных.",
          "Смешивай сложность в раунде, лёгкие вначале.",
          "Если ответ удивляет, добавь пояснение в одну строку.",
        ],
      },
    },
  },
});
