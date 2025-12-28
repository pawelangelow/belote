import {
  createGame,
  makeBid,
  playCard,
  getPlayerView,
  checkMatchWinner,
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
 * Run a match with 4 bots (plays rounds until a team reaches target score)
 *
 * A match consists of multiple rounds. The match ends when:
 * - A team reaches the target score (default: 151 points)
 * - AND the last round was NOT a capot or hanging game
 *
 * @param bots - Array of 4 bots (SOUTH, WEST, NORTH, EAST)
 * @param dealer - Starting dealer
 * @param targetScore - Score needed to win the match (default: 151)
 * @returns Match result
 */
export function runGame(
  bots: [Bot, Bot, Bot, Bot],
  dealer: Player = Player.SOUTH,
  targetScore: number = 151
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

  // Play rounds until match is won
  while (true) {
    // Play one round (bidding + playing)
    state = playRound(state, botMap);

    // If no contract was made (all passed), rotate dealer and start new round
    if (state.phase === GamePhase.FINISHED && state.gameMode === null) {
      dealer = getNextPlayer(dealer);
      state = createGame(dealer);
      continue;
    }

    rounds++;

    // Check if match can end (team reached target AND last round wasn't capot/hanging)
    const matchWinner = checkMatchWinner({
      teamScores: state.teamScores,
      lastRoundWasCapot: state.lastRoundWasCapot,
      lastRoundWasHanging: state.lastRoundWasHanging,
      targetScore,
    });

    if (matchWinner !== null) {
      return {
        winner: matchWinner,
        scores: state.teamScores,
        rounds,
      };
    }

    // Prepare for next round - rotate dealer
    dealer = getNextPlayer(dealer);
    const currentScores = state.teamScores;
    const currentHangingPoints = state.hangingPoints;
    state = createGame(dealer);
    state.teamScores = currentScores;
    state.hangingPoints = currentHangingPoints;

    // Safety check to prevent infinite loops
    if (rounds > 100) {
      throw new Error('Match exceeded maximum rounds (100)');
    }
  }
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
    const declarations =
      state.currentTrick.length === 0 && currentBot.makeDeclarations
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
 * Run a tournament (multiple matches) with 4 bots
 *
 * Each match is played to the target score (default: 151 points).
 * The tournament consists of multiple matches.
 *
 * @param bots - Array of 4 bots
 * @param matchCount - Number of matches to play (default: 1)
 * @param targetScore - Score needed to win each match (default: 151)
 * @returns Tournament result
 */
export function runMatch(
  bots: [Bot, Bot, Bot, Bot],
  matchCount: number = 1,
  targetScore: number = 151
): MatchResult {
  const games: GameResult[] = [];
  const gamesWon: Record<number, number> = { 0: 0, 1: 0 };
  const totalPoints: Record<number, number> = { 0: 0, 1: 0 };

  let dealer = Player.SOUTH;

  for (let i = 0; i < matchCount; i++) {
    const gameResult = runGame(bots, dealer, targetScore);
    games.push(gameResult);

    // Update stats
    gamesWon[gameResult.winner]++;
    totalPoints[0] += gameResult.scores[0];
    totalPoints[1] += gameResult.scores[1];

    // Rotate dealer for next match
    dealer = getNextPlayer(dealer);
  }

  // Determine tournament winner (team with most matches won)
  const winner = gamesWon[0] > gamesWon[1] ? 0 : 1;

  return {
    winner,
    gamesWon,
    totalPoints,
    games,
  };
}
