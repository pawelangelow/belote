import { Card, Suit, Player, Rank, GameMode } from './types';
import { cardsEqual, compareCards, isTrumpCard, gameModeToSuit, getTrickWinner } from './deck';
import { areTeammates } from './player-utils';

/**
 * Validates if a card can be legally played
 */
export function isValidPlay(
  card: Card,
  hand: Card[],
  currentTrick: Array<{ player: Player; card: Card }>,
  gameMode: GameMode,
  currentPlayer?: Player
): { valid: boolean; reason?: string } {
  // Check if player has the card
  if (!hand.some((c) => cardsEqual(c, card))) {
    return { valid: false, reason: 'Card not in hand' };
  }

  // First card of trick - any card is valid
  if (currentTrick.length === 0) {
    return { valid: true };
  }

  const leadCard = currentTrick[0].card;
  const leadSuit = leadCard.suit;
  const hasLeadSuit = hand.some((c) => c.suit === leadSuit);

  // Must follow suit if possible
  if (card.suit !== leadSuit && hasLeadSuit) {
    return { valid: false, reason: 'Must follow suit' };
  }

  // If following suit, check if we need to play higher (only for trump suits)
  if (card.suit === leadSuit) {
    const leadCardIsTrump = isTrumpCard(leadCard, gameMode);

    // For non-trump suits (including NO_TRUMPS mode): no requirement to play higher
    if (!leadCardIsTrump) {
      return { valid: true };
    }

    // For trump suits (including ALL_TRUMPS mode): must play higher if you have it
    // Find the highest trump card in the trick so far
    const highestTrumpInTrick = currentTrick.reduce(
      (highest, play) => {
        if (!highest) return play.card;
        return compareCards({ card1: play.card, card2: highest, gameMode, leadSuit }) > 0
          ? play.card
          : highest;
      },
      null as Card | null
    );

    if (highestTrumpInTrick) {
      // Check if player has a higher trump of the same suit
      const hasHigherTrump = hand.some(
        (c) =>
          c.suit === leadSuit &&
          compareCards({ card1: c, card2: highestTrumpInTrick, gameMode, leadSuit }) > 0
      );

      if (
        hasHigherTrump &&
        compareCards({ card1: card, card2: highestTrumpInTrick, gameMode, leadSuit }) <= 0
      ) {
        return { valid: false, reason: 'Must play higher trump if possible' };
      }
    }

    return { valid: true };
  }

  // Can't follow suit - now we need to check trump requirements
  // (This applies to suit-based modes only, not NO_TRUMPS or ALL_TRUMPS)
  if (gameMode === GameMode.NO_TRUMPS || gameMode === GameMode.ALL_TRUMPS) {
    // In NO_TRUMPS: no trump requirement
    // In ALL_TRUMPS: we already handled "must follow suit" above
    return { valid: true };
  }

  // In suit-based modes (CLUBS, DIAMONDS, HEARTS, SPADES):
  // If can't follow suit, must play trump if you have it
  // UNLESS your partner is currently winning the trick
  const hasTrump = hand.some((c) => isTrumpCard(c, gameMode));
  const cardIsTrump = isTrumpCard(card, gameMode);

  // Check if partner is currently winning the trick
  let partnerIsWinning = false;
  if (currentPlayer !== undefined && currentTrick.length > 0) {
    const currentWinner = getTrickWinner(currentTrick, gameMode);
    partnerIsWinning = areTeammates(currentPlayer, currentWinner);
  }

  if (hasTrump && !cardIsTrump && !partnerIsWinning) {
    return { valid: false, reason: 'Must play trump if you cannot follow suit' };
  }

  // If playing trump, check if we need to overtrump
  if (cardIsTrump) {
    // Find the highest trump in the trick so far
    const trumpsInTrick = currentTrick
      .map((play) => play.card)
      .filter((c) => isTrumpCard(c, gameMode));

    if (trumpsInTrick.length > 0) {
      // There's already trump in the trick - must play higher if possible
      const highestTrumpInTrick = trumpsInTrick.reduce((highest, c) => {
        return compareCards({ card1: c, card2: highest, gameMode, leadSuit }) > 0 ? c : highest;
      });

      const trumpsInHand = hand.filter((c) => isTrumpCard(c, gameMode));
      const hasHigherTrump = trumpsInHand.some((c) =>
        compareCards({ card1: c, card2: highestTrumpInTrick, gameMode, leadSuit }) > 0
      );

      if (
        hasHigherTrump &&
        compareCards({ card1: card, card2: highestTrumpInTrick, gameMode, leadSuit }) <= 0
      ) {
        return { valid: false, reason: 'Must play higher trump if possible' };
      }
    }
  }

  return { valid: true };
}

