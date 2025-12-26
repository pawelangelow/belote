import {
  createDeck,
  shuffleDeck,
  getCardValue,
  compareCards,
  isTrumpCard,
  formatCard,
  sortHand,
} from './deck';
import { Suit, Rank, GameMode, Card } from './types';

describe('deck', () => {
  describe('createDeck', () => {
    it('should create a deck of 32 cards', () => {
      const deck = createDeck();
      expect(deck).toHaveLength(32);
    });

    it('should have 8 cards of each suit', () => {
      const deck = createDeck();
      const suits = [Suit.CLUBS, Suit.DIAMONDS, Suit.HEARTS, Suit.SPADES];

      suits.forEach((suit) => {
        const cardsOfSuit = deck.filter((card) => card.suit === suit);
        expect(cardsOfSuit).toHaveLength(8);
      });
    });

    it('should have all ranks from 7 to Ace', () => {
      const deck = createDeck();
      const ranks = [
        Rank.SEVEN,
        Rank.EIGHT,
        Rank.NINE,
        Rank.TEN,
        Rank.JACK,
        Rank.QUEEN,
        Rank.KING,
        Rank.ACE,
      ];

      ranks.forEach((rank) => {
        const cardsOfRank = deck.filter((card) => card.rank === rank);
        expect(cardsOfRank).toHaveLength(4);
      });
    });
  });

  describe('shuffleDeck', () => {
    it('should return a deck of the same length', () => {
      const deck = createDeck();
      const shuffled = shuffleDeck(deck);
      expect(shuffled).toHaveLength(32);
    });

    it('should contain the same cards', () => {
      const deck = createDeck();
      const shuffled = shuffleDeck(deck);

      // Check that all original cards are in shuffled deck
      deck.forEach((card) => {
        const found = shuffled.find(
          (c) => c.suit === card.suit && c.rank === card.rank
        );
        expect(found).toBeDefined();
      });
    });

    it('should not modify the original deck', () => {
      const deck = createDeck();
      const original = [...deck];
      shuffleDeck(deck);

      expect(deck).toEqual(original);
    });
  });

  describe('isTrumpCard', () => {
    it('should return true for trump suit cards in suit-based modes', () => {
      const card: Card = { suit: Suit.SPADES, rank: Rank.SEVEN };
      expect(isTrumpCard(card, GameMode.SPADES)).toBe(true);
    });

    it('should return false for non-trump suit cards', () => {
      const card: Card = { suit: Suit.HEARTS, rank: Rank.ACE };
      expect(isTrumpCard(card, GameMode.SPADES)).toBe(false);
    });

    it('should return true for all cards in All Trumps mode', () => {
      const card: Card = { suit: Suit.HEARTS, rank: Rank.SEVEN };
      expect(isTrumpCard(card, GameMode.ALL_TRUMPS)).toBe(true);
    });

    it('should return false for all cards in No Trumps mode', () => {
      const card: Card = { suit: Suit.SPADES, rank: Rank.ACE };
      expect(isTrumpCard(card, GameMode.NO_TRUMPS)).toBe(false);
    });

    it('should return false when gameMode is null', () => {
      const card: Card = { suit: Suit.SPADES, rank: Rank.ACE };
      expect(isTrumpCard(card, null)).toBe(false);
    });
  });

  describe('getCardValue', () => {
    describe('trump cards', () => {
      it('should return trump values for trump suit', () => {
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.JACK }, GameMode.SPADES)
        ).toBe(20);
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.NINE }, GameMode.SPADES)
        ).toBe(14);
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.ACE }, GameMode.SPADES)
        ).toBe(11);
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.TEN }, GameMode.SPADES)
        ).toBe(10);
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.KING }, GameMode.SPADES)
        ).toBe(4);
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.QUEEN }, GameMode.SPADES)
        ).toBe(3);
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.EIGHT }, GameMode.SPADES)
        ).toBe(0);
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.SEVEN }, GameMode.SPADES)
        ).toBe(0);
      });

      it('should return trump values for All Trumps mode', () => {
        expect(
          getCardValue({ suit: Suit.HEARTS, rank: Rank.JACK }, GameMode.ALL_TRUMPS)
        ).toBe(20);
        expect(
          getCardValue({ suit: Suit.CLUBS, rank: Rank.NINE }, GameMode.ALL_TRUMPS)
        ).toBe(14);
      });
    });

    describe('non-trump cards', () => {
      it('should return non-trump values for non-trump suits', () => {
        expect(
          getCardValue({ suit: Suit.HEARTS, rank: Rank.ACE }, GameMode.SPADES)
        ).toBe(11);
        expect(
          getCardValue({ suit: Suit.HEARTS, rank: Rank.TEN }, GameMode.SPADES)
        ).toBe(10);
        expect(
          getCardValue({ suit: Suit.HEARTS, rank: Rank.KING }, GameMode.SPADES)
        ).toBe(4);
        expect(
          getCardValue({ suit: Suit.HEARTS, rank: Rank.QUEEN }, GameMode.SPADES)
        ).toBe(3);
        expect(
          getCardValue({ suit: Suit.HEARTS, rank: Rank.JACK }, GameMode.SPADES)
        ).toBe(2);
        expect(
          getCardValue({ suit: Suit.HEARTS, rank: Rank.NINE }, GameMode.SPADES)
        ).toBe(0);
        expect(
          getCardValue({ suit: Suit.HEARTS, rank: Rank.EIGHT }, GameMode.SPADES)
        ).toBe(0);
        expect(
          getCardValue({ suit: Suit.HEARTS, rank: Rank.SEVEN }, GameMode.SPADES)
        ).toBe(0);
      });

      it('should return non-trump values for No Trumps mode', () => {
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.ACE }, GameMode.NO_TRUMPS)
        ).toBe(11);
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.JACK }, GameMode.NO_TRUMPS)
        ).toBe(2);
        expect(
          getCardValue({ suit: Suit.SPADES, rank: Rank.NINE }, GameMode.NO_TRUMPS)
        ).toBe(0);
      });
    });
  });

  describe('compareCards', () => {
    it('should rank trump cards higher than non-trump', () => {
      const result = compareCards(
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.HEARTS, rank: Rank.ACE },
        GameMode.SPADES,
        Suit.HEARTS
      );
      expect(result).toBeGreaterThan(0); // Trump 7 beats non-trump Ace
    });

    it('should compare trump cards by trump value', () => {
      const result = compareCards(
        { suit: Suit.SPADES, rank: Rank.JACK },
        { suit: Suit.SPADES, rank: Rank.NINE },
        GameMode.SPADES,
        Suit.SPADES
      );
      expect(result).toBeGreaterThan(0); // Jack (20) beats Nine (14)
    });

    it('should compare non-trump cards by value', () => {
      const result = compareCards(
        { suit: Suit.HEARTS, rank: Rank.ACE },
        { suit: Suit.HEARTS, rank: Rank.TEN },
        GameMode.SPADES,
        Suit.HEARTS
      );
      expect(result).toBeGreaterThan(0); // Ace (11) beats Ten (10)
    });
  });

  describe('formatCard', () => {
    it('should format cards correctly', () => {
      expect(formatCard({ suit: Suit.SPADES, rank: Rank.ACE })).toBe('A♠');
      expect(formatCard({ suit: Suit.HEARTS, rank: Rank.KING })).toBe('K♥');
      expect(formatCard({ suit: Suit.DIAMONDS, rank: Rank.TEN })).toBe('10♦');
      expect(formatCard({ suit: Suit.CLUBS, rank: Rank.SEVEN })).toBe('7♣');
    });
  });
});

