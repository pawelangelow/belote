import fs from 'fs';
import path from 'path';
import {
  GameState,
  Player,
  Card,
  BidAction,
  BidActionType,
  Declaration,
  DeclarationType,
  Team,
  formatCard,
  determineSequenceWinner,
  determineCarreWinner,
} from '@belote/engine';
import { getPlayerName } from './display';

export class GameLogger {
  private logs: string[] = [];
  private logFilePath: string;

  constructor(logDir: string = './game-logs') {
    // Create logs directory if it doesn't exist
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    // Create log file with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.logFilePath = path.join(logDir, `game-${timestamp}.txt`);
  }

  logGameStart(dealer: Player): void {
    this.logs.push('═══════════════════════════════════════');
    this.logs.push('         BELOTE GAME LOG');
    this.logs.push('═══════════════════════════════════════');
    this.logs.push(`Started: ${new Date().toISOString()}`);
    this.logs.push(`Dealer: ${getPlayerName(dealer)}`);
    this.logs.push('');
  }

  logBiddingStart(): void {
    this.logs.push('━━━ BIDDING PHASE ━━━');
    this.logs.push('');
  }

  logBid(player: Player, bid: BidAction): void {
    let bidText = '';
    if (bid.type === BidActionType.PASS) {
      bidText = 'PASS';
    } else if (bid.type === BidActionType.BID && bid.mode) {
      bidText = `BID ${bid.mode}`;
    } else if (bid.type === BidActionType.COUNTER) {
      bidText = 'COUNTER';
    } else if (bid.type === BidActionType.RECONTRE) {
      bidText = 'RECONTRE';
    }
    this.logs.push(`${getPlayerName(player)}: ${bidText}`);
  }

  logBiddingResult(state: GameState): void {
    this.logs.push('');
    if (state.gameMode && state.taker !== null) {
      this.logs.push(`Result: ${state.gameMode} (taken by ${getPlayerName(state.taker)})`);
      this.logs.push(`Multiplier: ${state.bidMultiplier}`);
    } else {
      this.logs.push('Result: No one took');
    }
    this.logs.push('');
  }

  logPlayingStart(): void {
    this.logs.push('━━━ PLAYING PHASE ━━━');
    this.logs.push('');
  }

  logCardPlay(
    player: Player,
    hand: Card[],
    card: Card,
    declarations: Declaration[],
    isFirstTrick: boolean
  ): void {
    const handStr = hand.map(formatCard).join(' ');
    const cardStr = formatCard(card);
    
    let line = `${getPlayerName(player)} - Hand: [${handStr}] - Played: ${cardStr}`;
    
    if (isFirstTrick && declarations.length > 0) {
      const declStr = declarations
        .map((d) => `${d.type}(${d.points}pts)`)
        .join(', ');
      line += ` - Declared: ${declStr}`;
    }
    
    this.logs.push(line);
  }

  logTrickResult(trickNumber: number, winner: Player, points: number): void {
    this.logs.push(`  → Trick ${trickNumber} won by ${getPlayerName(winner)} (${points} points)`);
    this.logs.push('');
  }

