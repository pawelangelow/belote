import fs from 'fs';
import path from 'path';
import {
  Player,
  Team,
  GameHooks,
  BidMadeParams,
  CardPlayedParams,
  BidActionType,
  formatCard,
} from '@belote/engine';

/**
 * Logger for tournament matches
 *
 * Implements GameHooks to capture detailed round information.
 * Logs individual rounds within matches, match results, and tournament results.
 */
export class TournamentLogger implements GameHooks {
  private logs: string[] = [];
  private logFilePath: string;
  private currentMatchNumber: number = 0;
  private currentRoundNumber: number = 0;
  private biddingStarted: boolean = false;
  private playingStarted: boolean = false;

  constructor(logDir: string = './tournament-logs') {
    // Create logs directory if it doesn't exist
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    // Create log file with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.logFilePath = path.join(logDir, `tournament-${timestamp}.txt`);
  }

  /**
   * Start logging a tournament
   */
  logTournamentStart(matchCount: number, targetScore: number): void {
    this.logs.push('═══════════════════════════════════════════════════════');
    this.logs.push('                  BELOTE TOURNAMENT LOG');
    this.logs.push('═══════════════════════════════════════════════════════');
    this.logs.push(`Started: ${new Date().toISOString()}`);
    this.logs.push(`Matches: ${matchCount}`);
    this.logs.push(`Target Score per Match: ${targetScore}`);
    this.logs.push('');
  }

  /**
   * Start logging a match
   */
  logMatchStart(matchNumber: number, dealer: Player): void {
    this.currentMatchNumber = matchNumber;
    this.currentRoundNumber = 0;
    
    this.logs.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    this.logs.push(`MATCH ${matchNumber}`);
    this.logs.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    this.logs.push(`Starting Dealer: ${this.getPlayerName(dealer)}`);
    this.logs.push('');
  }

  /**
   * Start logging a round within a match
   */
  logRoundStart(roundNumber: number, dealer: Player): TournamentLogger {
    this.currentRoundNumber = roundNumber;
    this.biddingStarted = false;
    this.playingStarted = false;

    this.logs.push(`--- Round ${roundNumber} (Dealer: ${this.getPlayerName(dealer)}) ---`);
    this.logs.push('');

    return this;
  }

