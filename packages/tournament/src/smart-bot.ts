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
  findAllDeclarations,
  canMakeDeclarations,
  canAnnounceBelote,
  Player,
} from '@belote/engine';
import { Bot } from './types';

/**
 * Smarter bot that makes declarations and announces Belote
 * Still uses random bidding and card playing, but will:
 * - Make all valid declarations during first trick
 * - Announce Belote when playing K or Q of trump
 */
export class SmartBot implements Bot {
  constructor(public name: string) {}

  // Lifecycle hooks (no-op for SmartBot)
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
   * Store the last played card so we can check for Belote announcement
   */
  private lastPlayedCard: Card | null = null;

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
    this.lastPlayedCard = validPlays[randomIndex];
    return this.lastPlayedCard;
  }

  /**
   * Make all valid declarations, resolving conflicts
   *
   * Strategy: If a card appears in multiple declarations, choose the one with higher points
   * - Carré of Jacks (200pts) > Carré of 9s (150pts) > Carré of A/10/K/Q (100pts) > Quinte (100pts) > Quarte (50pts) > Tierce (20pts)
   */
  makeDeclarations(view: PlayerView): Declaration[] {
    // Check if we can make declarations
    if (!view.gameMode) {
      return [];
    }

    const canDeclare = canMakeDeclarations(view.completedTricks.length, view.gameMode);
    if (!canDeclare.valid) {
      return [];
    }

    // Find all possible declarations in hand
    const allDeclarations = findAllDeclarations(view.hand);

    // Remove overlapping declarations by choosing higher-value ones
    return this.resolveDeclarationConflicts(allDeclarations);
  }

  /**
   * Resolve conflicts when cards appear in multiple declarations
   * Choose declarations with higher points, avoiding card reuse
   */
  private resolveDeclarationConflicts(declarations: Declaration[]): Declaration[] {
    if (declarations.length === 0) {
      return [];
    }

    // Sort by points (descending) - higher value declarations first
    const sorted = [...declarations].sort((a, b) => b.points - a.points);

    const selected: Declaration[] = [];
    const usedCards = new Set<string>();

    for (const decl of sorted) {
      // Check if any card in this declaration is already used
      const hasConflict = decl.cards.some(card => {
        const key = `${card.suit}-${card.rank}`;
        return usedCards.has(key);
      });

      if (!hasConflict) {
        // No conflict - add this declaration
        selected.push(decl);

        // Mark all cards as used
        for (const card of decl.cards) {
          const key = `${card.suit}-${card.rank}`;
          usedCards.add(key);
        }
      }
    }

    return selected;
  }

  /**
   * Announce Belote when playing K or Q of trump
   * This is called AFTER playCard, so we can check the last played card
   */
  announceBelote(view: PlayerView): boolean {
    if (!this.lastPlayedCard || !view.gameMode) {
      return false;
    }

    // Check if we can announce Belote with the card we just played
    return canAnnounceBelote(
      this.lastPlayedCard,
      view.hand,
      view.gameMode,
      view.currentTrick
    );
  }
}

