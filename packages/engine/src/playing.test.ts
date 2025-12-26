import { validateBeloteAnnouncement, canAnnounceBelote } from './playing';
import { canMakeDeclarations, validateDeclarationCards } from './declarations';
import { Card, Suit, Rank, GameMode, Player, DeclarationType, Declaration } from './types';

describe('playing', () => {
  describe('validateBeloteAnnouncement', () => {
    describe('No Trumps mode', () => {
      it('should reject Belote announcement in No Trumps mode', () => {
        const card: Card = { suit: Suit.HEARTS, rank: Rank.KING };
        const hand: Card[] = [
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
        ];
        const currentTrick: Array<{ player: Player; card: Card }> = [];

        const result = validateBeloteAnnouncement(card, hand, GameMode.NO_TRUMPS, currentTrick);

        expect(result.valid).toBe(false);
        expect(result.reason).toContain('No Trumps');
      });
    });

    describe('Suit-based modes', () => {
      it('should reject announcement when card is not K or Q', () => {
        const card: Card = { suit: Suit.HEARTS, rank: Rank.ACE };
        const hand: Card[] = [
          { suit: Suit.HEARTS, rank: Rank.ACE },
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
        ];
        const currentTrick: Array<{ player: Player; card: Card }> = [];

        const result = validateBeloteAnnouncement(card, hand, GameMode.HEARTS, currentTrick);

        expect(result.valid).toBe(false);
        expect(result.reason).toContain('King or Queen');
      });

      it('should reject announcement when card is not trump suit', () => {
        const card: Card = { suit: Suit.SPADES, rank: Rank.KING };
        const hand: Card[] = [
          { suit: Suit.SPADES, rank: Rank.KING },
          { suit: Suit.SPADES, rank: Rank.QUEEN },
        ];
        const currentTrick: Array<{ player: Player; card: Card }> = [];

        const result = validateBeloteAnnouncement(card, hand, GameMode.HEARTS, currentTrick);

        expect(result.valid).toBe(false);
        expect(result.reason).toContain('trump suit');
      });

      it('should reject announcement when player does not have both K and Q', () => {
        const card: Card = { suit: Suit.HEARTS, rank: Rank.KING };
        const hand: Card[] = [
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.ACE },
        ];
        const currentTrick: Array<{ player: Player; card: Card }> = [];

        const result = validateBeloteAnnouncement(card, hand, GameMode.HEARTS, currentTrick);

        expect(result.valid).toBe(false);
        expect(result.reason).toContain('both King and Queen');
      });

      it('should accept valid announcement when playing King with Queen in hand', () => {
        const card: Card = { suit: Suit.HEARTS, rank: Rank.KING };
        const hand: Card[] = [
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
        ];
        const currentTrick: Array<{ player: Player; card: Card }> = [];

        const result = validateBeloteAnnouncement(card, hand, GameMode.HEARTS, currentTrick);

        expect(result.valid).toBe(true);
        expect(result.reason).toBeUndefined();
      });

      it('should accept valid announcement when playing Queen with King in hand', () => {
        const card: Card = { suit: Suit.HEARTS, rank: Rank.QUEEN };
        const hand: Card[] = [
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
        ];
        const currentTrick: Array<{ player: Player; card: Card }> = [];

        const result = validateBeloteAnnouncement(card, hand, GameMode.HEARTS, currentTrick);

        expect(result.valid).toBe(true);
        expect(result.reason).toBeUndefined();
      });
    });

    describe('All Trumps mode', () => {
      it('should reject announcement when card is not of the led suit', () => {
        const card: Card = { suit: Suit.HEARTS, rank: Rank.KING };
        const hand: Card[] = [
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
        ];
        const currentTrick: Array<{ player: Player; card: Card }> = [
          { player: 0, card: { suit: Suit.SPADES, rank: Rank.SEVEN } },
        ];

        const result = validateBeloteAnnouncement(card, hand, GameMode.ALL_TRUMPS, currentTrick);

        expect(result.valid).toBe(false);
        expect(result.reason).toContain('led suit');
      });

      it('should accept announcement when leading with K and having Q', () => {
        const card: Card = { suit: Suit.HEARTS, rank: Rank.KING };
        const hand: Card[] = [
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
        ];
        const currentTrick: Array<{ player: Player; card: Card }> = [];

        const result = validateBeloteAnnouncement(card, hand, GameMode.ALL_TRUMPS, currentTrick);

        expect(result.valid).toBe(true);
      });

      it('should accept announcement when following suit with K and having Q', () => {
        const card: Card = { suit: Suit.HEARTS, rank: Rank.KING };
        const hand: Card[] = [
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
        ];
        const currentTrick: Array<{ player: Player; card: Card }> = [
          { player: 0, card: { suit: Suit.HEARTS, rank: Rank.SEVEN } },
        ];

        const result = validateBeloteAnnouncement(card, hand, GameMode.ALL_TRUMPS, currentTrick);

        expect(result.valid).toBe(true);
      });
    });
  });

  describe('canAnnounceBelote', () => {
    it('should return true for valid announcement', () => {
      const card: Card = { suit: Suit.HEARTS, rank: Rank.KING };
      const hand: Card[] = [
        { suit: Suit.HEARTS, rank: Rank.KING },
        { suit: Suit.HEARTS, rank: Rank.QUEEN },
      ];
      const currentTrick: Array<{ player: Player; card: Card }> = [];

      expect(canAnnounceBelote(card, hand, GameMode.HEARTS, currentTrick)).toBe(true);
    });

    it('should return false for invalid announcement', () => {
      const card: Card = { suit: Suit.HEARTS, rank: Rank.KING };
      const hand: Card[] = [{ suit: Suit.HEARTS, rank: Rank.KING }];
      const currentTrick: Array<{ player: Player; card: Card }> = [];

      expect(canAnnounceBelote(card, hand, GameMode.HEARTS, currentTrick)).toBe(false);
    });
  });

  describe('canMakeDeclarations', () => {
    it('should allow declarations during first trick', () => {
      const declarations: Declaration[] = [
        {
          type: DeclarationType.TIERCE,
          points: 20,
          cards: [
            { suit: Suit.HEARTS, rank: Rank.SEVEN },
            { suit: Suit.HEARTS, rank: Rank.EIGHT },
            { suit: Suit.HEARTS, rank: Rank.NINE },
          ],
        },
      ];

      const result = canMakeDeclarations(declarations, 0, GameMode.HEARTS);

      expect(result.valid).toBe(true);
    });

    it('should reject declarations after first trick', () => {
      const declarations: Declaration[] = [
        {
          type: DeclarationType.TIERCE,
          points: 20,
          cards: [
            { suit: Suit.HEARTS, rank: Rank.SEVEN },
            { suit: Suit.HEARTS, rank: Rank.EIGHT },
            { suit: Suit.HEARTS, rank: Rank.NINE },
          ],
        },
      ];

      const result = canMakeDeclarations(declarations, 1, GameMode.HEARTS);

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('first trick');
    });

    it('should reject declarations in No Trumps mode', () => {
      const declarations: Declaration[] = [
        {
          type: DeclarationType.TIERCE,
          points: 20,
          cards: [
            { suit: Suit.HEARTS, rank: Rank.SEVEN },
            { suit: Suit.HEARTS, rank: Rank.EIGHT },
            { suit: Suit.HEARTS, rank: Rank.NINE },
          ],
        },
      ];

      const result = canMakeDeclarations(declarations, 0, GameMode.NO_TRUMPS);

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('No Trumps');
    });

    it('should allow empty declarations array', () => {
      const result = canMakeDeclarations([], 5, GameMode.HEARTS);

      expect(result.valid).toBe(true);
    });
  });

  describe('validateDeclarationCards', () => {
    it('should accept declarations with all cards in hand', () => {
      const declarations: Declaration[] = [
        {
          type: DeclarationType.TIERCE,
          points: 20,
          cards: [
            { suit: Suit.HEARTS, rank: Rank.SEVEN },
            { suit: Suit.HEARTS, rank: Rank.EIGHT },
            { suit: Suit.HEARTS, rank: Rank.NINE },
          ],
        },
      ];
      const hand: Card[] = [
        { suit: Suit.HEARTS, rank: Rank.SEVEN },
        { suit: Suit.HEARTS, rank: Rank.EIGHT },
        { suit: Suit.HEARTS, rank: Rank.NINE },
        { suit: Suit.SPADES, rank: Rank.ACE },
      ];

      const result = validateDeclarationCards(declarations, hand);

      expect(result.valid).toBe(true);
    });

    it('should reject declarations with cards not in hand', () => {
      const declarations: Declaration[] = [
        {
          type: DeclarationType.TIERCE,
          points: 20,
          cards: [
            { suit: Suit.HEARTS, rank: Rank.SEVEN },
            { suit: Suit.HEARTS, rank: Rank.EIGHT },
            { suit: Suit.HEARTS, rank: Rank.NINE },
          ],
        },
      ];
      const hand: Card[] = [
        { suit: Suit.HEARTS, rank: Rank.SEVEN },
        { suit: Suit.HEARTS, rank: Rank.EIGHT },
        { suit: Suit.SPADES, rank: Rank.ACE },
      ];

      const result = validateDeclarationCards(declarations, hand);

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('not in player');
    });

    it('should accept empty declarations array', () => {
      const hand: Card[] = [{ suit: Suit.HEARTS, rank: Rank.SEVEN }];

      const result = validateDeclarationCards([], hand);

      expect(result.valid).toBe(true);
    });
  });
});

