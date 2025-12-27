import chalk from 'chalk';
import {
  GameState,
  Card,
  Suit,
  GameMode,
  Player,
  Team,
  formatCard,
  sortHand,
  getPlayerTeam,
} from '@belote/engine';

const SUIT_COLORS: Record<Suit, (text: string) => string> = {
  [Suit.HEARTS]: chalk.red,
  [Suit.DIAMONDS]: chalk.yellow,
  [Suit.CLUBS]: chalk.green,
  [Suit.SPADES]: chalk.blue,
};

// Player names with team information
const PLAYER_NAMES: Record<Player, string> = {
  [Player.SOUTH]: 'South',
  [Player.WEST]: 'West',
  [Player.NORTH]: 'North',
  [Player.EAST]: 'East',
};

const TEAM_NAMES: Record<Team, string> = {
  [Team.NORTH_SOUTH]: 'North-South',
  [Team.EAST_WEST]: 'East-West',
};

export function getPlayerName(player: Player): string {
  return PLAYER_NAMES[player];
}

export function getPlayerNameWithColor(player: Player): string {
  const team = getPlayerTeam(player);
  const color = team === Team.NORTH_SOUTH ? chalk.cyan : chalk.magenta;
  return color(PLAYER_NAMES[player]);
}

export function displayCard(card: Card): string {
  const formatted = formatCard(card);
  return SUIT_COLORS[card.suit](formatted);
}

export function displayHand(hand: Card[], gameMode: GameMode | null): string {
  const sorted = sortHand(hand, gameMode);
  return sorted.map((card) => displayCard(card)).join(' ');
}

export function displayGameHeader(state: GameState): void {
  console.log(chalk.bold.cyan('\n╔════════════════════════════════════════╗'));
  console.log(chalk.bold.cyan('║         BELOTE PLAYGROUND              ║'));
  console.log(chalk.bold.cyan('╚════════════════════════════════════════╝\n'));

  console.log(chalk.yellow(`Phase: ${state.phase}`));
  console.log(chalk.yellow(`Dealer: ${getPlayerName(state.dealer)}`));

  if (state.gameMode) {
    console.log(chalk.yellow(`Game Mode: ${state.gameMode}`));
    console.log(chalk.yellow(`Multiplier: ${state.bidMultiplier}`));
  }

  if (state.taker !== null) {
    const takerTeam = getPlayerTeam(state.taker);
    console.log(chalk.yellow(`Taker: ${getPlayerName(state.taker)} (Team ${TEAM_NAMES[takerTeam]})`));
  }

  console.log(chalk.yellow(`\nTeam Scores:`));
  console.log(
    chalk.cyan(`  Team ${TEAM_NAMES[Team.NORTH_SOUTH]} (${PLAYER_NAMES[Player.SOUTH]} & ${PLAYER_NAMES[Player.NORTH]}): ${state.teamScores[Team.NORTH_SOUTH]} points`)
  );
  console.log(
    chalk.magenta(
      `  Team ${TEAM_NAMES[Team.EAST_WEST]} (${PLAYER_NAMES[Player.WEST]} & ${PLAYER_NAMES[Player.EAST]}): ${state.teamScores[Team.EAST_WEST]} points`
    )
  );
  console.log();
}

export function displayPlayerHand(
  player: Player,
  hand: Card[],
  gameMode: GameMode | null
): void {
  console.log(chalk.bold(`\n━━━ ${getPlayerNameWithColor(player)}'s Hand ━━━`));
  console.log(displayHand(hand, gameMode));
  console.log();
}

export function displayCurrentTrick(trick: Array<{ player: Player; card: Card }>): void {
  if (trick.length === 0) {
    console.log(chalk.gray('No cards played yet in this trick.\n'));
    return;
  }

  console.log(chalk.bold.white('\n━━━ Current Trick ━━━'));
  trick.forEach(({ player, card }) => {
    console.log(`  ${getPlayerNameWithColor(player)}: ${displayCard(card)}`);
  });
  console.log();
}

export function displayBiddingHistory(
  bids: Array<{
    player: Player;
    bid: { type: string; mode?: GameMode };
  }>
): void {
  if (bids.length === 0) return;

  console.log(chalk.bold.white('━━━ Bidding History ━━━'));
  bids.forEach(({ player, bid }) => {
    const playerName = getPlayerNameWithColor(player);
    if (bid.type === 'PASS') {
      console.log(`  ${playerName}: ${chalk.gray('PASS')}`);
    } else if (bid.type === 'BID' && bid.mode) {
      console.log(`  ${playerName}: ${chalk.green('BID')} ${chalk.cyan(bid.mode)}`);
    } else if (bid.type === 'COUNTER') {
      console.log(`  ${playerName}: ${chalk.yellow('COUNTER')}`);
    } else if (bid.type === 'RECONTRE') {
      console.log(`  ${playerName}: ${chalk.red('RECONTRE')}`);
    }
  });
  console.log();
}

