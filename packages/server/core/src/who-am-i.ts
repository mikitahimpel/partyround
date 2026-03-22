/**
 * Who Am I game engine implementation.
 *
 * State machine:
 *   waiting → planning (roles assigned, players name them)
 *   planning → playing (all roles named, guessing begins)
 *   playing → round-ended (all roles guessed)
 *   round-ended → planning (next round) | finished
 *
 * TODO: Implement as GameEngine Layer once services are migrated
 */
export {};