  /**
   * Hook: Called when a bid is made
   */
  onBidMade(params: BidMadeParams): void {
    // Log bidding phase header on first bid
    if (!this.biddingStarted) {
      this.logs.push('Bidding:');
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
    this.logs.push(`  ${this.getPlayerName(player)}: ${bidText}`);

    // Log bidding result if complete
    if (params.biddingComplete) {
      if (params.contract) {
        this.logs.push(`  Contract: ${params.contract.gameMode} (${this.getPlayerName(params.contract.taker)}) x${params.contract.multiplier}`);
      } else {
        this.logs.push('  Result: No contract');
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
      this.logs.push('Playing:');
      this.playingStarted = true;
    }

    // Log declarations on first trick
    if (params.declarations && params.declarations.length > 0) {
      this.logs.push(`  ${this.getPlayerName(params.player)} announces:`);
      for (const decl of params.declarations) {
        const cards = decl.cards.map(c => formatCard(c)).join(' ');
        this.logs.push(`    ${decl.type}: [${cards}] (${decl.points}pts)`);
      }
    }

    // Log trick completion
    if (params.trickComplete && params.trick) {
      const cards = params.trick.cards.map(c => formatCard(c.card)).join(' ');
      this.logs.push(`  Trick ${params.trick.number}: [${cards}] → ${this.getPlayerName(params.trick.winner)} (${params.trick.points}pts)`);
    }

    // Log round result with announcements
    if (params.roundComplete && params.roundResult) {
      const result = params.roundResult;

      // Log declaration competition results
      if (result.declarationCompetition) {
        const comp = result.declarationCompetition;

        // Show which team won sequences
        if (comp.sequenceWinner !== null) {
          const winnerName = comp.sequenceWinner === 0 ? 'NS' : 'EW';
          const winnerDecls = comp.sequenceWinner === 0 ? comp.nsDeclarations : comp.ewDeclarations;
          const sequences = winnerDecls.filter(d =>
            d.type === 'TIERCE' || d.type === 'QUARTE' || d.type === 'QUINTE'
          );
          if (sequences.length > 0) {
            this.logs.push(`  Sequences won by ${winnerName}:`);
            for (const seq of sequences) {
              const cards = seq.cards.map(c => formatCard(c)).join(' ');
              this.logs.push(`    ${seq.type}: [${cards}] (${seq.points}pts)`);
            }
          }
        }

        // Show which team won carrés
        if (comp.carreWinner !== null) {
          const winnerName = comp.carreWinner === 0 ? 'NS' : 'EW';
          const winnerDecls = comp.carreWinner === 0 ? comp.nsDeclarations : comp.ewDeclarations;
          const carres = winnerDecls.filter(d => d.type === 'CARRE');
          if (carres.length > 0) {
            this.logs.push(`  Carrés won by ${winnerName}:`);
            for (const carre of carres) {
              const cards = carre.cards.map(c => formatCard(c)).join(' ');
              this.logs.push(`    ${carre.type}: [${cards}] (${carre.points}pts)`);
            }
          }
        }
      }

      // Log Belote announcements
      if (result.beloteCount[0] > 0 || result.beloteCount[1] > 0) {
        this.logs.push(`  Belote announcements:`);
        if (result.beloteCount[0] > 0) {
          this.logs.push(`    NS: ${result.beloteCount[0]} × 20pts = ${result.beloteCount[0] * 20}pts`);
        }
        if (result.beloteCount[1] > 0) {
          this.logs.push(`    EW: ${result.beloteCount[1]} × 20pts = ${result.beloteCount[1] * 20}pts`);
        }
      }
    }
  }

  /**
   * Log round completion
   */
  logRoundEnd(
    roundScores: Record<Team, number>,
    matchScores: Record<Team, number>,
    wasCapot: boolean,
    wasHanging: boolean
  ): void {
    let status = '';
    if (wasCapot) status = ' [CAPOT]';
    else if (wasHanging) status = ' [HANGING]';

    this.logs.push(`Result${status}:`);
    this.logs.push(`  Round Points: NS ${roundScores[Team.NORTH_SOUTH]} - EW ${roundScores[Team.EAST_WEST]}`);
    this.logs.push(`  Match Score:  NS ${matchScores[Team.NORTH_SOUTH]} - EW ${matchScores[Team.EAST_WEST]}`);
    this.logs.push('');
  }

  /**
   * Log match completion
   */
  logMatchEnd(
    winner: Team,
    finalScores: Record<Team, number>,
    rounds: number
  ): void {
    const winnerName = winner === Team.NORTH_SOUTH ? 'North-South' : 'East-West';
    
    this.logs.push(`Match ${this.currentMatchNumber} Winner: Team ${winnerName}`);
    this.logs.push(`Final Score: NS ${finalScores[Team.NORTH_SOUTH]} - EW ${finalScores[Team.EAST_WEST]}`);
    this.logs.push(`Rounds Played: ${rounds}`);
    this.logs.push('');
  }

  /**
   * Log tournament completion
   */
  logTournamentEnd(
    winner: Team,
    matchesWon: Record<Team, number>,
    totalPoints: Record<Team, number>
  ): void {
    const winnerName = winner === Team.NORTH_SOUTH ? 'North-South' : 'East-West';
    
    this.logs.push('═══════════════════════════════════════════════════════');
    this.logs.push('                  TOURNAMENT RESULT');
    this.logs.push('═══════════════════════════════════════════════════════');
    this.logs.push(`Winner: Team ${winnerName}`);
    this.logs.push('');
    this.logs.push('Matches Won:');
    this.logs.push(`  Team North-South: ${matchesWon[Team.NORTH_SOUTH]}`);
    this.logs.push(`  Team East-West:   ${matchesWon[Team.EAST_WEST]}`);
    this.logs.push('');
    this.logs.push('Total Points:');
    this.logs.push(`  Team North-South: ${totalPoints[Team.NORTH_SOUTH]}`);
    this.logs.push(`  Team East-West:   ${totalPoints[Team.EAST_WEST]}`);
    this.logs.push('');
    this.logs.push(`Ended: ${new Date().toISOString()}`);
    this.logs.push('═══════════════════════════════════════════════════════');
  }

  /**
   * Save the tournament log to disk
   */
  save(): void {
    fs.writeFileSync(this.logFilePath, this.logs.join('\n'), 'utf-8');
    console.log(`\n📝 Tournament log saved to: ${this.logFilePath}\n`);
  }

  /**
   * Get the path to the log file
   */
  getLogPath(): string {
    return this.logFilePath;
  }

  private getPlayerName(player: Player): string {
    const names: Record<Player, string> = {
      [Player.SOUTH]: 'South',
      [Player.WEST]: 'West',
      [Player.NORTH]: 'North',
      [Player.EAST]: 'East',
    };
    return names[player];
  }
}

