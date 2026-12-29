import type { QuestionSet } from "../schema/question-set";

export const EN_SETS: readonly [QuestionSet, ...ReadonlyArray<QuestionSet>] = [
  {
    id: "en-general",
    title: "Something for everyone",
    locale: "en",
    rounds: [
      {
        themes: [
          {
            title: "Planets",
            questions: [
              { question: "Which planet is closest to the Sun?", answer: "Mercury" },
              { question: "Which planet is famous for its bright rings?", answer: "Saturn" },
              { question: "Which planet is called the Red Planet?", answer: "Mars" },
              { question: "What is the largest planet in the Solar System?", answer: "Jupiter" },
              {
                question: "Which planet spins on its side, its axis tipped almost flat?",
                answer: "Uranus",
                special: "bid",
              },
            ],
          },
          {
            title: "In the kitchen",
            questions: [
              { question: "Which appliance keeps food cold?", answer: "A fridge" },
              { question: "What is the main ingredient of guacamole?", answer: "Avocado" },
              { question: "Which grain is cooked slowly to make risotto?", answer: "Rice" },
              { question: "Which spice gives curry its yellow colour?", answer: "Turmeric" },
              {
                question:
                  "What do French cooks call chopped carrot, celery and onion fried as a base?",
                answer: "Mirepoix",
              },
            ],
          },
          {
            title: "Animals",
            questions: [
              {
                question: "What is the largest animal that has ever lived?",
                answer: "The blue whale",
              },
              { question: "What is a baby kangaroo called?", answer: "A joey" },
              { question: "How many legs does a spider have?", answer: "Eight", special: "gift" },
              { question: "Which bird is the fastest in a dive?", answer: "The peregrine falcon" },
              {
                question: "Which mammal lays eggs and has a bill like a duck's?",
                answer: "The platypus",
              },
            ],
          },
          {
            title: "Words",
            questions: [
              { question: "What is the opposite of “ancient”?", answer: "Modern" },
              {
                question: "What is a word that reads the same both ways, like “level”?",
                answer: "A palindrome",
              },
              { question: "How many letters are in the English alphabet?", answer: "26" },
              {
                question: "What is a word made of the first letters of others, like NASA?",
                answer: "An acronym",
              },
              {
                question: "What is a word that imitates a sound, like “buzz”, called?",
                answer: "Onomatopoeia",
              },
            ],
          },
          {
            title: "Sport",
            questions: [
              {
                question: "How many players does a football team have on the pitch?",
                answer: "Eleven",
              },
              { question: "Which sport is played with a shuttlecock?", answer: "Badminton" },
              { question: "How many rings are on the Olympic flag?", answer: "Five" },
              { question: "In tennis, what is a score of zero called?", answer: "Love" },
              { question: "How long is a marathon, in kilometres?", answer: "42.195 km" },
            ],
          },
        ],
      },
      {
        themes: [
          {
            title: "Geography",
            questions: [
              { question: "What is the capital of Japan?", answer: "Tokyo" },
              { question: "Which is the longest river in South America?", answer: "The Amazon" },
              { question: "Which is the largest country by area?", answer: "Russia" },
              { question: "What is the smallest country in the world?", answer: "Vatican City" },
              { question: "Which is the largest hot desert in the world?", answer: "The Sahara" },
            ],
          },
          {
            title: "Science",
            questions: [
              { question: "Which gas do plants take in from the air?", answer: "Carbon dioxide" },
              { question: "What is the chemical symbol for gold?", answer: "Au" },
              {
                question: "At what temperature in Celsius does water boil at sea level?",
                answer: "100 °C",
              },
              {
                question: "What is the hardest natural material?",
                answer: "Diamond",
                special: "gift",
              },
              { question: "Who set out the three laws of motion?", answer: "Isaac Newton" },
            ],
          },
          {
            title: "Art",
            questions: [
              { question: "Who painted the Mona Lisa?", answer: "Leonardo da Vinci" },
              {
                question: "Which Dutch painter made “The Starry Night”?",
                answer: "Vincent van Gogh",
              },
              { question: "In which city is the Louvre?", answer: "Paris" },
              { question: "Which movement is Salvador Dalí best known for?", answer: "Surrealism" },
              {
                question: "Which Mexican painter is famous for her self-portraits?",
                answer: "Frida Kahlo",
              },
            ],
          },
          {
            title: "Music",
            questions: [
              { question: "How many strings does a standard guitar have?", answer: "Six" },
              { question: "How many lines make up a musical staff?", answer: "Five" },
              { question: "Which instrument usually has 88 keys?", answer: "The piano" },
              { question: "Who composed the “Moonlight” Sonata?", answer: "Ludwig van Beethoven" },
              { question: "Which band recorded the album “Abbey Road”?", answer: "The Beatles" },
            ],
          },
          {
            title: "History",
            questions: [
              { question: "Which liner sank on its first voyage in 1912?", answer: "The Titanic" },
              {
                question: "Who was the first person to walk on the Moon?",
                answer: "Neil Armstrong",
              },
              {
                question: "In which year did the Berlin Wall fall?",
                answer: "1989",
                special: "bid",
              },
              { question: "Who was the first person in space?", answer: "Yuri Gagarin" },
              { question: "Which empire built Machu Picchu?", answer: "The Inca Empire" },
            ],
          },
        ],
      },
    ],
    final: {
      theme: "Inventions",
      question: "Who was granted a patent for the telephone in 1876?",
      answer: "Alexander Graham Bell",
    },
  },
];