/**
 * Gets all valid cards that can be played from a hand
 */
export function getValidPlays(
  hand: Card[],
  currentTrick: Array<{ player: Player; card: Card }>,
  gameMode: GameMode,
  currentPlayer?: Player
): Card[] {
  return hand.filter((card) => isValidPlay(card, hand, currentTrick, gameMode, currentPlayer).valid);
}

/**
 * Validates if a Belote announcement can be made
 * Returns whether the announcement is valid and the reason if not
 */
export function validateBeloteAnnouncement(
  card: Card,
  hand: Card[],
  gameMode: GameMode,
  currentTrick: Array<{ player: Player; card: Card }>
): { valid: boolean; reason?: string } {
  // Cannot announce in No Trumps mode
  if (gameMode === GameMode.NO_TRUMPS) {
    return { valid: false, reason: 'Cannot announce Belote in No Trumps mode (no trump suit)' };
  }

  // Check if the card being played is K or Q
  if (card.rank !== Rank.KING && card.rank !== Rank.QUEEN) {
    return { valid: false, reason: 'Can only announce Belote when playing King or Queen' };
  }

  // Validate based on game mode
  if (gameMode === GameMode.ALL_TRUMPS) {
    // In All Trumps: Can announce Belote for any suit, but must be on a trick where that suit is led
    const isFirstCard = currentTrick.length === 0;
    const ledSuit = isFirstCard ? card.suit : currentTrick[0].card.suit;

    if (card.suit !== ledSuit) {
      return {
        valid: false,
        reason: 'In All Trumps, can only announce Belote when playing K/Q of the led suit',
      };
    }

    // Check if player has both K and Q of this suit
    const hasKing = hand.some((c) => c.suit === card.suit && c.rank === Rank.KING) || card.rank === Rank.KING;
    const hasQueen = hand.some((c) => c.suit === card.suit && c.rank === Rank.QUEEN) || card.rank === Rank.QUEEN;

    if (!hasKing || !hasQueen) {
      return { valid: false, reason: `Must have both King and Queen of ${card.suit} to announce Belote` };
    }
  } else {
    // In suit-based modes: The trump suit is the game mode
    const trumpSuit = gameModeToSuit(gameMode);
    if (trumpSuit === null) {
      return { valid: false, reason: 'Invalid game mode for Belote announcement' };
    }

    if (card.suit !== trumpSuit) {
      return {
        valid: false,
        reason: `Can only announce Belote when playing King or Queen of trump suit (${trumpSuit})`,
      };
    }

    // Check if player has both K and Q of trump
    const hasKing = hand.some((c) => c.suit === trumpSuit && c.rank === Rank.KING) || card.rank === Rank.KING;
    const hasQueen = hand.some((c) => c.suit === trumpSuit && c.rank === Rank.QUEEN) || card.rank === Rank.QUEEN;

    if (!hasKing || !hasQueen) {
      return {
        valid: false,
        reason: `Must have both King and Queen of trump suit (${trumpSuit}) to announce Belote`,
      };
    }
  }

  return { valid: true };
}

/**
 * Checks if a player can announce Belote with a given card
 * Simpler version that just returns true/false
 */
export function canAnnounceBelote(
  card: Card,
  hand: Card[],
  gameMode: GameMode,
  currentTrick: Array<{ player: Player; card: Card }>
): boolean {
  return validateBeloteAnnouncement(card, hand, gameMode, currentTrick).valid;
}
