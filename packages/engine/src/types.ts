/**
 * Card suits in Belote
 */
export enum Suit {
  HEARTS = 'HEARTS',
  DIAMONDS = 'DIAMONDS',
  CLUBS = 'CLUBS',
  SPADES = 'SPADES',
}

/**
 * Game modes (bidding hierarchy)
 */
export enum GameMode {
  CLUBS = 'CLUBS',
  DIAMONDS = 'DIAMONDS',
  HEARTS = 'HEARTS',
  SPADES = 'SPADES',
  NO_TRUMPS = 'NO_TRUMPS',
  ALL_TRUMPS = 'ALL_TRUMPS',
}

/**
 * Bid multipliers
 */
export enum BidMultiplier {
  NORMAL = 'NORMAL', // 1x
  COUNTER = 'COUNTER', // 2x (contre)
  RECONTRE = 'RECONTRE', // 4x (recontre)
}

/**
 * Card ranks in Belote
 */
export enum Rank {
  SEVEN = '7',
  EIGHT = '8',
  NINE = '9',
  TEN = '10',
  JACK = 'J',
  QUEEN = 'Q',
  KING = 'K',
  ACE = 'A',
}

/**
 * Represents a playing card
 */
export type Card = {
  suit: Suit;
  rank: Rank;
};

/**
 * Player position enum
 * Traditional Belote seating arrangement:
 *
 *        NORTH (2)
 *           |
 *   WEST (1) - EAST (3)
 *           |
 *        SOUTH (0)
 *
 * Play direction is counter-clockwise: SOUTH → EAST → NORTH → WEST → SOUTH
 */
export enum Player {
  SOUTH = 0,
  WEST = 1,
  NORTH = 2,
  EAST = 3,
}

/**
 * Team identifier enum
 * - NORTH_SOUTH: Players SOUTH (0) and NORTH (2)
 * - EAST_WEST: Players WEST (1) and EAST (3)
 */
export enum Team {
  NORTH_SOUTH = 0,
  EAST_WEST = 1,
}

/**
 * Bid action types
 */
export enum BidActionType {
  PASS = 'PASS',
  BID = 'BID',
  COUNTER = 'COUNTER',
  RECONTRE = 'RECONTRE',
}

/**
 * Bid action during bidding phase
 */
export type BidAction =
  | { type: BidActionType.PASS }
  | { type: BidActionType.BID; mode: GameMode }
  | { type: BidActionType.COUNTER }
  | { type: BidActionType.RECONTRE };

/**
 * Game phases
 */
export enum GamePhase {
  BIDDING = 'BIDDING',
  PLAYING = 'PLAYING',
  FINISHED = 'FINISHED',
}

/**
 * Declaration types
 */
export enum DeclarationType {
  TIERCE = 'TIERCE', // 3 cards sequence (20 points)
  QUARTE = 'QUARTE', // 4 cards sequence (50 points)
  QUINTE = 'QUINTE', // 5+ cards sequence (100 points)
  CARRE = 'CARRE', // 4 of a kind (varies by rank)
  BELOTE = 'BELOTE', // King and Queen of trump (20 points)
}

/**
 * A declaration made by a player
 */
export type Declaration = {
  type: DeclarationType;
  cards: Card[];
  points: number;
};

/**
 * A trick in the game
 */
export type Trick = {
  cards: Array<{ player: Player; card: Card }>;
  winner: Player;
  points: number;
};

/**
 * Bidding state during the bidding phase
 */
export type BiddingState = {
  bids: Array<{ player: Player; bid: BidAction }>;
  currentPlayer: Player;
  dealer: Player;
  consecutivePassCount: number;
  gameMode: GameMode | null;
  bidMultiplier: BidMultiplier;
  taker: Player | null; // Player who made the current contract
  isComplete: boolean;
};

/**
 * Game state
 */
export type GameState = {
  phase: GamePhase;
  dealer: Player;
  currentPlayer: Player;

  // Hands
  hands: Record<Player, Card[]>;
  remainingDeck: Card[]; // Remaining cards to be dealt after bidding (3 per player)

  // Bidding
  bids: Array<{ player: Player; bid: BidAction }>;
  gameMode: GameMode | null;
  bidMultiplier: BidMultiplier;
  taker: Player | null; // Player who made the contract

  // Declarations
  declarations: Record<Player, Declaration[]>;
  beloteCount: Record<Team, number>; // Count of Belote announcements per team (0-4 in ALL_TRUMPS)

  // Playing
  currentTrick: Array<{ player: Player; card: Card }>;
  completedTricks: Trick[];

  // Scoring
  teamScores: Record<Team, number>;
  roundScores: Record<Team, number>;
  hangingPoints: number; // Points from hanging (tie) games, awarded to next winner
  lastRoundWasCapot: boolean; // True if the last completed round was a capot
  lastRoundWasHanging: boolean; // True if the last completed round was hanging

  // Hooks (optional)
  hooks?: GameHooks;
};

