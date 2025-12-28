import {
  Declaration,
  DeclarationType,
  Player,
  Team,
  Trick,
  BidMultiplier,
  MULTIPLIER_VALUES,
  GameMode,
} from './types';
import { compareDeclarations } from './declarations';
import { getPlayerTeam } from './player-utils';

export const LAST_TRICK_BONUS = 10;
export const BELOTE_BONUS = 20;

/**
 * Points needed to make contract
 * Suit modes: 82 points (just over half of 162)
 * No Trumps: 66 points (before doubling, becomes 132 after doubling)
 * All Trumps: 130 points (just over half of 258)
 */

/**
 * Calculates points from completed tricks for each team
 */
export function calculateTrickPoints(tricks: Trick[]): Record<Team, number> {
  const points: Record<Team, number> = { [Team.NORTH_SOUTH]: 0, [Team.EAST_WEST]: 0 };

  for (const trick of tricks) {
    const team = getPlayerTeam(trick.winner);
    points[team] += trick.points;
  }

  return points;
}

/**
 * Adds last trick bonus to the team that won the last trick
 */
export function addLastTrickBonus(
  points: Record<Team, number>,
  lastTrick: Trick
): Record<Team, number> {
  const team = getPlayerTeam(lastTrick.winner);
  return {
    ...points,
    [team]: points[team] + LAST_TRICK_BONUS,
  };
}

/**
 * Determines which team wins for sequences (Tierce, Quarte, Quinte)
 * Returns the winning team or null if declarations are dismissed (tied)
 *
 * Rules:
 * - Higher type wins: Quinte > Quarte > Tierce
 * - Same type → compare by highest card
 * - Tie → all dismissed
 */
export function determineSequenceWinner(
  team0Declarations: Declaration[],
  team1Declarations: Declaration[]
): Team | null {
  const team0Sequences = team0Declarations.filter(
    (d) =>
      d.type === DeclarationType.TIERCE ||
      d.type === DeclarationType.QUARTE ||
      d.type === DeclarationType.QUINTE
  );
  const team1Sequences = team1Declarations.filter(
    (d) =>
      d.type === DeclarationType.TIERCE ||
      d.type === DeclarationType.QUARTE ||
      d.type === DeclarationType.QUINTE
  );

  if (team0Sequences.length === 0 && team1Sequences.length === 0) {
    return null; // No sequences
  }

  if (team0Sequences.length === 0) return Team.EAST_WEST;
  if (team1Sequences.length === 0) return Team.NORTH_SOUTH;

  // Find highest sequence for each team
  const team0Highest = team0Sequences.reduce((highest, decl) => {
    if (!highest) return decl;
    return compareDeclarations(decl, highest) > 0 ? decl : highest;
  });

  const team1Highest = team1Sequences.reduce((highest, decl) => {
    if (!highest) return decl;
    return compareDeclarations(decl, highest) > 0 ? decl : highest;
  });

  const comparison = compareDeclarations(team0Highest, team1Highest);

  if (comparison > 0) return Team.NORTH_SOUTH; // Team 0 wins
  if (comparison < 0) return Team.EAST_WEST; // Team 1 wins

  // Tie - all sequences are dismissed
  return null;
}

/**
 * Determines which team wins for Carré
 * Returns the winning team or null if no Carré
 */
export function determineCarreWinner(
  team0Declarations: Declaration[],
  team1Declarations: Declaration[]
): Team | null {
  const team0Carres = team0Declarations.filter((d) => d.type === DeclarationType.CARRE);
  const team1Carres = team1Declarations.filter((d) => d.type === DeclarationType.CARRE);

  if (team0Carres.length === 0 && team1Carres.length === 0) {
    return null; // No Carré
  }

  if (team0Carres.length === 0) return Team.EAST_WEST;
  if (team1Carres.length === 0) return Team.NORTH_SOUTH;

  // Find highest Carré for each team (by points)
  const team0Highest = team0Carres.reduce((highest, decl) => {
    if (!highest) return decl;
    return decl.points > highest.points ? decl : highest;
  });

  const team1Highest = team1Carres.reduce((highest, decl) => {
    if (!highest) return decl;
    return decl.points > highest.points ? decl : highest;
  });

  if (team0Highest.points > team1Highest.points) return Team.NORTH_SOUTH;
  if (team1Highest.points > team0Highest.points) return Team.EAST_WEST;

  // Should never happen (can't have identical Carré)
  return null;
}

