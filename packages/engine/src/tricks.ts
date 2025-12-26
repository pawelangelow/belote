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

export function completeTrick(
  state: GameState,
  newTrick: Array<{ player: Player; card: any }>
): GameState {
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
}

function calculateFinalScore(state: GameState, isCapot: boolean): { roundResult: RoundScoreResult; declarationPoints: Record<Team, number> } {
  if (state.taker === null) {
    return {
      roundResult: { scores: { 0: 0, 1: 0 }, isHanging: false, hangingPoints: 0 },
      declarationPoints: { 0: 0, 1: 0 }
    };
  }

  let trickPoints = calculateTrickPoints(state.completedTricks);

  // Add last trick bonus
  if (state.completedTricks.length > 0) {
    const lastTrick = state.completedTricks[state.completedTricks.length - 1];
    trickPoints = addLastTrickBonus(trickPoints, lastTrick);
  }

  const declarationPoints = calculateDeclarationPoints(state.declarations);

  // For CAPOT scoring, we need to track declarations + Belote separately
  const declarationAndBelotePoints = { ...declarationPoints };
  if (state.beloteTeam !== null) {
    declarationAndBelotePoints[state.beloteTeam] += 20; // BELOTE_BONUS
  }

  const takerTeam = getPlayerTeam(state.taker);

  // Calculate exact round scores (no rounding)
  const roundResult = calculateRoundScore(trickPoints, declarationPoints, state.beloteTeam, takerTeam, state.gameMode, state.bidMultiplier, isCapot);

  return { roundResult, declarationPoints: declarationAndBelotePoints };
}

export function completeRound(state: GameState): GameState {
  const newState: GameState = {
    ...state,
    phase: GamePhase.FINISHED,
  };

  // Check for capot (one team won all 8 tricks)
  // Must check this BEFORE calculating scores, as CAPOT takes precedence over INSIDE
  const team0Tricks = state.completedTricks.filter(t => getPlayerTeam(t.winner) === 0).length;
  const team1Tricks = state.completedTricks.filter(t => getPlayerTeam(t.winner) === 1).length;
  const isCapot = team0Tricks === 8 || team1Tricks === 8;

  // Calculate exact round scores (no rounding)
  const { roundResult, declarationPoints } = calculateFinalScore(newState, isCapot);
  newState.roundScores = roundResult.scores;

  // Determine taker team for CAPOT scoring
  const takerTeam = state.taker !== null ? getPlayerTeam(state.taker) : null;

  // Calculate rounded scores to add to game total
  const gameScoreAddition = calculateGameScoreAddition(
    roundResult.scores,
    state.gameMode,
    state.bidMultiplier,
    roundResult.isHanging,
    isCapot,
    declarationPoints,
    takerTeam
  );

  // Add hanging points from previous games to the winner
  const hangingBonus: Record<Team, number> = { 0: 0, 1: 0 };
  if (!roundResult.isHanging && state.hangingPoints > 0) {
    // Award hanging points to the team that won this round
    const winningTeam = gameScoreAddition[0] > gameScoreAddition[1] ? 0 : 1;
    hangingBonus[winningTeam as Team] = state.hangingPoints;
  }

  newState.teamScores = {
    0: state.teamScores[0] + gameScoreAddition[0] + hangingBonus[0],
    1: state.teamScores[1] + gameScoreAddition[1] + hangingBonus[1],
  };

  // Update hanging points
  if (roundResult.isHanging) {
    // Convert hanging points from round points to game points
    // The hanging points should be half of the total game points added
    const totalGamePointsAdded = gameScoreAddition[0] + gameScoreAddition[1];
    const hangingGamePoints = totalGamePointsAdded / 2;
    newState.hangingPoints = state.hangingPoints + hangingGamePoints;
  } else {
    newState.hangingPoints = 0; // Clear hanging points after awarding them
  }

  return newState;
}

