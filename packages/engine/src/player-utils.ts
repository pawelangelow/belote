import { Player, Team } from './types';

/**
 * Player and team utility functions
 * These functions make player/team logic more readable and self-documenting
 */

/**
 * Gets the team of a player
 * Team NORTH_SOUTH: Players SOUTH and NORTH
 * Team EAST_WEST: Players WEST and EAST
 */
export const getPlayerTeam = (player: Player): Team => {
  return (player % 2) as Team;
};

/**
 * Gets the next player in counter-clockwise order (standard Belote play direction)
 * Counter-clockwise: SOUTH → EAST → NORTH → WEST → SOUTH
 */
export const getNextPlayer = (player: Player): Player => {
  return ((player + 3) % 4) as Player; // +3 is equivalent to -1 in mod 4
};

/**
 * Gets the player after the dealer (first to bid/play)
 */
export const getPlayerAfterDealer = (dealer: Player): Player => {
  return getNextPlayer(dealer);
};

/**
 * Checks if two players are on the same team
 */
export const areTeammates = (player1: Player, player2: Player): boolean => {
  return getPlayerTeam(player1) === getPlayerTeam(player2);
};

/**
 * Gets the partner of a player (teammate across the table)
 */
export const getPartner = (player: Player): Player => {
  return ((player + 2) % 4) as Player;
};

/**
 * Gets all players on a team
 */
export const getTeamPlayers = (team: Team): [Player, Player] => {
  return team === Team.NORTH_SOUTH ? [Player.SOUTH, Player.NORTH] : [Player.WEST, Player.EAST];
};

