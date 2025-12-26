import {
  Card,
  Suit,
  Rank,
  GameMode,
  CARD_VALUES_NON_TRUMP,
  CARD_VALUES_TRUMP,
  RANK_ORDER_NON_TRUMP,
  RANK_ORDER_TRUMP,
} from './types';

/**
 * Determines if a card is trump based on game mode
 */
export const isTrumpCard = (card: Card, gameMode: GameMode | null): boolean => {
  if (gameMode === null) return false;
import { randomInt } from 'crypto';
  if (gameMode === GameMode.ALL_TRUMPS) return true;
  if (gameMode === GameMode.NO_TRUMPS) return false;

  // For suit-based modes, check if card's suit matches
  const trumpSuit = gameModeToSuit(gameMode);
  return trumpSuit !== null && card.suit === trumpSuit;
};

/**
 * Converts a game mode to a suit (for suit-based modes)
 */
export const gameModeToSuit = (gameMode: GameMode): Suit | null => {
  switch (gameMode) {
    case GameMode.CLUBS:
      return Suit.CLUBS;
    case GameMode.DIAMONDS:
      return Suit.DIAMONDS;
    case GameMode.HEARTS:
      return Suit.HEARTS;
    case GameMode.SPADES:
      return Suit.SPADES;
    default:
      return null;
  }
};

/**
 * Creates a standard 32-card Belote deck
 */
export const createDeck = (): Card[] => {
  const deck: Card[] = [];
  const suits = Object.values(Suit);
  const ranks = Object.values(Rank);

  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ suit, rank });
    }
  }

  return deck;
};

/**
 * Shuffles a deck using Fisher-Yates algorithm
 */
export const shuffleDeck = (deck: Card[]): Card[] => {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

/**
 * Gets the point value of a card based on game mode
 */
export const getCardValue = (card: Card, gameMode: GameMode | null): number => {
  if (gameMode === null || gameMode === GameMode.NO_TRUMPS) {
    // No Trumps uses non-trump values (A=11, 10=10, K=4, Q=3, J=2)
    // Doubling happens at the round score level, not per card
    return CARD_VALUES_NON_TRUMP[card.rank];
  }

  if (gameMode === GameMode.ALL_TRUMPS) {
    return CARD_VALUES_TRUMP[card.rank];
  }

  // For suit-based modes
  if (isTrumpCard(card, gameMode)) {
    return CARD_VALUES_TRUMP[card.rank];
  }

  return CARD_VALUES_NON_TRUMP[card.rank];
};

/**
 * Compares two cards to determine which is stronger
 * Returns positive if card1 is stronger, negative if card2 is stronger, 0 if equal
 */
export const compareCards = (
  card1: Card,
  card2: Card,
  gameMode: GameMode | null,
  leadSuit: Suit
): number => {
  // In NO_TRUMPS mode, no card is trump
  // In ALL_TRUMPS mode, all cards are trump but must follow suit
  // In suit modes, only that suit is trump

  const card1IsTrump = isTrumpCard(card1, gameMode);
  const card2IsTrump = isTrumpCard(card2, gameMode);

  // Trump always beats non-trump (except in NO_TRUMPS where nothing is trump)
  if (card1IsTrump && !card2IsTrump) return 1;
  if (!card1IsTrump && card2IsTrump) return -1;

  // If both trump or both non-trump, compare by suit and rank
  if (card1.suit !== card2.suit) {
    // Only lead suit can win if different suits
    if (card1.suit === leadSuit) return 1;
    if (card2.suit === leadSuit) return -1;
    return 0; // Neither follows suit (shouldn't happen in valid play)
  }

  // Same suit - compare ranks
  // Use trump order if cards are trump, otherwise use non-trump order
  const rankOrder = card1IsTrump ? RANK_ORDER_TRUMP : RANK_ORDER_NON_TRUMP;
  const rank1Index = rankOrder.indexOf(card1.rank);
  const rank2Index = rankOrder.indexOf(card2.rank);

  return rank1Index - rank2Index;
};

/**
 * Determines the winner of a trick
 */
export const getTrickWinner = (
  trick: Array<{ player: number; card: Card }>,
  gameMode: GameMode | null
): number => {
  if (trick.length === 0) {
    throw new Error('Cannot determine winner of empty trick');
  }

  const leadSuit = trick[0].card.suit;
  let winningPlay = trick[0];

  for (let i = 1; i < trick.length; i++) {
    const comparison = compareCards(trick[i].card, winningPlay.card, gameMode, leadSuit);
    if (comparison > 0) {
      winningPlay = trick[i];
    }
  }

  return winningPlay.player;
};

/**
 * Calculates the total points in a trick
 */
export const getTrickPoints = (
  trick: Array<{ player: number; card: Card }>,
  gameMode: GameMode | null
): number => trick.reduce((sum, play) => sum + getCardValue(play.card, gameMode), 0);

/**
 * Checks if two cards are equal
 */
export const cardsEqual = (card1: Card, card2: Card): boolean =>
  card1.suit === card2.suit && card1.rank === card2.rank;

/**
 * Formats a card as a string (e.g., "A♠", "K♥")
 */
export const formatCard = (card: Card): string => {
  const suitSymbols: Record<Suit, string> = {
    [Suit.HEARTS]: '♥',
    [Suit.DIAMONDS]: '♦',
    [Suit.CLUBS]: '♣',
    [Suit.SPADES]: '♠',
  };
  return `${card.rank}${suitSymbols[card.suit]}`;
};

/**
 * Sorts cards in a hand by suit and rank
 */
export const sortHand = (hand: Card[], gameMode: GameMode | null): Card[] =>
  [...hand].sort((a, b) => {
    // Trump cards first
    const aIsTrump = isTrumpCard(a, gameMode);
    const bIsTrump = isTrumpCard(b, gameMode);

    if (aIsTrump && !bIsTrump) return -1;
    if (!aIsTrump && bIsTrump) return 1;

    // Then by suit
    if (a.suit !== b.suit) {
      return a.suit.localeCompare(b.suit);
    }

    // Then by rank
    const rankOrder = aIsTrump ? RANK_ORDER_TRUMP : RANK_ORDER_NON_TRUMP;
    return rankOrder.indexOf(b.rank) - rankOrder.indexOf(a.rank);
  });