/**
 * Determines which team can count their declarations
 * This function is deprecated - use the new calculateDeclarationPoints logic
 * Kept for backwards compatibility
 */
export function determineDeclarationWinner(
  _declarations: Record<Player, Declaration[]>
): Team | null {
  return null;
}

/**
 * Calculates declaration points for each team
 * New rules:
 * - Sequences compete together: Quinte > Quarte > Tierce (by type, then by highest card)
 * - Carré compete separately: higher Carré wins (J=200 > 9=150 > A/10/K/Q=100)
 * - Sequences and Carré are independent - both can score
 * - If tied, all declarations of that category are dismissed
 */
export function calculateDeclarationPoints(
  declarations: Record<Player, Declaration[]>
): Record<Team, number> {
  const points: Record<Team, number> = { [Team.NORTH_SOUTH]: 0, [Team.EAST_WEST]: 0 };

  // Group declarations by team
  const team0Declarations: Declaration[] = [];
  const team1Declarations: Declaration[] = [];

  for (const player of [Player.SOUTH, Player.WEST, Player.NORTH, Player.EAST]) {
    const team = getPlayerTeam(player);
    const playerDecls = declarations[player];
    if (team === Team.NORTH_SOUTH) {
      team0Declarations.push(...playerDecls);
    } else {
      team1Declarations.push(...playerDecls);
    }
  }

  // Determine sequence winner (all sequences compete together)
  const sequenceWinner = determineSequenceWinner(team0Declarations, team1Declarations);
  if (sequenceWinner !== null) {
    // Winner gets all their sequence points
    const winningDeclarations =
      sequenceWinner === Team.NORTH_SOUTH ? team0Declarations : team1Declarations;
    for (const decl of winningDeclarations) {
      if (
        decl.type === DeclarationType.TIERCE ||
        decl.type === DeclarationType.QUARTE ||
        decl.type === DeclarationType.QUINTE
      ) {
        points[sequenceWinner] += decl.points;
      }
    }
  }
  // If sequenceWinner is null, all sequences are dismissed

  // Determine Carré winner (Carré compete separately)
  const carreWinner = determineCarreWinner(team0Declarations, team1Declarations);
  if (carreWinner !== null) {
    // Winner gets all their Carré points
    const winningDeclarations =
      carreWinner === Team.NORTH_SOUTH ? team0Declarations : team1Declarations;
    for (const decl of winningDeclarations) {
      if (decl.type === DeclarationType.CARRE) {
        points[carreWinner] += decl.points;
      }
    }
  }
  // If carreWinner is null, all Carré are dismissed (shouldn't happen)

  return points;
}

/**
 * Rounds a score according to Belote rules based on game mode
 */
function roundScore(score: number, isLowerScore: boolean, gameMode: GameMode | null): number {
  const lastDigit = score % 10;
  const base = Math.floor(score / 10) * 10;

  if (gameMode === GameMode.ALL_TRUMPS) {
    // All Trumps: ends in 4 → lower-score team rounds UP
    if (lastDigit === 4) {
      return isLowerScore ? base + 10 : base;
    }
    // Standard: 0-3 down, 5-9 up
    return lastDigit >= 5 ? base + 10 : base;
  } else if (
    gameMode === GameMode.CLUBS ||
    gameMode === GameMode.DIAMONDS ||
    gameMode === GameMode.HEARTS ||
    gameMode === GameMode.SPADES
  ) {
    // Trump Suit: ends in 6 → lower-score team rounds UP
    if (lastDigit === 6) {
      return isLowerScore ? base + 10 : base;
    }
    // Standard: 0-5 down, 7-9 up
    return lastDigit >= 7 ? base + 10 : base;
  } else {
    // No Trumps: standard rounding at 5
    return lastDigit >= 5 ? base + 10 : base;
  }
}

/**
 * Result of round score calculation
 */
export interface RoundScoreResult {
  scores: Record<Team, number>; // Exact round scores for each team
  isHanging: boolean; // True if this is a hanging (tie) game
  hangingPoints: number; // Points to add to hanging pool (half of total if hanging)
}

/**
 * Parameters for calculateRoundScore
 */
export interface CalculateRoundScoreParams {
  trickPoints: Record<Team, number>;
  declarationPoints: Record<Team, number>;
  beloteCount: Record<Team, number>;
  takerTeam: Team;
  gameMode: GameMode | null;
  bidMultiplier?: BidMultiplier;
  isCapot?: boolean;
}

