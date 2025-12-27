import {
  GameState,
  GamePhase,
  Player,
  Team,
  Card,
  BidAction,
  Declaration,
  BidMultiplier,
  GameHooks,
} from './types';
import { createDeck, shuffleDeck } from './deck';
import { createBiddingState, processBid, getBiddingResult } from './bidding';
import { isValidPlay, validateBeloteAnnouncement } from './playing';
import {
  validateDeclarations,
  canMakeDeclarations,
  validateDeclarationCards,
} from './declarations';
import { completeTrick, completeRound } from './tricks';
import { getPlayerAfterDealer, getNextPlayer, getPlayerTeam } from './player-utils';
import {
  determineSequenceWinner,
  determineCarreWinner,
  calculateTrickPoints,
  calculateDeclarationPoints,
  addLastTrickBonus,
} from './scoring';

/**
 * Creates a new game state
 */
export function createGame(
  dealer: Player = Player.SOUTH,
  options?: { hooks?: GameHooks }
): GameState {
  const deck = shuffleDeck(createDeck());

  // Deal 5 cards to each player for bidding (3+2 deal)
  const hands: Record<Player, Card[]> = {
    [Player.SOUTH]: deck.slice(0, 5),
    [Player.WEST]: deck.slice(5, 10),
    [Player.NORTH]: deck.slice(10, 15),
    [Player.EAST]: deck.slice(15, 20),
  };

  // Remaining 12 cards (3 per player) to be dealt after bidding
  const remainingDeck = deck.slice(20, 32);

  return {
    phase: GamePhase.BIDDING,
    dealer,
    currentPlayer: getPlayerAfterDealer(dealer),
    hands,
    remainingDeck,
    bids: [],
    gameMode: null,
    bidMultiplier: BidMultiplier.NORMAL,
    taker: null,
    declarations: {
      [Player.SOUTH]: [],
      [Player.WEST]: [],
      [Player.NORTH]: [],
      [Player.EAST]: [],
    },
    beloteCount: {
      [Team.NORTH_SOUTH]: 0,
      [Team.EAST_WEST]: 0,
    },
    currentTrick: [],
    completedTricks: [],
    teamScores: {
      [Team.NORTH_SOUTH]: 0,
      [Team.EAST_WEST]: 0,
    },
    roundScores: {
      [Team.NORTH_SOUTH]: 0,
      [Team.EAST_WEST]: 0,
    },
    hangingPoints: 0,
    hooks: options?.hooks,
  };
}

/**
 * Processes a bid action
 */
export function makeBid(state: GameState, player: Player, bid: BidAction): GameState {
  if (state.phase !== GamePhase.BIDDING) {
    throw new Error('Not in bidding phase');
  }

  if (player !== state.currentPlayer) {
    throw new Error(`Not player ${player}'s turn`);
  }

  const biddingState = createBiddingState(state.dealer);
  biddingState.bids = state.bids;
  biddingState.currentPlayer = state.currentPlayer;
  biddingState.gameMode = state.gameMode;
  biddingState.bidMultiplier = state.bidMultiplier;
  biddingState.taker = state.taker;
  // Calculate consecutive pass count from existing bids
  let consecutivePassCount = 0;
  for (let i = state.bids.length - 1; i >= 0; i--) {
    if (state.bids[i].bid.type === 'PASS') {
      consecutivePassCount++;
    } else {
      break;
    }
  }
  biddingState.consecutivePassCount = consecutivePassCount;

  const newBiddingState = processBid(biddingState, player, bid);
  const newState: GameState = {
    ...state,
    bids: newBiddingState.bids,
    currentPlayer: newBiddingState.currentPlayer,
    // Update game mode, multiplier, and taker as bidding progresses
    gameMode: newBiddingState.gameMode,
    bidMultiplier: newBiddingState.bidMultiplier,
    taker: newBiddingState.taker,
  };

  if (newBiddingState.isComplete) {
    const result = getBiddingResult(newBiddingState);

    if (result.hasContract) {
      // Deal remaining 3 cards to each player
      newState.hands = {
        0: [...state.hands[0], ...state.remainingDeck.slice(0, 3)],
        1: [...state.hands[1], ...state.remainingDeck.slice(3, 6)],
        2: [...state.hands[2], ...state.remainingDeck.slice(6, 9)],
        3: [...state.hands[3], ...state.remainingDeck.slice(9, 12)],
      };
      newState.remainingDeck = []; // Clear remaining deck

      // Start playing phase immediately after bidding
      newState.phase = GamePhase.PLAYING;
      newState.currentPlayer = getPlayerAfterDealer(state.dealer);
    } else {
      // No contract - deal passes, start new round
      newState.phase = GamePhase.FINISHED;
    }
  }

  // Call hook after bid is processed
  state.hooks?.onBidMade?.({
    player,
    bid,
    biddingComplete: newBiddingState.isComplete,
    contract: newBiddingState.isComplete && newBiddingState.gameMode && newBiddingState.taker !== null
      ? {
          gameMode: newBiddingState.gameMode,
          taker: newBiddingState.taker,
          multiplier: newBiddingState.bidMultiplier,
        }
      : undefined,
  });

  return newState;
}

