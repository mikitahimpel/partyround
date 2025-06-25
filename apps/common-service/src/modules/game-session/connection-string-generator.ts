import {
  uniqueNamesGenerator,
  adjectives,
  colors,
  animals,
  names,
} from "unique-names-generator";

export const generateConnectionString = () =>
  uniqueNamesGenerator({
    dictionaries: [adjectives, colors, animals, names, animals],
    separator: "-",
    style: "lowerCase",
    length: 5,
  }).replace(' ', '-');
