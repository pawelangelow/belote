import {
  BidAction,
  BidActionType,
  Player,
  Team,
  GameMode,
  BidMultiplier,
  BiddingState,
  GAME_MODE_HIERARCHY,
} from './types';

import { getPlayerAfterDealer, getNextPlayer, getPlayerTeam, areTeammates } from './player-utils';

export const createBiddingState = (dealer: Player): BiddingState => ({
  bids: [],
  currentPlayer: getPlayerAfterDealer(dealer),
  dealer,
  consecutivePassCount: 0,
  gameMode: null,
  bidMultiplier: BidMultiplier.NORMAL,
  taker: null,
  isComplete: false,
});

const getGameModeLevel = (mode: GameMode): number => GAME_MODE_HIERARCHY.indexOf(mode);

export const isValidBid = (
  bid: BidAction,
  player: Player,
  state: BiddingState
): { valid: boolean; reason?: string } => {
  if (state.isComplete) {
    return { valid: false, reason: 'Bidding is already complete' };
  }

  if (bid.type === BidActionType.PASS) {
    return { valid: true };
  }

  if (bid.type === BidActionType.BID) {
    // Must bid higher than current mode
    if (state.gameMode !== null) {
      const currentLevel = getGameModeLevel(state.gameMode);
      const newLevel = getGameModeLevel(bid.mode);
      if (newLevel <= currentLevel) {
        return { valid: false, reason: 'Must bid higher than current mode' };
      }
    }
    return { valid: true };
  }

  if (bid.type === BidActionType.COUNTER) {
    // Can only counter if there's a current bid
    if (state.gameMode === null) {
      return { valid: false, reason: 'Nothing to counter' };
    }
    // Can only counter if multiplier is NORMAL
    if (state.bidMultiplier !== BidMultiplier.NORMAL) {
      return { valid: false, reason: 'Already countered' };
    }
    // Can only counter opposite team
    if (state.taker !== null && areTeammates(player, state.taker)) {
      return { valid: false, reason: 'Cannot counter your own team' };
    }
    return { valid: true };
  }

  if (bid.type === BidActionType.RECONTRE) {
    // Can only recontre if there's a counter
    if (state.bidMultiplier !== BidMultiplier.COUNTER) {
      return { valid: false, reason: 'Can only recontre after a counter' };
    }
    // Can only recontre opposite team (the team that countered)
    if (state.taker !== null && !areTeammates(player, state.taker)) {
      return { valid: false, reason: 'Cannot recontre - you are not the contracting team' };
    }
    return { valid: true };
  }

  return { valid: false, reason: 'Unknown bid type' };
};

export const processBid = (state: BiddingState, player: Player, bid: BidAction): BiddingState => {
  if (player !== state.currentPlayer) {
    throw new Error(`Not player ${player}'s turn to bid`);
  }

  const validation = isValidBid(bid, player, state);
  if (!validation.valid) {
    throw new Error(`Invalid bid: ${validation.reason}`);
  }

  const newBids = [...state.bids, { player, bid }];
  let newConsecutivePassCount = state.consecutivePassCount;
  let newGameMode = state.gameMode;
  let newBidMultiplier = state.bidMultiplier;
  let newTaker = state.taker;
  let isComplete = false;

  if (bid.type === BidActionType.PASS) {
    newConsecutivePassCount++;
  } else if (bid.type === BidActionType.BID) {
    // New bid resets consecutive pass count and multiplier
    newGameMode = bid.mode;
    newTaker = player;
    newConsecutivePassCount = 0;
    newBidMultiplier = BidMultiplier.NORMAL;
  } else if (bid.type === BidActionType.COUNTER) {
    // Counter increases multiplier
    newBidMultiplier = BidMultiplier.COUNTER;
    newConsecutivePassCount = 0;
  } else if (bid.type === BidActionType.RECONTRE) {
    // Recontre increases multiplier
    newBidMultiplier = BidMultiplier.RECONTRE;
    newConsecutivePassCount = 0;
  }

  // Bidding ends when:
  // 1. All 4 players pass initially (no contract)
  // 2. 3 consecutive passes after a bid/counter/recontre
  if (newConsecutivePassCount === 4) {
    // All 4 passed initially - no game
    isComplete = true;
  } else if (newConsecutivePassCount === 3 && newGameMode !== null) {
    // 3 passes after a bid - contract is set
    isComplete = true;
  }

  return {
    bids: newBids,
    currentPlayer: isComplete ? state.currentPlayer : getNextPlayer(player),
    dealer: state.dealer,
    consecutivePassCount: newConsecutivePassCount,
    gameMode: newGameMode,
    bidMultiplier: newBidMultiplier,
    taker: newTaker,
    isComplete,
  };
};

export const hasContract = (state: BiddingState): boolean =>
  state.isComplete && state.gameMode !== null && state.taker !== null;

export const getBiddingResult = (
  state: BiddingState
): {
  hasContract: boolean;
  gameMode: GameMode | null;
  bidMultiplier: BidMultiplier;
  taker: Player | null;
  takerTeam: Team | null;
} => {
  if (!state.isComplete) {
    throw new Error('Bidding is not complete');
  }

  const contractExists = hasContract(state);

  return {
    hasContract: contractExists,
    gameMode: state.gameMode,
    bidMultiplier: state.bidMultiplier,
    taker: state.taker,
    takerTeam: state.taker !== null ? getPlayerTeam(state.taker) : null,
  };
};

/**
 * Get available game modes that can be bid given the current state
 */
export const getAvailableGameModes = (state: BiddingState): GameMode[] => {
  if (state.gameMode === null) {
    // No current bid - all modes available
    return [...GAME_MODE_HIERARCHY];
  }

  // Can only bid higher than current mode
  const currentIndex = GAME_MODE_HIERARCHY.indexOf(state.gameMode);
  return GAME_MODE_HIERARCHY.slice(currentIndex + 1);
};

/**
 * Get valid bid action types for a player given the current state
 */
export const getValidBidActionTypes = (player: Player, state: BiddingState): BidActionType[] => {
  if (state.isComplete) {
    return [];
  }

  const actions: BidActionType[] = [BidActionType.PASS];

  // Can bid if there are available modes
  const availableModes = getAvailableGameModes(state);
  if (availableModes.length > 0) {
    actions.push(BidActionType.BID);
  }

  // Can counter if opposite team has bid and no counter yet
  if (
    state.gameMode !== null &&
    state.taker !== null &&
    !areTeammates(player, state.taker) &&
    state.bidMultiplier === BidMultiplier.NORMAL
  ) {
    actions.push(BidActionType.COUNTER);
  }

  // Can recontre if same team and counter exists
  if (
    state.gameMode !== null &&
    state.taker !== null &&
    areTeammates(player, state.taker) &&
    state.bidMultiplier === BidMultiplier.COUNTER
  ) {
    actions.push(BidActionType.RECONTRE);
  }

  return actions;
};