/**
 * Plays a card
 * @param declarations - Optional declarations to make when playing this card (only valid during first trick)
 * @param announceBelote - Whether to announce Belote when playing K or Q of trump
 */
export function playCard(
  state: GameState,
  player: Player,
  card: Card,
  declarations: Declaration[] = [],
  announceBelote: boolean = false
): GameState {
  if (state.phase !== GamePhase.PLAYING) {
    throw new Error('Not in playing phase');
  }

  if (player !== state.currentPlayer) {
    throw new Error(`Not player ${player}'s turn`);
  }

  if (state.gameMode === null) {
    throw new Error('Game mode must be set during playing phase');
  }

  const hand = state.hands[player];
  const validation = isValidPlay(card, hand, state.currentTrick, state.gameMode, player);

  if (!validation.valid) {
    throw new Error(`Invalid play: ${validation.reason}`);
  }

  // Validate declarations if player is declaring something
  if (declarations.length > 0) {
    // Check timing and game mode
    const canDeclare = canMakeDeclarations(state.completedTricks.length, state.gameMode);
    if (!canDeclare.valid) {
      throw new Error(canDeclare.reason);
    }

    // Validate that no card is used in multiple declarations
    const uniqueValidation = validateDeclarations(declarations);
    if (!uniqueValidation.valid) {
      throw new Error(`Invalid declarations: ${uniqueValidation.reason}`);
    }

    // Validate that all cards in declarations are in the player's hand
    const cardsValidation = validateDeclarationCards(declarations, hand);
    if (!cardsValidation.valid) {
      throw new Error(`Invalid declarations: ${cardsValidation.reason}`);
    }
  }

  // Remove card from hand
  const newHand = hand.filter((c) => !(c.suit === card.suit && c.rank === card.rank));
  const newTrick = [...state.currentTrick, { player, card }];

  // Handle Belote announcement
  let beloteCount = state.beloteCount;
  if (announceBelote) {
    // Validate the announcement using the extracted function
    if (state.gameMode !== null) {
      const validation = validateBeloteAnnouncement(card, hand, state.gameMode, state.currentTrick);
      if (!validation.valid) {
        throw new Error(validation.reason || 'Invalid Belote announcement');
      }
    }

    // Valid Belote announcement - increment count for this team
    const team = getPlayerTeam(player);
    beloteCount = {
      ...state.beloteCount,
      [team]: state.beloteCount[team] + 1,
    };
  }

  let newState: GameState = {
    ...state,
    hands: {
      ...state.hands,
      [player]: newHand,
    },
    currentTrick: newTrick,
    beloteCount,
    // Update declarations if provided
    declarations:
      declarations.length > 0
        ? {
            ...state.declarations,
            [player]: declarations,
          }
        : state.declarations,
  };

  // Prepare hook data
  const trickComplete = newTrick.length === 4;
  let trickData: { number: number; winner: Player; points: number; cards: Array<{ player: Player; card: Card }> } | undefined;
  let roundComplete = false;
  let roundResultData: any | undefined;

  // Check if trick is complete
  if (trickComplete) {
    newState = completeTrick(newState, newTrick);

    // Get the completed trick data
    const completedTrick = newState.completedTricks[newState.completedTricks.length - 1];
    trickData = {
      number: newState.completedTricks.length,
      winner: completedTrick.winner,
      points: completedTrick.points,
      cards: completedTrick.cards,
    };

    // Check if round is complete (all 8 tricks played)
    if (newState.completedTricks.length === 8) {
      roundComplete = true;
      newState = completeRound(newState);

      // Gather round result data for hook
      const nsDeclarations = [
        ...newState.declarations[Player.NORTH],
        ...newState.declarations[Player.SOUTH],
      ];
      const ewDeclarations = [
        ...newState.declarations[Player.EAST],
        ...newState.declarations[Player.WEST],
      ];

      // Calculate trick points with last trick bonus
      let trickPoints = calculateTrickPoints(newState.completedTricks);
      if (newState.completedTricks.length > 0) {
        const lastTrick = newState.completedTricks[newState.completedTricks.length - 1];
        trickPoints = addLastTrickBonus(trickPoints, lastTrick);
      }

      // Calculate declaration points
      const declarationPoints = calculateDeclarationPoints(newState.declarations);

      roundResultData = {
        trickPoints,
        declarationPoints,
        beloteCount: newState.beloteCount,
        roundScores: newState.roundScores,
        gameScores: newState.teamScores,
        declarationCompetition: {
          sequenceWinner: determineSequenceWinner(nsDeclarations, ewDeclarations),
          carreWinner: determineCarreWinner(nsDeclarations, ewDeclarations),
          nsDeclarations,
          ewDeclarations,
        },
      };
    }
  } else {
    newState.currentPlayer = getNextPlayer(player);
  }

  // Call hook after card is played
  state.hooks?.onCardPlayed?.({
    player,
    card,
    hand: state.hands[player], // Original hand before playing
    declarations: declarations.length > 0 ? declarations : undefined,
    trickComplete,
    trick: trickData,
    roundComplete,
    roundResult: roundResultData,
  });

  return newState;
}

