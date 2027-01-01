import { defineRulebook } from "@partyround/game-sdk";
import { BID_NAME, BOARD_NAME, GIFT_NAME } from "./name";
import {
  EARLY_PRESS_LOCKOUT_MS,
  MAX_CONTESTANTS,
  MAX_SPECIALS_PER_ROUND,
  MAX_QUESTIONS_PER_THEME,
  MAX_ROUNDS,
  MAX_THEMES_PER_ROUND,
  MIN_CONTESTANTS,
  MIN_QUESTIONS_PER_THEME,
  MIN_ROUNDS,
  MIN_THEMES_PER_ROUND,
  QUESTIONS_PER_THEME,
  ROUNDS,
  THEMES_PER_ROUND,
  roundValues,
} from "./rules";

const values = (round: number) => roundValues(round, QUESTIONS_PER_THEME).join(", ");
const themes = `${MIN_THEMES_PER_ROUND}–${MAX_THEMES_PER_ROUND}`;
const questions = `${MIN_QUESTIONS_PER_THEME}–${MAX_QUESTIONS_PER_THEME}`;
const rounds = `${MIN_ROUNDS}–${MAX_ROUNDS}`;
const lockoutSeconds = EARLY_PRESS_LOCKOUT_MS / 1000;

export const BoardRulebook = defineRulebook({
  players: { min: MIN_CONTESTANTS, max: MAX_CONTESTANTS },
  guides: {
    en: {
      title: BOARD_NAME.en,
      summary:
        "Players pick questions from a board of themes and buzz in to answer; the host judges, " +
        "and the highest score after the final wins.",
      host:
        "Loads a set, reads each question aloud and judges the answers: right, wrong or no " +
        "answer. The host presents and doesn't play.",
      players:
        `${MIN_CONTESTANTS}–${MAX_CONTESTANTS} players. The phone is a buzzer: press once the ` +
        "question is read, answer aloud if you were first, and pick the next cell when you " +
        "have control.",
      scoring:
        "A right answer adds the cell's value and a wrong one takes it off, so scores can go " +
        "below zero. Everyone plays for themselves; there are no teams.",
      screen:
        "The board, the open question, who buzzed first and the scores. Best on a TV everyone " +
        "can see.",
      rules: [
        {
          heading: "How a round goes",
          ordered: true,
          items: [
            `The pack sets the board's size: ${themes} themes of ${questions} questions, ` +
              `${rounds} rounds and a final or none. The built-in sets play ${ROUNDS} rounds ` +
              `of ${THEMES_PER_ROUND} themes × ${QUESTIONS_PER_THEME} and a final.`,
            `Every round is worth more: with ${QUESTIONS_PER_THEME} questions a theme, round ` +
              `one is worth ${values(1)} and round two ${values(2)}.`,
            "The player in control picks a cell; the last cell of a round opens by itself. The " +
              "first pick of the game goes to a random player.",
            "The question appears on every screen while the host reads it out. The buzzers " +
              "open after a short pause; pressing before they open locks that player out for " +
              `${lockoutSeconds} second.`,
            "The first to buzz answers aloud and the host judges. A right answer adds the value " +
              "and gives that player control. A wrong one takes the value off and reopens the " +
              "buzzers to the others.",
            "If nobody answers in time, the host reveals the answer.",
          ],
        },
        {
          heading: "Special cells",
          items: [
            `**${GIFT_NAME.en}**: the player in control must hand the question to another ` +
              "player, who answers alone.",
            `**${BID_NAME.en}**: every player bids in secret, from the cell's value up to their ` +
              "score. The highest bid answers alone for that amount; if everyone passes, the " +
              "player in control answers for the value.",
            `A round has at most ${MAX_SPECIALS_PER_ROUND} special cells.`,
          ],
        },
        {
          heading: "The final",
          items: [
            "Only when the pack has one; without it, the game ends on the last board.",
            "One theme. Players with points wager any part of their score in secret, then type " +
              "an answer.",
            "The host judges each answer: right wins the wager, wrong loses it. The highest " +
              "score after the final wins.",
          ],
        },
      ],
      authoring: {
        heading: "Good question sets",
        items: [
          "Themes are short and clear; questions in a theme get harder as the value grows.",
          "Every question has one answer the host can judge at a glance.",
          "Write everything in the set's language.",
        ],
      },
    },
    ru: {
      title: BOARD_NAME.ru,
      summary:
        "Игроки выбирают вопросы на табло тем и жмут кнопку, чтобы ответить; ведущий судит, а " +
        "после финала побеждает лучший счёт.",
      host:
        "Загружает набор, читает каждый вопрос вслух и судит ответы: верно, неверно или без " +
        "ответа. Ведущий ведёт игру и сам не играет.",
      players:
        `${MIN_CONTESTANTS}–${MAX_CONTESTANTS} игроков. Телефон — это кнопка: жми, когда ` +
        "вопрос прочитан, отвечай вслух, если успел первым, и выбирай следующую клетку, когда " +
        "ход за тобой.",
      scoring:
        "Верный ответ добавляет цену клетки, неверный отнимает её, так что счёт может уйти в " +
        "минус. Каждый играет сам за себя, команд нет.",
      screen:
        "Табло, открытый вопрос, кто нажал первым, и счёт. Лучше всего на ТВ, который видят все.",
      rules: [
        {
          heading: "Как идёт раунд",
          ordered: true,
          items: [
            `Размер табло задаёт набор: ${themes} тем по ${questions} вопросов, ` +
              `${rounds} раунда и финал или без него. Готовые наборы — это ${ROUNDS} раунда ` +
              `по ${THEMES_PER_ROUND} тем × ${QUESTIONS_PER_THEME} и финал.`,
            `Каждый раунд дороже прошлого: при ${QUESTIONS_PER_THEME} вопросах в теме цены ` +
              `первого раунда ${values(1)}, второго — ${values(2)}.`,
            "Игрок, у которого ход, выбирает клетку; последняя клетка раунда открывается сама. " +
              "Первый выбор в игре достаётся случайному игроку.",
            "Вопрос появляется на всех экранах, пока ведущий читает его вслух. Кнопки " +
              "открываются после короткой паузы; кто нажал раньше, выбывает на " +
              `${lockoutSeconds} секунду.`,
            "Нажавший первым отвечает вслух, ведущий судит. Верный ответ добавляет цену и " +
              "передаёт ход этому игроку. Неверный отнимает цену и снова открывает кнопки " +
              "остальным.",
            "Если никто не ответил вовремя, ведущий показывает ответ.",
          ],
        },
        {
          heading: "Особые клетки",
          items: [
            `**${GIFT_NAME.ru}**: игрок, у которого ход, отдаёт вопрос другому игроку, и тот ` +
              "отвечает один.",
            `**${BID_NAME.ru}**: каждый тайно ставит от цены клетки до своего счёта. Отвечает ` +
              "один тот, кто поставил больше, на сумму ставки; если все пасуют, отвечает игрок, " +
              "у которого ход, за цену клетки.",
            `В раунде не больше ${MAX_SPECIALS_PER_ROUND} особых клеток.`,
          ],
        },
        {
          heading: "Финал",
          items: [
            "Только если он есть в наборе; без него игра заканчивается на последнем табло.",
            "Одна тема. Игроки с очками тайно ставят любую часть своего счёта, потом пишут ответ.",
            "Ведущий судит каждый ответ: верный выигрывает ставку, неверный её теряет. После " +
              "финала побеждает лучший счёт.",
          ],
        },
      ],
      authoring: {
        heading: "Хорошие наборы",
        items: [
          "Темы короткие и понятные; в теме вопросы сложнее с ростом цены.",
          "У каждого вопроса один ответ, который ведущий проверит с одного взгляда.",
          "Пиши всё на языке набора.",
        ],
      },
    },
  },
});