export function displayDeclarations(state: GameState): void {
  let hasDeclarations = false;

  const allPlayers = [Player.SOUTH, Player.WEST, Player.NORTH, Player.EAST];
  for (const player of allPlayers) {
    const decls = state.declarations[player];
    if (decls.length > 0) {
      hasDeclarations = true;
      break;
    }
  }

  if (!hasDeclarations) return;

  console.log(chalk.bold.white('━━━ Declarations ━━━'));
  for (const player of allPlayers) {
    const decls = state.declarations[player];
    if (decls.length > 0) {
      console.log(`  ${getPlayerNameWithColor(player)}:`);
      decls.forEach((decl) => {
        const cards = decl.cards.map((c) => displayCard(c)).join(' ');
        console.log(`    ${decl.type} (${decl.points}pts): ${cards}`);
      });
    }
  }
  console.log();
}

export function displayTrickResult(
  trickNumber: number,
  winner: Player,
  points: number
): void {
  console.log(
    chalk.bold.green(
      `\n✓ Trick ${trickNumber} won by ${getPlayerName(winner)} (${points} points)\n`
    )
  );
}

export function displayRoundResult(state: GameState): void {
  console.log(chalk.bold.yellow('\n╔════════════════════════════════════════╗'));
  console.log(chalk.bold.yellow('║          ROUND FINISHED                ║'));
  console.log(chalk.bold.yellow('╚════════════════════════════════════════╝\n'));

  // Import the functions we need
  const {
    calculateGameScoreAddition,
  } = require('@belote/engine');

  // Calculate the breakdown
  const breakdown = calculateRoundBreakdown(state);

  // Display declarations summary
  displayDeclarationsSummary(state);

  // Display detailed breakdown
  displayPointsBreakdown(breakdown);

  // Calculate game score addition (rounded and divided by 10)
  const gameScoreAddition = calculateGameScoreAddition(
    state.roundScores,
    state.gameMode,
    state.bidMultiplier,
    breakdown.isHanging,
    breakdown.isCapot
  );

  // Display game points section
  console.log(chalk.bold.white('━━━ Game Points ━━━\n'));

  if (breakdown.isHanging) {
    console.log(chalk.yellow('Hanging game rules:'));
    console.log(chalk.yellow(`  Non-bidding team gets half immediately`));
    console.log(chalk.yellow(`  Other half awarded to next winner\n`));
  }

  console.log(chalk.white('Points Added to Game Score:'));
  console.log(chalk.gray(`  (Round points → Rounded to nearest 10 → Divided by 10)`));
  console.log(chalk.cyan(`  Team ${TEAM_NAMES[Team.NORTH_SOUTH]}: +${gameScoreAddition[Team.NORTH_SOUTH]} points`));
  console.log(chalk.magenta(`  Team ${TEAM_NAMES[Team.EAST_WEST]}: +${gameScoreAddition[Team.EAST_WEST]} points`));

  if (state.hangingPoints > 0 && !breakdown.isHanging) {
    const winningTeam = gameScoreAddition[Team.NORTH_SOUTH] > gameScoreAddition[Team.EAST_WEST] ? TEAM_NAMES[Team.NORTH_SOUTH] : TEAM_NAMES[Team.EAST_WEST];
    console.log(chalk.green(`  Team ${winningTeam} also gets hanging bonus: +${state.hangingPoints} points`));
  }

  console.log(chalk.bold.white('\nTotal Game Scores:'));
  console.log(chalk.bold.cyan(`  Team ${TEAM_NAMES[Team.NORTH_SOUTH]}: ${state.teamScores[Team.NORTH_SOUTH]} points`));
  console.log(chalk.bold.magenta(`  Team ${TEAM_NAMES[Team.EAST_WEST]}: ${state.teamScores[Team.EAST_WEST]} points`));

  if (state.hangingPoints > 0) {
    console.log(chalk.gray(`\n  Hanging points: ${state.hangingPoints} (waiting for next winner)`));
  }

  console.log();
}