  logRoundResult(state: GameState): void {
    this.logs.push('━━━ ROUND RESULT ━━━');
    this.logs.push('');

    // Log all declarations
    const hasDeclarations =
      state.declarations[Player.NORTH].length > 0 ||
      state.declarations[Player.SOUTH].length > 0 ||
      state.declarations[Player.EAST].length > 0 ||
      state.declarations[Player.WEST].length > 0;

    if (hasDeclarations) {
      this.logs.push('Declarations:');

      // Group declarations by team
      const nsDeclarations = [
        ...state.declarations[Player.NORTH],
        ...state.declarations[Player.SOUTH],
      ];
      const ewDeclarations = [
        ...state.declarations[Player.EAST],
        ...state.declarations[Player.WEST],
      ];

      // Determine winners for sequences and carrés using engine functions
      const sequenceWinner = determineSequenceWinner(nsDeclarations, ewDeclarations);
      const carreWinner = determineCarreWinner(nsDeclarations, ewDeclarations);

      // Team North-South
      if (nsDeclarations.length > 0) {
        this.logs.push('  Team North-South:');
        if (state.declarations[Player.NORTH].length > 0) {
          state.declarations[Player.NORTH].forEach((decl) => {
            const cardsStr = decl.cards.map(formatCard).join(' ');
            this.logs.push(`    North: ${decl.type} (${decl.points}pts) - [${cardsStr}]`);
          });
        }
        if (state.declarations[Player.SOUTH].length > 0) {
          state.declarations[Player.SOUTH].forEach((decl) => {
            const cardsStr = decl.cards.map(formatCard).join(' ');
            this.logs.push(`    South: ${decl.type} (${decl.points}pts) - [${cardsStr}]`);
          });
        }
      }

      // Team East-West
      if (ewDeclarations.length > 0) {
        this.logs.push('  Team East-West:');
        if (state.declarations[Player.EAST].length > 0) {
          state.declarations[Player.EAST].forEach((decl) => {
            const cardsStr = decl.cards.map(formatCard).join(' ');
            this.logs.push(`    East: ${decl.type} (${decl.points}pts) - [${cardsStr}]`);
          });
        }
        if (state.declarations[Player.WEST].length > 0) {
          state.declarations[Player.WEST].forEach((decl) => {
            const cardsStr = decl.cards.map(formatCard).join(' ');
            this.logs.push(`    West: ${decl.type} (${decl.points}pts) - [${cardsStr}]`);
          });
        }
      }

      this.logs.push('');

      // Show competition results (only if BOTH teams have declarations in that category)
      const nsHasSequences = nsDeclarations.some(
        (d) =>
          d.type === DeclarationType.TIERCE ||
          d.type === DeclarationType.QUARTE ||
          d.type === DeclarationType.QUINTE
      );
      const ewHasSequences = ewDeclarations.some(
        (d) =>
          d.type === DeclarationType.TIERCE ||
          d.type === DeclarationType.QUARTE ||
          d.type === DeclarationType.QUINTE
      );

      const nsHasCarres = nsDeclarations.some((d) => d.type === DeclarationType.CARRE);
      const ewHasCarres = ewDeclarations.some((d) => d.type === DeclarationType.CARRE);

      // Only show competition if both teams have declarations in at least one category
      const hasSequenceCompetition = nsHasSequences && ewHasSequences;
      const hasCarreCompetition = nsHasCarres && ewHasCarres;

      if (hasSequenceCompetition || hasCarreCompetition) {
        this.logs.push('Declaration Competition:');

        if (hasSequenceCompetition) {
          if (sequenceWinner === null) {
            this.logs.push('  Sequences: TIE - All sequences dismissed');
          } else {
            const winnerName = sequenceWinner === Team.NORTH_SOUTH ? 'Team North-South' : 'Team East-West';
            this.logs.push(`  Sequences: ${winnerName} wins`);
          }
        }

        if (hasCarreCompetition) {
          if (carreWinner === null) {
            this.logs.push('  Carrés: TIE - All carrés dismissed');
          } else {
            const winnerName = carreWinner === Team.NORTH_SOUTH ? 'Team North-South' : 'Team East-West';
            this.logs.push(`  Carrés: ${winnerName} wins`);
          }
        }

        this.logs.push('');
      }
    }

    // Log Belote announcements
    if (state.beloteTeam !== null) {
      this.logs.push('Belote Announcements:');
      const teamName = state.beloteTeam === 0 ? 'Team North-South' : 'Team East-West';
      this.logs.push(`  ${teamName}: Belote (20pts)`);
      this.logs.push('');
    }

    this.logs.push(`Round Scores:`);
    this.logs.push(`  Team North-South: ${state.roundScores[0]} points`);
    this.logs.push(`  Team East-West: ${state.roundScores[1]} points`);
    this.logs.push('');
    this.logs.push(`Game Scores:`);
    this.logs.push(`  Team North-South: ${state.teamScores[0]} points`);
    this.logs.push(`  Team East-West: ${state.teamScores[1]} points`);
    this.logs.push('');
  }

  logGameEnd(): void {
    this.logs.push('═══════════════════════════════════════');
    this.logs.push(`Ended: ${new Date().toISOString()}`);
    this.logs.push('═══════════════════════════════════════');
  }

  save(): void {
    fs.writeFileSync(this.logFilePath, this.logs.join('\n'), 'utf-8');
    console.log(`\n📝 Game log saved to: ${this.logFilePath}\n`);
  }

  getLogPath(): string {
    return this.logFilePath;
  }
}

