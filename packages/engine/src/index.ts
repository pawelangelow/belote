// Types
export * from './types';

// Deck utilities
export {
  createDeck,
  shuffleDeck,
  getCardValue,
  compareCards,
  getTrickWinner,
  getTrickPoints,
  cardsEqual,
  formatCard,
  sortHand,
  isTrumpCard,
  gameModeToSuit,
} from './deck';

// Player utilities
export {
  getPlayerTeam,
  getNextPlayer,
  getPlayerAfterDealer,
  areTeammates,
  getPartner,
  getTeamPlayers,
} from './player-utils';

// Bidding
export {
  createBiddingState,
  isValidBid,
  processBid,
  hasContract,
  getBiddingResult,
  getAvailableGameModes,
  getValidBidActionTypes,
} from './bidding';

// Playing
export { isValidPlay, getValidPlays, validateBeloteAnnouncement, canAnnounceBelote } from './playing';

// Declarations
export {
  findSequences,
  findCarres,
  findAllDeclarations,
  compareDeclarations,
  validateDeclarations,
  canMakeDeclarations,
  validateDeclarationCards,
} from './declarations';

// Scoring
export {
  LAST_TRICK_BONUS,
  BELOTE_BONUS,
  calculateTrickPoints,
  calculateDeclarationPoints,
  calculateRoundScore,
  calculateGameScoreAddition,
  addLastTrickBonus,
  checkGameWinner,
  checkMatchWinner,
  determineSequenceWinner,
  determineCarreWinner,
  type RoundScoreResult,
  type CalculateRoundScoreParams,
  type CheckMatchWinnerParams,
} from './scoring';

// Tricks
export { completeTrick, completeRound } from './tricks';

// Game engine
export {
  createGame,
  makeBid,
  playCard,
  getPlayerView,
  isGameOver,
  getGameWinner,
} from './game';

// Player view (for bots/AI)
export { type PlayerView, type SecuredDeclaration } from './player-view';