interface RoundBreakdown {
  trickPoints: Record<Team, number>;
  declarationPoints: Record<Team, number>;
  belotePoints: Record<Team, number>;
  totalBeforeInside: Record<Team, number>;
  finalRoundPoints: Record<Team, number>;
  isInside: boolean;
  insideTeam: Team | null;
  isCapot: boolean;
  isHanging: boolean;
  takerTeam: Team | null;
}

function calculateRoundBreakdown(state: GameState): RoundBreakdown {
  const {
    calculateTrickPoints,
    addLastTrickBonus,
    calculateDeclarationPoints,
    BELOTE_BONUS,
    GameMode,
  } = require('@belote/engine');

  // Calculate trick points
  let trickPoints = calculateTrickPoints(state.completedTricks);
  if (state.completedTricks.length > 0) {
    const lastTrick = state.completedTricks[state.completedTricks.length - 1];
    trickPoints = addLastTrickBonus(trickPoints, lastTrick);
  }

  // Calculate declaration points
  const declarationPoints = calculateDeclarationPoints(state.declarations);

  // Calculate Belote points
  const belotePoints: Record<Team, number> = {
    [Team.NORTH_SOUTH]: state.beloteCount[Team.NORTH_SOUTH] * BELOTE_BONUS,
    [Team.EAST_WEST]: state.beloteCount[Team.EAST_WEST] * BELOTE_BONUS,
  };

  // Calculate total before "inside" logic and before doubling
  let totalBeforeInside: Record<Team, number> = {
    [Team.NORTH_SOUTH]: trickPoints[Team.NORTH_SOUTH] + declarationPoints[Team.NORTH_SOUTH] + belotePoints[Team.NORTH_SOUTH],
    [Team.EAST_WEST]: trickPoints[Team.EAST_WEST] + declarationPoints[Team.EAST_WEST] + belotePoints[Team.EAST_WEST],
  };

  // Apply NO_TRUMPS doubling to all components for display
  // This matches what the scoring engine does
  if (state.gameMode === GameMode.NO_TRUMPS) {
    trickPoints = {
      [Team.NORTH_SOUTH]: trickPoints[Team.NORTH_SOUTH] * 2,
      [Team.EAST_WEST]: trickPoints[Team.EAST_WEST] * 2,
    };
    totalBeforeInside = {
      [Team.NORTH_SOUTH]: totalBeforeInside[Team.NORTH_SOUTH] * 2,
      [Team.EAST_WEST]: totalBeforeInside[Team.EAST_WEST] * 2,
    };
  }

  // Check for hanging (exact tie)
  const isHanging = totalBeforeInside[Team.NORTH_SOUTH] === totalBeforeInside[Team.EAST_WEST];

  // Determine taker team
  const takerTeam = state.taker !== null ? getPlayerTeam(state.taker) : null;

  // Check if contract was made (taker got more than half)
  const totalRoundPoints = totalBeforeInside[Team.NORTH_SOUTH] + totalBeforeInside[Team.EAST_WEST];
  const contractThreshold = Math.floor(totalRoundPoints / 2) + 1;
  const takerMadeContract = takerTeam !== null && totalBeforeInside[takerTeam] >= contractThreshold;

  // Check for capot (one team won all 8 tricks AND other team has 0 total points)
  const team0Tricks = state.completedTricks.filter(t => getPlayerTeam(t.winner) === Team.NORTH_SOUTH).length;
  const team1Tricks = state.completedTricks.filter(t => getPlayerTeam(t.winner) === Team.EAST_WEST).length;
  const isCapot = (team0Tricks === 8 && totalBeforeInside[Team.EAST_WEST] === 0) ||
                  (team1Tricks === 8 && totalBeforeInside[Team.NORTH_SOUTH] === 0);

  // Determine if "inside" happened
  const isInside = !isHanging && takerTeam !== null && !takerMadeContract;
  const insideTeam = isInside && takerTeam !== null ? ((1 - takerTeam) as Team) : null;

  // Final round points (from state, which has inside logic applied)
  const finalRoundPoints = state.roundScores;

  return {
    trickPoints,
    declarationPoints,
    belotePoints,
    totalBeforeInside,
    finalRoundPoints,
    isInside,
    insideTeam,
    isCapot,
    isHanging,
    takerTeam,
  };
}

