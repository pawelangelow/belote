import {
  Card,
  BidAction,
  Declaration,
  PlayerView,
  BidActionType,
  GameMode,
  getValidPlays,
  getAvailableGameModes,
  getValidBidActionTypes,
  BiddingState,
  Player,
} from '@belote/engine';
import { Bot } from './types';

/**
 * Simple bot that makes random valid decisions
 */
export class RandomBot implements Bot {
  constructor(public name: string) {}

  // Lifecycle hooks (no-op for RandomBot)
  onGameStart(_dealer: Player): void {
    // No-op
  }

  onGameEnd(_winner: number, _scores: Record<number, number>): void {
    // No-op
  }

  onRoundStart(_roundNumber: number, _dealer: Player): void {
    // No-op
  }

  onRoundEnd(_roundScores: Record<number, number>, _totalScores: Record<number, number>): void {
    // No-op
  }

  onBidStart(): void {
    // No-op
  }

  onBidEnd(_gameMode: string | null, _taker: Player | null): void {
    // No-op
  }

  /**
   * Make a random bid decision
   * Passes 70% of the time, bids randomly 30% of the time
   */
  makeBid(view: PlayerView): BidAction {
    // Create a minimal bidding state from the view
    const biddingState: BiddingState = {
      bids: view.bids,
      currentPlayer: view.currentPlayer,
      dealer: view.dealer,
      consecutivePassCount: 0, // Not needed for validation
      gameMode: view.gameMode,
      bidMultiplier: view.bidMultiplier,
      taker: view.taker,
      isComplete: false,
    };

    // Get valid action types
    const validActions = getValidBidActionTypes(view.player, biddingState);

    // Simple strategy: pass most of the time, occasionally bid
    if (Math.random() < 0.7 || validActions.length === 1) {
      return { type: BidActionType.PASS };
    }

    // Randomly choose from valid actions (excluding PASS)
    const nonPassActions = validActions.filter(a => a !== BidActionType.PASS);
    if (nonPassActions.length === 0) {
      return { type: BidActionType.PASS };
    }

    const randomAction = nonPassActions[Math.floor(Math.random() * nonPassActions.length)];

    if (randomAction === BidActionType.BID) {
      // Get available modes and pick one randomly
      const availableModes = getAvailableGameModes(biddingState);
      if (availableModes.length === 0) {
        return { type: BidActionType.PASS };
      }
      const randomMode = availableModes[Math.floor(Math.random() * availableModes.length)];
      return { type: BidActionType.BID, mode: randomMode };
    }

    if (randomAction === BidActionType.COUNTER) {
      return { type: BidActionType.COUNTER };
    }

    if (randomAction === BidActionType.RECONTRE) {
      return { type: BidActionType.RECONTRE };
    }

    return { type: BidActionType.PASS };
  }

  /**
   * Play a random valid card
   */
  playCard(view: PlayerView): Card {
    const validPlays = getValidPlays(
      view.hand,
      view.currentTrick,
      view.gameMode!,
      view.player
    );

    if (validPlays.length === 0) {
      throw new Error('No valid plays available');
    }

    // Pick a random valid card
    const randomIndex = Math.floor(Math.random() * validPlays.length);
    return validPlays[randomIndex];
  }

  /**
   * Don't make any declarations (for simplicity)
   */
  makeDeclarations(view: PlayerView): Declaration[] {
    return [];
  }

  /**
   * Don't announce Belote (for simplicity - would need to check if valid)
   */
  announceBelote(view: PlayerView): boolean {
    return false;
  }
}

