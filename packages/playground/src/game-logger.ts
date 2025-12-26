import fs from 'fs';
import path from 'path';
import {
  GameState,
  Player,
  Card,
  BidAction,
  BidActionType,
  Declaration,
  formatCard,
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