/**
 * Calculates exact round scores (no rounding) including contract validation
 * Returns the exact points each team scored in the round
 * For No Trumps mode, scores are doubled
 * Handles hanging (tie) games where both teams get equal points
 *
 * Tie game rules:
 * - NORMAL: Points are split (half to defender immediately, half to hanging pool)
 * - COUNTER/RECONTRE: Defenders win (get all points, no hanging)
 *
 * CAPOT takes precedence over INSIDE:
 * - If CAPOT (one team won all 8 tricks), special CAPOT scoring applies
 * - INSIDE logic is skipped when isCapot is true
 */
export function calculateRoundScore(params: CalculateRoundScoreParams): RoundScoreResult {
  const {
    trickPoints,
    declarationPoints,
    beloteCount,
    takerTeam,
    gameMode,
    bidMultiplier = BidMultiplier.NORMAL,
    isCapot = false,
  } = params;
  let totalPoints: Record<Team, number> = {
    [Team.NORTH_SOUTH]: trickPoints[0] + declarationPoints[0],
    [Team.EAST_WEST]: trickPoints[1] + declarationPoints[1],
  };

  // Add Belote bonuses (20 points per Belote)
  totalPoints[Team.NORTH_SOUTH] += beloteCount[Team.NORTH_SOUTH] * BELOTE_BONUS;
  totalPoints[Team.EAST_WEST] += beloteCount[Team.EAST_WEST] * BELOTE_BONUS;

  // Check for hanging (exact tie) BEFORE doubling for No Trumps
  const isHanging = totalPoints[Team.NORTH_SOUTH] === totalPoints[Team.EAST_WEST];

  // Calculate dynamic contract threshold: (total points / 2) + 1
  // This accounts for declarations and Belote bonuses
  const totalRoundPoints = totalPoints[Team.NORTH_SOUTH] + totalPoints[Team.EAST_WEST];
  const contractThreshold = Math.floor(totalRoundPoints / 2) + 1;
  const takerMadeContract = totalPoints[takerTeam] >= contractThreshold;

  // Handle hanging game (exact tie)
  if (isHanging) {
    const defenderTeam = (1 - takerTeam) as Team;
    const totalRoundPoints = totalPoints[Team.NORTH_SOUTH] + totalPoints[Team.EAST_WEST];

    // For No Trumps, double the total
    const finalTotalPoints =
      gameMode === GameMode.NO_TRUMPS ? totalRoundPoints * 2 : totalRoundPoints;

    // COUNTER/RECONTRE: Defenders win (contract failed), get all points
    if (bidMultiplier === BidMultiplier.COUNTER || bidMultiplier === BidMultiplier.RECONTRE) {
      return {
        scores: {
          [takerTeam]: 0,
          [defenderTeam]: finalTotalPoints,
        } as Record<Team, number>,
        isHanging: false, // Not a hanging game - defenders won outright
        hangingPoints: 0,
      };
    }

    // NORMAL: Split points (half to defender immediately, half to hanging pool)
    const halfPoints = finalTotalPoints / 2;
    return {
      scores: {
        [takerTeam]: 0,
        [defenderTeam]: halfPoints, // Non-bidding team gets half immediately
      } as Record<Team, number>,
      isHanging: true,
      hangingPoints: halfPoints, // Other half goes to hanging pool
    };
  }

  if (!takerMadeContract && !isCapot) {
    // Taker team failed - defenders get all points (INSIDE)
    // BUT: Skip this if CAPOT - CAPOT scoring takes precedence
    const defenderTeam = (1 - takerTeam) as Team;
    const allPoints = totalPoints[Team.NORTH_SOUTH] + totalPoints[Team.EAST_WEST];

    // Double for No Trumps
    const finalAllPoints = gameMode === GameMode.NO_TRUMPS ? allPoints * 2 : allPoints;

    return {
      scores: {
        [takerTeam]: 0,
        [defenderTeam]: finalAllPoints,
      } as Record<Team, number>,
      isHanging: false,
      hangingPoints: 0,
    };
  }

  // For No Trumps, double the scores
  if (gameMode === GameMode.NO_TRUMPS) {
    totalPoints = {
      [Team.NORTH_SOUTH]: totalPoints[Team.NORTH_SOUTH] * 2,
      [Team.EAST_WEST]: totalPoints[Team.EAST_WEST] * 2,
    };
  }

  // Return exact points (no rounding yet)
  return {
    scores: totalPoints,
    isHanging: false,
    hangingPoints: 0,
  };
}

