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
  GameHooks,
} from '@belote/engine';
import { Bot, GameResult, MatchResult } from './types';
import { TournamentLogger } from './tournament-logger';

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
 * @param tournamentLogger - Optional tournament logger for match/round logging
 * @returns Match result
 */
export function runGame(
  bots: [Bot, Bot, Bot, Bot],
  dealer: Player = Player.SOUTH,
  targetScore: number = 151,
  tournamentLogger?: TournamentLogger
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

  let rounds = 0;
  let state: GameState;
  let roundLogger: GameHooks | undefined;
  let matchScores = { 0: 0, 1: 0 };
  let hangingPoints = 0;

  // Play rounds until match is won
  while (true) {
    rounds++;

    // Notify all bots that round is starting
    Object.values(botMap).forEach(bot => bot.onRoundStart(rounds, dealer));

    // Create round logger if tournament logger is provided
    if (tournamentLogger) {
      roundLogger = tournamentLogger.logRoundStart(rounds, dealer);
    }

    // Create game state with round logger
    state = createGame(dealer, roundLogger ? { hooks: roundLogger } : undefined);

    // Restore match state from previous rounds
    state.teamScores = { ...matchScores };
    state.hangingPoints = hangingPoints;

    // Play one round (bidding + playing)
    state = playRound(state, botMap);

    // If no contract was made (all passed), rotate dealer and try again
    if (state.phase === GamePhase.FINISHED && state.gameMode === null) {
      dealer = getNextPlayer(dealer);
      rounds--; // Don't count this as a round
      continue;
    }

    // Update match state
    matchScores = { ...state.teamScores };
    hangingPoints = state.hangingPoints;

    // Notify all bots that round has ended
    Object.values(botMap).forEach(bot => bot.onRoundEnd(state.roundScores, state.teamScores));

    // Log round end
    if (tournamentLogger && roundLogger) {
      tournamentLogger.logRoundEnd(
        state.roundScores,
        state.teamScores,
        state.lastRoundWasCapot,
        state.lastRoundWasHanging
      );
    }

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
  // Notify all bots that bidding is starting
  Object.values(botMap).forEach(bot => bot.onBidStart());

  // Bidding phase
  while (state.phase === GamePhase.BIDDING) {
    const currentBot = botMap[state.currentPlayer];
    const view = getPlayerView(state, state.currentPlayer);
    const bid = currentBot.makeBid(view);
    state = makeBid(state, state.currentPlayer, bid);
  }

  // Notify all bots that bidding has ended
  Object.values(botMap).forEach(bot => bot.onBidEnd(state.gameMode, state.taker));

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
      state.currentTrick.length === 0
        ? currentBot.makeDeclarations(view)
        : [];

    const card = currentBot.playCard(view);

    // Check if bot wants to announce Belote
    const announceBelote = currentBot.announceBelote(view);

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
 * @param logger - Optional tournament logger
 * @returns Tournament result
 */
export function runMatch(
  bots: [Bot, Bot, Bot, Bot],
  matchCount: number = 1,
  targetScore: number = 151,
  logger?: TournamentLogger
): MatchResult {
  const games: GameResult[] = [];
  const gamesWon: Record<number, number> = { 0: 0, 1: 0 };
  const totalPoints: Record<number, number> = { 0: 0, 1: 0 };

  let dealer = Player.SOUTH;

  // Log tournament start
  if (logger) {
    logger.logTournamentStart(matchCount, targetScore);
  }

  for (let i = 0; i < matchCount; i++) {
    const matchNumber = i + 1;

    // Notify all bots that game is starting
    bots.forEach(bot => bot.onGameStart(dealer));

    // Log match start
    if (logger) {
      logger.logMatchStart(matchNumber, dealer);
    }

    const gameResult = runGame(bots, dealer, targetScore, logger);
    games.push(gameResult);

    // Notify all bots that game has ended
    bots.forEach(bot => bot.onGameEnd(gameResult.winner, gameResult.scores));

    // Log match end
    if (logger) {
      logger.logMatchEnd(gameResult.winner, gameResult.scores, gameResult.rounds);
    }

    // Update stats
    gamesWon[gameResult.winner]++;
    totalPoints[0] += gameResult.scores[0];
    totalPoints[1] += gameResult.scores[1];

    // Rotate dealer for next match
    dealer = getNextPlayer(dealer);
  }

  // Determine tournament winner (team with most matches won)
  const winner = gamesWon[0] > gamesWon[1] ? 0 : 1;

  // Log tournament end
  if (logger) {
    logger.logTournamentEnd(winner, gamesWon, totalPoints);
    logger.save();
  }

  return {
    winner,
    gamesWon,
    totalPoints,
    games,
  };
}