function displayPointsBreakdown(breakdown: RoundBreakdown): void {
  console.log(chalk.bold.white('━━━ Points Breakdown ━━━\n'));

  // Show trick points
  console.log(chalk.white('Trick Points (including last trick bonus):'));
  console.log(chalk.cyan(`  Team ${TEAM_NAMES[Team.NORTH_SOUTH]}: ${breakdown.trickPoints[Team.NORTH_SOUTH]} points`));
  console.log(chalk.magenta(`  Team ${TEAM_NAMES[Team.EAST_WEST]}: ${breakdown.trickPoints[Team.EAST_WEST]} points`));

  // Show declaration points if any
  if (breakdown.declarationPoints[Team.NORTH_SOUTH] > 0 || breakdown.declarationPoints[Team.EAST_WEST] > 0) {
    console.log(chalk.white('\nDeclaration Points:'));
    console.log(chalk.cyan(`  Team ${TEAM_NAMES[Team.NORTH_SOUTH]}: ${breakdown.declarationPoints[Team.NORTH_SOUTH]} points`));
    console.log(chalk.magenta(`  Team ${TEAM_NAMES[Team.EAST_WEST]}: ${breakdown.declarationPoints[Team.EAST_WEST]} points`));
  }

  // Show Belote points if any
  if (breakdown.belotePoints[Team.NORTH_SOUTH] > 0 || breakdown.belotePoints[Team.EAST_WEST] > 0) {
    console.log(chalk.white('\nBelote Bonus:'));
    if (breakdown.belotePoints[Team.NORTH_SOUTH] > 0) {
      console.log(chalk.cyan(`  Team ${TEAM_NAMES[Team.NORTH_SOUTH]}: ${breakdown.belotePoints[Team.NORTH_SOUTH]} points`));
    }
    if (breakdown.belotePoints[Team.EAST_WEST] > 0) {
      console.log(chalk.magenta(`  Team ${TEAM_NAMES[Team.EAST_WEST]}: ${breakdown.belotePoints[Team.EAST_WEST]} points`));
    }
  }

  // Show total before inside
  console.log(chalk.bold.white('\nTotal Round Points:'));
  console.log(chalk.cyan(`  Team ${TEAM_NAMES[Team.NORTH_SOUTH]}: ${breakdown.totalBeforeInside[Team.NORTH_SOUTH]} points`));
  console.log(chalk.magenta(`  Team ${TEAM_NAMES[Team.EAST_WEST]}: ${breakdown.totalBeforeInside[Team.EAST_WEST]} points`));
  console.log(chalk.gray(`  Total: ${breakdown.totalBeforeInside[Team.NORTH_SOUTH] + breakdown.totalBeforeInside[Team.EAST_WEST]} points`));

  // Show special conditions
  if (breakdown.isCapot) {
    const capotTeam = breakdown.trickPoints[Team.NORTH_SOUTH] > breakdown.trickPoints[Team.EAST_WEST] ? Team.NORTH_SOUTH : Team.EAST_WEST;
    console.log(chalk.bold.green(`\n🎯 CAPOT! Team ${TEAM_NAMES[capotTeam]} won all 8 tricks!`));
    console.log(chalk.green(`  Special CAPOT scoring applies (not regular INSIDE rules)`));
  } else if (breakdown.isInside && breakdown.insideTeam !== null) {
    // Only show INSIDE if not CAPOT (CAPOT takes precedence)
    const defenderTeam = breakdown.insideTeam;
    const takerTeamName = breakdown.takerTeam !== null ? TEAM_NAMES[breakdown.takerTeam] : 'Unknown';
    console.log(chalk.bold.red(`\n📍 INSIDE! Team ${takerTeamName} failed to make contract!`));
    console.log(chalk.yellow(`  Team ${TEAM_NAMES[defenderTeam]} gets all ${breakdown.totalBeforeInside[Team.NORTH_SOUTH] + breakdown.totalBeforeInside[Team.EAST_WEST]} points`));
  }

  if (breakdown.isHanging) {
    console.log(chalk.bold.yellow('\n⚠️  HANGING GAME! (Exact tie)'));
  }

  console.log();
}