/**
 * Calculates the points to add to the game score (with rounding and multipliers)
 * This is called when adding round scores to the total game score
 *
 * Game points are calculated as: (rounded points / 10) * multiplier
 * Example: 115 points → rounds to 110 → 110/10 = 11 game points
 *
 * For COUNTER or RECONTRE: Only the winning team gets points (multiplied), losing team gets 0
 * For NORMAL: Both teams get their points (no multiplier)
 * For HANGING games: Multiplier does NOT apply (hanging rules take precedence)
 * For CAPOT (all 8 tricks): Special bonus points apply
 *   - If TAKER wins CAPOT: Winner gets CAPOT bonus + their declarations, loser gets their declarations
 *   - If DEFENDERS win CAPOT: Winner gets CAPOT bonus + ALL declarations, loser gets 0 (CAPOT + INSIDE)
 *   - Trick points are ignored in CAPOT scoring
 */
export function calculateGameScoreAddition(
  roundPoints: Record<Team, number>,
  gameMode: GameMode | null,
  bidMultiplier: BidMultiplier = BidMultiplier.NORMAL,
  isHanging: boolean = false,
  isCapot: boolean = false,
  declarationPoints: Record<Team, number> = { 0: 0, 1: 0 },
  takerTeam: Team | null = null
): Record<Team, number> {
  // For HANGING games: return points as-is (no multiplier, no capot)
  if (isHanging) {
    // Determine which team has lower score for rounding rules
    const team0IsLower = roundPoints[Team.NORTH_SOUTH] < roundPoints[Team.EAST_WEST];

    // Round points according to game mode rules, then divide by 10 for game points
    const gamePoints = {
      [Team.NORTH_SOUTH]: roundScore(roundPoints[Team.NORTH_SOUTH], team0IsLower, gameMode) / 10,
      [Team.EAST_WEST]: roundScore(roundPoints[Team.EAST_WEST], !team0IsLower, gameMode) / 10,
    };

    return gamePoints;
  }

  // For CAPOT: Special bonus points
  if (isCapot) {
    // Determine winner by trick count (who won all 8 tricks)
    const winningTeam: Team = roundPoints[Team.NORTH_SOUTH] > roundPoints[Team.EAST_WEST] ? 0 : 1;

    // Base capot points (without declarations)
    let capotPoints = 25; // Suit modes
    if (gameMode === GameMode.NO_TRUMPS || gameMode === GameMode.ALL_TRUMPS) {
      capotPoints = 35;
    }

    // Calculate declaration game points
    const team0IsLower = declarationPoints[Team.NORTH_SOUTH] < declarationPoints[Team.EAST_WEST];
    const roundedTeam0 = roundScore(declarationPoints[Team.NORTH_SOUTH], team0IsLower, gameMode);
    const roundedTeam1 = roundScore(declarationPoints[Team.EAST_WEST], !team0IsLower, gameMode);
    const team0DeclGamePoints = roundedTeam0 / 10;
    const team1DeclGamePoints = roundedTeam1 / 10;
    const totalDeclarationGamePoints = team0DeclGamePoints + team1DeclGamePoints;

    // Check if taker won or defenders won
    const takerWonCapot = takerTeam !== null && winningTeam === takerTeam;

    let totalPoints: Record<Team, number>;

    if (takerWonCapot) {
      // Taker wins CAPOT: Winner gets capot + their declarations, loser gets their declarations
      totalPoints = {
        [Team.NORTH_SOUTH]:
          winningTeam === Team.NORTH_SOUTH
            ? capotPoints + team0DeclGamePoints
            : team0DeclGamePoints,
        [Team.EAST_WEST]:
          winningTeam === Team.EAST_WEST ? capotPoints + team1DeclGamePoints : team1DeclGamePoints,
      };
    } else {
      // Defenders win CAPOT (CAPOT + INSIDE): Winner gets capot + ALL declarations, loser gets 0
      totalPoints = {
        [Team.NORTH_SOUTH]:
          winningTeam === Team.NORTH_SOUTH ? capotPoints + totalDeclarationGamePoints : 0,
        [Team.EAST_WEST]:
          winningTeam === Team.EAST_WEST ? capotPoints + totalDeclarationGamePoints : 0,
      };
    }

    // Apply multiplier
    if (bidMultiplier === BidMultiplier.COUNTER || bidMultiplier === BidMultiplier.RECONTRE) {
      const multiplier = MULTIPLIER_VALUES[bidMultiplier];
      const totalGamePoints = totalPoints[Team.NORTH_SOUTH] + totalPoints[Team.EAST_WEST];

      return {
        [Team.NORTH_SOUTH]: winningTeam === Team.NORTH_SOUTH ? totalGamePoints * multiplier : 0,
        [Team.EAST_WEST]: winningTeam === Team.EAST_WEST ? totalGamePoints * multiplier : 0,
      };
    }

    // For NORMAL: return the calculated points
    return totalPoints;
  }

  // Normal scoring (no capot, no hanging)
  // Determine which team has lower score for rounding rules
  const team0IsLower = roundPoints[Team.NORTH_SOUTH] < roundPoints[Team.EAST_WEST];

  // Round points according to game mode rules, then divide by 10 for game points
  const gamePoints = {
    [Team.NORTH_SOUTH]: roundScore(roundPoints[Team.NORTH_SOUTH], team0IsLower, gameMode) / 10,
    [Team.EAST_WEST]: roundScore(roundPoints[Team.EAST_WEST], !team0IsLower, gameMode) / 10,
  };

  // For COUNTER or RECONTRE: only the winning team gets points
  if (bidMultiplier === BidMultiplier.COUNTER || bidMultiplier === BidMultiplier.RECONTRE) {
    const multiplier = MULTIPLIER_VALUES[bidMultiplier];
    const winningTeam: Team =
      roundPoints[Team.NORTH_SOUTH] > roundPoints[Team.EAST_WEST]
        ? Team.NORTH_SOUTH
        : Team.EAST_WEST;
    const totalGamePoints = gamePoints[Team.NORTH_SOUTH] + gamePoints[Team.EAST_WEST];

    return {
      [Team.NORTH_SOUTH]: winningTeam === Team.NORTH_SOUTH ? totalGamePoints * multiplier : 0,
      [Team.EAST_WEST]: winningTeam === Team.EAST_WEST ? totalGamePoints * multiplier : 0,
    };
  }

  // For NORMAL: both teams get their points (no multiplier)
  return {
    [Team.NORTH_SOUTH]: gamePoints[Team.NORTH_SOUTH],
    [Team.EAST_WEST]: gamePoints[Team.EAST_WEST],
  };
}

