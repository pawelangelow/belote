import { GameState, GamePhase, Player, Team, Trick } from './types';
import { getTrickWinner, getTrickPoints } from './deck';
import {
  calculateTrickPoints,
  calculateDeclarationPoints,
  calculateRoundScore,
  calculateGameScoreAddition,
  addLastTrickBonus,
  type RoundScoreResult,
} from './scoring';
import { getPlayerTeam } from './player-utils';

export const completeTrick = (
  state: GameState,
  newTrick: Array<{ player: Player; card: any }>
): GameState => {
  if (newTrick.length !== 4) {
    return state;
  }

  if (state.gameMode === null) {
    throw new Error('Game mode must be set when completing tricks');
  }

  const winner = getTrickWinner(newTrick, state.gameMode) as Player;
  const points = getTrickPoints(newTrick, state.gameMode);

  const trick: Trick = {
    cards: newTrick,
    winner,
    points,
  };

  const newState: GameState = {
    ...state,
    completedTricks: [...state.completedTricks, trick],
    currentTrick: [],
    currentPlayer: winner,
  };

  return newState;
};

const calculateRoundResult = (state: GameState, isCapot: boolean): RoundScoreResult => {
  // All players passed - no contract
  if (state.taker === null || state.gameMode === null) {
    return {
      scores: { [Team.NORTH_SOUTH]: 0, [Team.EAST_WEST]: 0 },
      isHanging: false,
      hangingPoints: 0,
    };
  }

  // Calculate trick points with last trick bonus
  let trickPoints = calculateTrickPoints(state.completedTricks);
  if (state.completedTricks.length > 0) {
    const lastTrick = state.completedTricks[state.completedTricks.length - 1];
    trickPoints = addLastTrickBonus(trickPoints, lastTrick);
  }

  // Calculate declaration points from state
  const declarationPoints = calculateDeclarationPoints(state.declarations);

  const takerTeam = getPlayerTeam(state.taker);

  // Calculate round scores
  return calculateRoundScore({
    trickPoints,
    declarationPoints,
    beloteCount: state.beloteCount,
    takerTeam,
    gameMode: state.gameMode,
    bidMultiplier: state.bidMultiplier,
    isCapot,
  });
};

export const completeRound = (state: GameState): GameState => {
  const newState: GameState = {
    ...state,
    phase: GamePhase.FINISHED,
  };

  // Check for capot (one team won all 8 tricks)
  // Must check this BEFORE calculating scores, as CAPOT takes precedence over INSIDE
  const northSouthTricks = state.completedTricks.filter(
    (t) => getPlayerTeam(t.winner) === Team.NORTH_SOUTH
  ).length;
  const eastWestTricks = state.completedTricks.filter(
    (t) => getPlayerTeam(t.winner) === Team.EAST_WEST
  ).length;
  const isCapot = northSouthTricks === 8 || eastWestTricks === 8;

  // Calculate round scores
  const roundResult = calculateRoundResult(newState, isCapot);
  newState.roundScores = roundResult.scores;

  // For CAPOT scoring, we need declaration + Belote points separately
  // (CAPOT uses these for bonus calculations, not trick points)
  const declarationPoints = calculateDeclarationPoints(state.declarations);
  const declarationWithBelote: Record<Team, number> = { ...declarationPoints };
  declarationWithBelote[Team.NORTH_SOUTH] += state.beloteCount[Team.NORTH_SOUTH] * 20; // BELOTE_BONUS
  declarationWithBelote[Team.EAST_WEST] += state.beloteCount[Team.EAST_WEST] * 20; // BELOTE_BONUS

  const takerTeam = state.taker !== null ? getPlayerTeam(state.taker) : null;

  // Calculate rounded scores to add to game total
  const gameScoreAddition = calculateGameScoreAddition(
    roundResult.scores,
    state.gameMode,
    state.bidMultiplier,
    roundResult.isHanging,
    isCapot,
    declarationWithBelote,
    takerTeam
  );

  // Add hanging points from previous games to the winner
  const hangingBonus: Record<Team, number> = {
    [Team.NORTH_SOUTH]: 0,
    [Team.EAST_WEST]: 0,
  };
  if (!roundResult.isHanging && state.hangingPoints > 0) {
    // Award hanging points to the team that won this round
    const winningTeam =
      gameScoreAddition[Team.NORTH_SOUTH] > gameScoreAddition[Team.EAST_WEST]
        ? Team.NORTH_SOUTH
        : Team.EAST_WEST;
    hangingBonus[winningTeam] = state.hangingPoints;
  }

  newState.teamScores = {
    [Team.NORTH_SOUTH]:
      state.teamScores[Team.NORTH_SOUTH] +
      gameScoreAddition[Team.NORTH_SOUTH] +
      hangingBonus[Team.NORTH_SOUTH],
    [Team.EAST_WEST]:
      state.teamScores[Team.EAST_WEST] +
      gameScoreAddition[Team.EAST_WEST] +
      hangingBonus[Team.EAST_WEST],
  };

  // Update hanging points
  if (roundResult.isHanging) {
    // Convert hanging points from round points to game points
    // The hanging points should be half of the total game points added
    const totalGamePointsAdded =
      gameScoreAddition[Team.NORTH_SOUTH] + gameScoreAddition[Team.EAST_WEST];
    const hangingGamePoints = totalGamePointsAdded / 2;
    newState.hangingPoints = state.hangingPoints + hangingGamePoints;
  } else {
    newState.hangingPoints = 0; // Clear hanging points after awarding them
  }

  // Track last round type for match-ending logic
  newState.lastRoundWasCapot = isCapot;
  newState.lastRoundWasHanging = roundResult.isHanging;

  return newState;
};
