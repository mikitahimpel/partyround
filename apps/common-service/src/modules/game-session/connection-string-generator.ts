import {
  uniqueNamesGenerator,
  adjectives,
  colors,
  animals,
  names,
  starWars,
} from "unique-names-generator";

export const generateConnectionString = () =>
  uniqueNamesGenerator({
    dictionaries: [adjectives, colors, animals, names, starWars],
    separator: "-",
    style: "lowerCase",
    length: 5,
  }).replace(' ', '-');