/**
 * Card value in points (non-trump)
 */
export const CARD_VALUES_NON_TRUMP: Record<Rank, number> = {
  [Rank.SEVEN]: 0,
  [Rank.EIGHT]: 0,
  [Rank.NINE]: 0,
  [Rank.TEN]: 10,
  [Rank.JACK]: 2,
  [Rank.QUEEN]: 3,
  [Rank.KING]: 4,
  [Rank.ACE]: 11,
};

/**
 * Card value in points (trump)
 */
export const CARD_VALUES_TRUMP: Record<Rank, number> = {
  [Rank.SEVEN]: 0,
  [Rank.EIGHT]: 0,
  [Rank.NINE]: 14,
  [Rank.TEN]: 10,
  [Rank.JACK]: 20,
  [Rank.QUEEN]: 3,
  [Rank.KING]: 4,
  [Rank.ACE]: 11,
};

/**
 * Card order for non-trump suits (by value/strength)
 */
export const RANK_ORDER_NON_TRUMP: Rank[] = [
  Rank.SEVEN,
  Rank.EIGHT,
  Rank.NINE,
  Rank.JACK,
  Rank.QUEEN,
  Rank.KING,
  Rank.TEN,
  Rank.ACE,
];

/**
 * Card order for sequences (always the same, regardless of trump)
 * Used for finding Tierce, Quarte, Quinte
 */
export const RANK_ORDER_SEQUENCE: Rank[] = [
  Rank.SEVEN,
  Rank.EIGHT,
  Rank.NINE,
  Rank.TEN,
  Rank.JACK,
  Rank.QUEEN,
  Rank.KING,
  Rank.ACE,
];

/**
 * Card order for trump suit
 */
export const RANK_ORDER_TRUMP: Rank[] = [
  Rank.SEVEN,
  Rank.EIGHT,
  Rank.QUEEN,
  Rank.KING,
  Rank.TEN,
  Rank.ACE,
  Rank.NINE,
  Rank.JACK,
];

/**
 * Game mode hierarchy (for bidding)
 */
export const GAME_MODE_HIERARCHY: GameMode[] = [
  GameMode.CLUBS,
  GameMode.DIAMONDS,
  GameMode.HEARTS,
  GameMode.SPADES,
  GameMode.NO_TRUMPS,
  GameMode.ALL_TRUMPS,
];

/**
 * Multiplier values
 */
export const MULTIPLIER_VALUES: Record<BidMultiplier, number> = {
  [BidMultiplier.NORMAL]: 1,
  [BidMultiplier.COUNTER]: 2,
  [BidMultiplier.RECONTRE]: 4,
};

/**
 * Hook parameters for bid made event
 */
export interface BidMadeParams {
  player: Player;
  bid: BidAction;
  biddingComplete: boolean;
  contract?: {
    gameMode: GameMode;
    taker: Player;
    multiplier: BidMultiplier;
  };
}

/**
 * Hook parameters for card played event
 */
export interface CardPlayedParams {
  player: Player;
  card: Card;
  hand: Card[];
  declarations?: Declaration[];
  trickComplete: boolean;
  trick?: {
    number: number;
    winner: Player;
    points: number;
    cards: Array<{ player: Player; card: Card }>;
  };
  roundComplete: boolean;
  roundResult?: {
    trickPoints: Record<Team, number>;
    declarationPoints: Record<Team, number>;
    beloteCount: Record<Team, number>;
    roundScores: Record<Team, number>;
    gameScores: Record<Team, number>;
    declarationCompetition: {
      sequenceWinner: Team | null;
      carreWinner: Team | null;
      nsDeclarations: Declaration[];
      ewDeclarations: Declaration[];
    };
  };
}

/**
 * Game hooks for observing game events
 * All hooks are optional and called after the action completes successfully
 */
export interface GameHooks {
  /**
   * Called when a bid is made
   * If biddingComplete is true, contract will contain the final contract details
   */
  onBidMade?(params: BidMadeParams): void;

  /**
   * Called when a card is played
   * If trickComplete is true, trick will contain the completed trick details
   * If roundComplete is true, roundResult will contain the round scoring details
   */
  onCardPlayed?(params: CardPlayedParams): void;
}