/**
 * Checks if a team has won the game (typically 1000 points)
 */
export function checkGameWinner(
  teamScores: Record<Team, number>,
  winningScore: number = 1000
): Team | null {
  if (teamScores[0] >= winningScore && teamScores[1] >= winningScore) {
    // Both teams reached winning score - highest wins
    return teamScores[0] > teamScores[1] ? 0 : 1;
  }
  if (teamScores[0] >= winningScore) return Team.NORTH_SOUTH;
  if (teamScores[1] >= winningScore) return Team.EAST_WEST;
  return null;
}

/**
 * Parameters for checking if a match can end
 */
export interface CheckMatchWinnerParams {
  /** Current team scores */
  teamScores: Record<Team, number>;
  /** Whether the last round was a capot (one team took all tricks) */
  lastRoundWasCapot: boolean;
  /** Whether the last round was hanging (tie/draw) */
  lastRoundWasHanging: boolean;
  /** Score needed to win (default: 151) */
  targetScore?: number;
}

/**
 * Checks if a match can end based on score and last round type
 *
 * A match ends when a team reaches the target score (typically 151 points),
 * BUT the match cannot end if the last round was:
 * - A capot game (one team took all tricks)
 * - A hanging game (tie/draw)
 *
 * In these cases, play continues even if a team has reached the target score.
 *
 * If both teams are above the target score, the team with higher points wins.
 *
 * @param params - Match winner check parameters
 * @returns Winning team or null if match should continue
 */
export function checkMatchWinner(params: CheckMatchWinnerParams): Team | null {
  const {
    teamScores,
    lastRoundWasCapot,
    lastRoundWasHanging,
    targetScore = 151,
  } = params;

  // Cannot end match on capot or hanging round
  if (lastRoundWasCapot || lastRoundWasHanging) {
    return null;
  }

  // Check if any team reached target score
  const northSouthScore = teamScores[Team.NORTH_SOUTH];
  const eastWestScore = teamScores[Team.EAST_WEST];

  if (northSouthScore >= targetScore && eastWestScore >= targetScore) {
    // Both teams reached target - highest wins
    return northSouthScore > eastWestScore ? Team.NORTH_SOUTH : Team.EAST_WEST;
  }
  if (northSouthScore >= targetScore) return Team.NORTH_SOUTH;
  if (eastWestScore >= targetScore) return Team.EAST_WEST;

  return null;
}
