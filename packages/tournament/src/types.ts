import { Card, BidAction, Declaration, PlayerView } from '@belote/engine';

/**
 * Bot interface for implementing AI players
 */
export interface Bot {
  /** Bot name for identification */
  name: string;

  /**
   * Make a bidding decision
   * @param view - Current game state from the bot's perspective
   * @returns The bid action to take
   */
  makeBid(view: PlayerView): BidAction;

  /**
   * Choose a card to play
   * @param view - Current game state from the bot's perspective
   * @returns The card to play
   */
  playCard(view: PlayerView): Card;

  /**
   * Optional: Make declarations at the start of the playing phase
   * @param view - Current game state from the bot's perspective
   * @returns Array of declarations to make (empty if none)
   */
  makeDeclarations?(view: PlayerView): Declaration[];

  /**
   * Optional: Decide whether to announce Belote/Rebelote
   * @param view - Current game state from the bot's perspective
   * @returns true to announce, false otherwise
   */
  announceBelote?(view: PlayerView): boolean;
}

/**
 * Result of a single game
 */
export interface GameResult {
  /** Winner team (0 or 1) */
  winner: number;
  /** Final scores for each team */
  scores: Record<number, number>;
  /** Number of rounds played */
  rounds: number;
}

/**
 * Result of a match (multiple games)
 */
export interface MatchResult {
  /** Team that won the match */
  winner: number;
  /** Number of games won by each team */
  gamesWon: Record<number, number>;
  /** Total points scored by each team across all games */
  totalPoints: Record<number, number>;
  /** Individual game results */
  games: GameResult[];
}

/**
 * Statistics for a bot in a tournament
 */
export interface BotStats {
  /** Bot name */
  name: string;
  /** Number of games played */
  gamesPlayed: number;
  /** Number of games won */
  gamesWon: number;
  /** Win rate (0-1) */
  winRate: number;
  /** Total points scored */
  totalPoints: number;
  /** Average points per game */
  avgPoints: number;
}

/**
 * Tournament configuration
 */
export interface TournamentConfig {
  /** Number of games to play in each match */
  gamesPerMatch: number;
  /** Target score to win a game */
  targetScore: number;
  /** Whether to rotate dealer between games */
  rotateDealer: boolean;
}