/**
 * Gets the current game state for a specific player
 * (hides other players' hands)
 */
export function getPlayerView(state: GameState, player: Player): Partial<GameState> {
  return {
    phase: state.phase,
    dealer: state.dealer,
    currentPlayer: state.currentPlayer,
    hands: {
      [player]: state.hands[player],
    } as Record<Player, Card[]>,
    bids: state.bids,
    gameMode: state.gameMode,
    bidMultiplier: state.bidMultiplier,
    taker: state.taker,
    declarations: state.declarations,
    currentTrick: state.currentTrick,
    completedTricks: state.completedTricks,
    teamScores: state.teamScores,
    roundScores: state.roundScores,
  };
}

/**
 * Checks if the game is over
 */
export function isGameOver(state: GameState): boolean {
  return state.phase === GamePhase.FINISHED;
}

/**
 * Gets the winner of the game (if any)
 */
export function getGameWinner(state: GameState): Team | null {
  if (!isGameOver(state)) {
    return null;
  }

  if (state.teamScores[Team.NORTH_SOUTH] > state.teamScores[Team.EAST_WEST]) {
    return Team.NORTH_SOUTH;
  } else if (state.teamScores[Team.EAST_WEST] > state.teamScores[Team.NORTH_SOUTH]) {
    return Team.EAST_WEST;
  }

  return null; // Tie (shouldn't happen in normal play)
}
