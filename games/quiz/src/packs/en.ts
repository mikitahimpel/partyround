import type { QuizPackContent } from "../content";
import { choice } from "./choice";

// Three themes of five prices each, so the pack also plays as a topic grid.
export const EN_PACK: QuizPackContent = {
  questions: [
    choice("planets-100", "Space", 100, "easy", "Which planet do we live on?", "Earth", [
      "Mars",
      "Venus",
      "Jupiter",
    ]),
    choice("planets-200", "Space", 200, "easy", "Which planet is called the Red Planet?", "Mars", [
      "Venus",
      "Saturn",
      "Mercury",
    ]),
    choice(
      "planets-300",
      "Space",
      300,
      "medium",
      "Which planet has the brightest rings?",
      "Saturn",
      ["Neptune", "Mars", "Earth"],
    ),
    choice("planets-400", "Space", 400, "medium", "What is the largest planet?", "Jupiter", [
      "Saturn",
      "Neptune",
      "Earth",
    ]),
    choice("planets-500", "Space", 500, "hard", "Which planet is closest to the Sun?", "Mercury", [
      "Venus",
      "Mars",
      "Earth",
    ]),
    choice("food-100", "Food", 100, "easy", "Which fruit is yellow and curved?", "Banana", [
      "Apple",
      "Plum",
      "Cherry",
    ]),
    choice("food-200", "Food", 200, "easy", "Which country gave the world pizza?", "Italy", [
      "Spain",
      "Greece",
      "France",
    ]),
    choice("food-300", "Food", 300, "medium", "What is guacamole mostly made of?", "Avocado", [
      "Peas",
      "Cucumber",
      "Spinach",
    ]),
    choice("food-400", "Food", 400, "medium", "Which grain is used for risotto?", "Rice", [
      "Barley",
      "Wheat",
      "Oats",
    ]),
    choice(
      "food-500",
      "Food",
      500,
      "hard",
      "Which spice gives curry its yellow colour?",
      "Turmeric",
      ["Paprika", "Cinnamon", "Cumin"],
    ),
    choice("animals-100", "Animals", 100, "easy", "Which animal says “moo”?", "Cow", [
      "Sheep",
      "Goat",
      "Horse",
    ]),
    choice("animals-200", "Animals", 200, "easy", "What is a baby dog called?", "Puppy", [
      "Kitten",
      "Calf",
      "Foal",
    ]),
    choice(
      "animals-300",
      "Animals",
      300,
      "medium",
      "What is the largest animal alive?",
      "Blue whale",
      ["Elephant", "Giraffe", "Great white shark"],
    ),
    choice("animals-400", "Animals", 400, "medium", "How many legs does a spider have?", "Eight", [
      "Six",
      "Ten",
      "Twelve",
    ]),
    choice("animals-500", "Animals", 500, "hard", "Which bird can fly backwards?", "Hummingbird", [
      "Sparrow",
      "Swallow",
      "Pigeon",
    ]),
  ],
};
