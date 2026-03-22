/**
 * Quiz game engine implementation.
 *
 * State machine:
 *   waiting → planning (admin creates questions, optionally via AI)
 *   planning → playing (questions presented one at a time, players answer)
 *   playing → round-ended (all questions answered, scores shown)
 *   round-ended → playing (next round) | finished
 *
 * TODO: Implement as GameEngine Layer once services are migrated
 */
export {};
