import {
  createGame,
  makeBid,
  playCard,
  getPlayerView,
  isGameOver,
  getGameWinner,
  Player,
  GamePhase,
  GameState,
  getNextPlayer,
} from '@belote/engine';
import { Bot, GameResult, MatchResult } from './types';

/**
 * Maps player positions to bots
 */
type BotMap = Record<Player, Bot>;

/**
 * Run a single game with 4 bots
 * @param bots - Array of 4 bots (SOUTH, WEST, NORTH, EAST)
 * @param dealer - Starting dealer
 * @param targetScore - Score needed to win (default: 501)
 * @returns Game result
 */
export function runGame(
  bots: [Bot, Bot, Bot, Bot],
  dealer: Player = Player.SOUTH,
  targetScore: number = 501
): GameResult {
  if (bots.length !== 4) {
    throw new Error('Exactly 4 bots are required');
  }

  // Map bots to player positions
  const botMap: BotMap = {
    [Player.SOUTH]: bots[0],
    [Player.WEST]: bots[1],
    [Player.NORTH]: bots[2],
    [Player.EAST]: bots[3],
  };

  let state = createGame(dealer);
  let rounds = 0;

  // Play until game is over
  while (!isGameOver(state)) {
    state = playRound(state, botMap);
    rounds++;

    // If no contract was made (all passed), rotate dealer and try again
    if (state.phase === GamePhase.FINISHED && state.gameMode === null) {
      dealer = getNextPlayer(dealer);
      state = createGame(dealer);
      continue;
    }

    // Safety check to prevent infinite loops
    if (rounds > 100) {
      throw new Error('Game exceeded maximum rounds');
    }
  }

  const winner = getGameWinner(state);
  if (winner === null) {
    throw new Error('Game ended without a winner');
  }

  return {
    winner,
    scores: state.teamScores,
    rounds,
  };
}

/**
 * Play a single round (bidding + playing)
 */
function playRound(state: GameState, botMap: BotMap): GameState {
  // Bidding phase
  while (state.phase === GamePhase.BIDDING) {
    const currentBot = botMap[state.currentPlayer];
    const view = getPlayerView(state, state.currentPlayer);
    const bid = currentBot.makeBid(view);
    state = makeBid(state, state.currentPlayer, bid);
  }

  // If no contract, return (round ends)
  if (state.phase === GamePhase.FINISHED) {
    return state;
  }

  // Playing phase
  while (state.phase === GamePhase.PLAYING) {
    const currentBot = botMap[state.currentPlayer];
    const view = getPlayerView(state, state.currentPlayer);

    // Get declarations if this is the first card of the round
    const declarations = state.currentTrick.length === 0 && currentBot.makeDeclarations
      ? currentBot.makeDeclarations(view)
      : [];

    const card = currentBot.playCard(view);

    // Check if bot wants to announce Belote
    const announceBelote = currentBot.announceBelote?.(view) ?? false;

    state = playCard(state, state.currentPlayer, card, declarations, announceBelote);
  }

  return state;
}

/**
 * Run a match (multiple games) with 4 bots
 * @param bots - Array of 4 bots
 * @param gamesPerMatch - Number of games to play (default: 1)
 * @param targetScore - Score needed to win each game (default: 501)
 * @returns Match result
 */
export function runMatch(
  bots: [Bot, Bot, Bot, Bot],
  gamesPerMatch: number = 1,
  targetScore: number = 501
): MatchResult {
  const games: GameResult[] = [];
  const gamesWon: Record<number, number> = { 0: 0, 1: 0 };
  const totalPoints: Record<number, number> = { 0: 0, 1: 0 };

  let dealer = Player.SOUTH;

  for (let i = 0; i < gamesPerMatch; i++) {
    const gameResult = runGame(bots, dealer, targetScore);
    games.push(gameResult);

    // Update stats
    gamesWon[gameResult.winner]++;
    totalPoints[0] += gameResult.scores[0];
    totalPoints[1] += gameResult.scores[1];

    // Rotate dealer for next game
    dealer = getNextPlayer(dealer);
  }

  // Determine match winner (team with most games won)
  const winner = gamesWon[0] > gamesWon[1] ? 0 : 1;

  return {
    winner,
    gamesWon,
    totalPoints,
    games,
  };
}