function displayDeclarationsSummary(state: GameState): void {
  const { calculateDeclarationPoints } = require('@belote/engine');

  // Check if there are any declarations
  let hasDeclarations = false;
  const allPlayers = [Player.SOUTH, Player.WEST, Player.NORTH, Player.EAST];
  for (const player of allPlayers) {
    if (state.declarations[player].length > 0) {
      hasDeclarations = true;
      break;
    }
  }

  const hasBelote = state.beloteCount[Team.NORTH_SOUTH] > 0 || state.beloteCount[Team.EAST_WEST] > 0;
  if (!hasDeclarations && !hasBelote) {
    return; // No declarations at all
  }

  console.log(chalk.bold.white('━━━ Declarations Summary ━━━'));

  // Group declarations by team
  const team0Declarations: Array<{ player: Player; decl: any }> = [];
  const team1Declarations: Array<{ player: Player; decl: any }> = [];

  for (const player of allPlayers) {
    const team = getPlayerTeam(player);
    const decls = state.declarations[player];

    for (const decl of decls) {
      if (team === Team.NORTH_SOUTH) {
        team0Declarations.push({ player, decl });
      } else {
        team1Declarations.push({ player, decl });
      }
    }
  }

  // Calculate which declarations scored
  const declarationPoints = calculateDeclarationPoints(state.declarations);

  // Display Team North-South declarations
  if (team0Declarations.length > 0 || state.beloteCount[Team.NORTH_SOUTH] > 0) {
    console.log(chalk.cyan(`\n  Team ${TEAM_NAMES[Team.NORTH_SOUTH]}:`));

    // Show sequences and carrés
    for (const { player, decl } of team0Declarations) {
      const cards = decl.cards.map((c: any) => displayCard(c)).join(' ');
      const isActive = declarationPoints[Team.NORTH_SOUTH] > 0;
      const status = isActive ? chalk.green('✓') : chalk.red('✗');
      console.log(`    ${status} ${getPlayerNameWithColor(player)}: ${decl.type} (${decl.points}pts) - ${cards}`);
    }

    // Show Belote(s)
    if (state.beloteCount[Team.NORTH_SOUTH] > 0) {
      const count = state.beloteCount[Team.NORTH_SOUTH];
      const points = count * 20;
      console.log(`    ${chalk.green('✓')} ${count} Belote${count > 1 ? 's' : ''} (${points}pts)`);
    }
  }

  // Display Team East-West declarations
  if (team1Declarations.length > 0 || state.beloteCount[Team.EAST_WEST] > 0) {
    console.log(chalk.magenta(`\n  Team ${TEAM_NAMES[Team.EAST_WEST]}:`));

    // Show sequences and carrés
    for (const { player, decl } of team1Declarations) {
      const cards = decl.cards.map((c: any) => displayCard(c)).join(' ');
      const isActive = declarationPoints[Team.EAST_WEST] > 0;
      const status = isActive ? chalk.green('✓') : chalk.red('✗');
      console.log(`    ${status} ${getPlayerNameWithColor(player)}: ${decl.type} (${decl.points}pts) - ${cards}`);
    }

    // Show Belote(s)
    if (state.beloteCount[Team.EAST_WEST] > 0) {
      const count = state.beloteCount[Team.EAST_WEST];
      const points = count * 20;
      console.log(`    ${chalk.green('✓')} ${count} Belote${count > 1 ? 's' : ''} (${points}pts)`);
    }
  }

  // Show summary of active declarations
  console.log(chalk.white('\n  Active Declarations:'));
  if (declarationPoints[Team.NORTH_SOUTH] > 0) {
    console.log(chalk.cyan(`    Team ${TEAM_NAMES[Team.NORTH_SOUTH]}: ${declarationPoints[Team.NORTH_SOUTH]} points from declarations`));
  }
  if (declarationPoints[Team.EAST_WEST] > 0) {
    console.log(chalk.magenta(`    Team ${TEAM_NAMES[Team.EAST_WEST]}: ${declarationPoints[Team.EAST_WEST]} points from declarations`));
  }
  if (state.beloteCount[Team.NORTH_SOUTH] > 0) {
    const points = state.beloteCount[Team.NORTH_SOUTH] * 20;
    console.log(chalk.cyan(`    Team ${TEAM_NAMES[Team.NORTH_SOUTH]}: ${points} points from ${state.beloteCount[Team.NORTH_SOUTH]} Belote(s)`));
  }
  if (state.beloteCount[Team.EAST_WEST] > 0) {
    const points = state.beloteCount[Team.EAST_WEST] * 20;
    console.log(chalk.magenta(`    Team ${TEAM_NAMES[Team.EAST_WEST]}: ${points} points from ${state.beloteCount[Team.EAST_WEST]} Belote(s)`));
  }
  const hasBeloteAny = state.beloteCount[Team.NORTH_SOUTH] > 0 || state.beloteCount[Team.EAST_WEST] > 0;
  if (declarationPoints[Team.NORTH_SOUTH] === 0 && declarationPoints[Team.EAST_WEST] === 0 && !hasBeloteAny) {
    console.log(chalk.gray(`    None`));
  }

  console.log();
}

export function displayError(message: string): void {
  console.log(chalk.bold.red(`\n✗ Error: ${message}\n`));
}

export function displaySuccess(message: string): void {
  console.log(chalk.bold.green(`\n✓ ${message}\n`));
}
