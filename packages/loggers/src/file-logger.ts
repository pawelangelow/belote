import fs from 'fs';
import path from 'path';
import {
  Player,
  Card,
  BidActionType,
  Declaration,
  DeclarationType,
  Team,
  formatCard,
  GameHooks,
  BidMadeParams,
  CardPlayedParams,
} from '@belote/engine';

// Player names mapping
const PLAYER_NAMES: Record<Player, string> = {
  [Player.SOUTH]: 'South',
  [Player.WEST]: 'West',
  [Player.NORTH]: 'North',
  [Player.EAST]: 'East',
};

function getPlayerName(player: Player): string {
  return PLAYER_NAMES[player];
}

export class FileLogger implements GameHooks {
  private logs: string[] = [];
  private logFilePath: string;
  private gameStarted: boolean = false;
  private biddingStarted: boolean = false;
  private playingStarted: boolean = false;

  constructor(logDir: string = './game-logs') {
    // Create logs directory if it doesn't exist
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    // Create log file with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.logFilePath = path.join(logDir, `game-${timestamp}.txt`);
  }

  /**
   * Initialize the game log (call this manually before starting)
   */
  logGameStart(dealer: Player): void {
    this.logs.push('═══════════════════════════════════════');
    this.logs.push('         BELOTE GAME LOG');
    this.logs.push('═══════════════════════════════════════');
    this.logs.push(`Started: ${new Date().toISOString()}`);
    this.logs.push(`Dealer: ${getPlayerName(dealer)}`);
    this.logs.push('');
    this.gameStarted = true;
  }

  /**
   * Hook: Called when a bid is made
   */
  onBidMade(params: BidMadeParams): void {
    // Log bidding phase header on first bid
    if (!this.biddingStarted) {
      this.logs.push('━━━ BIDDING PHASE ━━━');
      this.logs.push('');
      this.biddingStarted = true;
    }

    // Log the bid
    const { player, bid } = params;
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

    // Log bidding result if complete
    if (params.biddingComplete) {
      this.logs.push('');
      if (params.contract) {
        this.logs.push(`Result: ${params.contract.gameMode} (taken by ${getPlayerName(params.contract.taker)})`);
        this.logs.push(`Multiplier: ${params.contract.multiplier}`);
      } else {
        this.logs.push('Result: No one took');
      }
      this.logs.push('');
    }
  }

  /**
   * Hook: Called when a card is played
   */
  onCardPlayed(params: CardPlayedParams): void {
    // Log playing phase header on first card
    if (!this.playingStarted) {
      this.logs.push('━━━ PLAYING PHASE ━━━');
      this.logs.push('');
      this.playingStarted = true;
    }

    // Log the card play
    const { player, card, hand, declarations } = params;
    const handStr = hand.map(formatCard).join(' ');
    const cardStr = formatCard(card);

    let line = `${getPlayerName(player)} - [${handStr}] - Played: ${cardStr}`;

    if (declarations && declarations.length > 0) {
      const declStr = declarations
        .map((d) => `${d.type}(${d.points}pts)`)
        .join(', ');
      line += ` - Declared: ${declStr}`;
    }

    this.logs.push(line);

    // Log trick result if complete
    if (params.trickComplete && params.trick) {
      this.logs.push(`  → Trick ${params.trick.number} won by ${getPlayerName(params.trick.winner)} (${params.trick.points} points)`);
      this.logs.push('');
    }

    // Log round result if complete
    if (params.roundComplete && params.roundResult) {
      this.logRoundResult(params.roundResult);
    }
  }

  /**
   * Log round result (called from onCardPlayed hook)
   */
  private logRoundResult(roundResult: CardPlayedParams['roundResult']): void {
    if (!roundResult) return;
    this.logs.push('━━━ ROUND RESULT ━━━');
    this.logs.push('');

    // Get declarations from round result
    const { declarationCompetition } = roundResult;
    const { nsDeclarations, ewDeclarations, sequenceWinner, carreWinner } = declarationCompetition;

    // Log all declarations
    const hasDeclarations = nsDeclarations.length > 0 || ewDeclarations.length > 0;

    if (hasDeclarations) {
      this.logs.push('Declarations:');

      // Team North-South
      if (nsDeclarations.length > 0) {
        this.logs.push('  Team North-South:');
        nsDeclarations.forEach((decl) => {
          const cardsStr = decl.cards.map(formatCard).join(' ');
          // We don't have player info in declarations, so just list them
          this.logs.push(`    ${decl.type} (${decl.points}pts) - [${cardsStr}]`);
        });
      }

      // Team East-West
      if (ewDeclarations.length > 0) {
        this.logs.push('  Team East-West:');
        ewDeclarations.forEach((decl) => {
          const cardsStr = decl.cards.map(formatCard).join(' ');
          this.logs.push(`    ${decl.type} (${decl.points}pts) - [${cardsStr}]`);
        });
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
    const totalBelotes = roundResult.beloteCount[Team.NORTH_SOUTH] + roundResult.beloteCount[Team.EAST_WEST];
    if (totalBelotes > 0) {
      this.logs.push('Belote Announcements:');
      if (roundResult.beloteCount[Team.NORTH_SOUTH] > 0) {
        this.logs.push(`  Team North-South: ${roundResult.beloteCount[Team.NORTH_SOUTH]} Belote(s) (${roundResult.beloteCount[Team.NORTH_SOUTH] * 20}pts)`);
      }
      if (roundResult.beloteCount[Team.EAST_WEST] > 0) {
        this.logs.push(`  Team East-West: ${roundResult.beloteCount[Team.EAST_WEST]} Belote(s) (${roundResult.beloteCount[Team.EAST_WEST] * 20}pts)`);
      }
      this.logs.push('');
    }

    this.logs.push(`Round Scores:`);
    this.logs.push(`  Team North-South: ${roundResult.roundScores[Team.NORTH_SOUTH]} points`);
    this.logs.push(`  Team East-West: ${roundResult.roundScores[Team.EAST_WEST]} points`);
    this.logs.push('');
    this.logs.push(`Game Scores:`);
    this.logs.push(`  Team North-South: ${roundResult.gameScores[Team.NORTH_SOUTH]} points`);
    this.logs.push(`  Team East-West: ${roundResult.gameScores[Team.EAST_WEST]} points`);
    this.logs.push('');
  }

  /**
   * End the game log (call this manually after game ends)
   */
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

