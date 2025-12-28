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
   * Make all valid declarations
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
    
    return allDeclarations;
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

