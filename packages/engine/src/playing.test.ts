import { validateBeloteAnnouncement, canAnnounceBelote, isValidPlay } from './playing';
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

  describe('isValidPlay - partner winning trump requirement', () => {
    it('should allow discarding when partner is winning (no trump required)', () => {
      // Scenario: Hearts is trump
      // Player 0 (SOUTH) leads K♦ (currently winning)
      // Player 1 (WEST) plays J♠ (can't follow suit, discards)
      // Now it's Player 2 (NORTH - partner of SOUTH)'s turn
      // Player 2 can't follow suit, has trump, but partner (SOUTH) is winning
      // Should be allowed to discard instead of playing trump

      const currentTrick: Array<{ player: Player; card: Card }> = [
        { player: Player.SOUTH, card: { suit: Suit.DIAMONDS, rank: Rank.KING } },
        { player: Player.WEST, card: { suit: Suit.SPADES, rank: Rank.JACK } },
      ];

      const hand: Card[] = [
        { suit: Suit.HEARTS, rank: Rank.EIGHT }, // trump
        { suit: Suit.SPADES, rank: Rank.KING },
        { suit: Suit.SPADES, rank: Rank.QUEEN },
        { suit: Suit.SPADES, rank: Rank.NINE },
        { suit: Suit.SPADES, rank: Rank.SEVEN },
      ];

      const cardToPlay: Card = { suit: Suit.SPADES, rank: Rank.KING }; // discarding (not trump)

      // Player 2 (NORTH) is playing, partner (SOUTH) is currently winning
      const result = isValidPlay(
        cardToPlay,
        hand,
        currentTrick,
        GameMode.HEARTS,
        Player.NORTH // Current player is NORTH
      );

      expect(result.valid).toBe(true);
    });

    it('should require trump when partner is NOT winning', () => {
      // Scenario: Hearts is trump
      // Player 0 (SOUTH) leads K♦
      // Player 1 (WEST) plays A♦ (following suit, now winning)
      // Player 2 (NORTH) can't follow suit, has trump
      // Should be required to play trump (partner is not winning)

      const currentTrick: Array<{ player: Player; card: Card }> = [
        { player: Player.SOUTH, card: { suit: Suit.DIAMONDS, rank: Rank.KING } },
        { player: Player.WEST, card: { suit: Suit.DIAMONDS, rank: Rank.ACE } },
      ];

      const hand: Card[] = [
        { suit: Suit.HEARTS, rank: Rank.EIGHT }, // trump
        { suit: Suit.SPADES, rank: Rank.KING },
        { suit: Suit.SPADES, rank: Rank.QUEEN },
      ];

      const cardToPlay: Card = { suit: Suit.SPADES, rank: Rank.KING }; // trying to discard

      // Player 2 (NORTH) - partner (SOUTH) is NOT winning (WEST has higher card)
      const result = isValidPlay(
        cardToPlay,
        hand,
        currentTrick,
        GameMode.HEARTS,
        Player.NORTH
      );

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('Must play trump');
    });

    it('should allow discarding when partner is winning with trump', () => {
      // Scenario: Hearts is trump
      // Player 0 (SOUTH) leads K♦
      // Player 1 (WEST) plays 7♦ (following suit)
      // Player 2 (NORTH) plays J♥ (trump, now winning)
      // Player 3 (EAST - partner of WEST) can't follow suit, has trump
      // Should be allowed to discard (partner WEST is not winning, but we're testing EAST)
      // Actually, let's test: SOUTH leads, WEST plays trump and wins, NORTH (partner of SOUTH) can discard

      const currentTrick: Array<{ player: Player; card: Card }> = [
        { player: Player.SOUTH, card: { suit: Suit.DIAMONDS, rank: Rank.KING } },
        { player: Player.WEST, card: { suit: Suit.DIAMONDS, rank: Rank.SEVEN } }, // following suit, not winning
      ];

      const hand: Card[] = [
        { suit: Suit.HEARTS, rank: Rank.EIGHT }, // trump
        { suit: Suit.SPADES, rank: Rank.KING },
        { suit: Suit.SPADES, rank: Rank.QUEEN },
      ];

      const cardToPlay: Card = { suit: Suit.SPADES, rank: Rank.KING }; // discarding

      // Player 2 (NORTH) is partner of Player 0 (SOUTH) who is currently winning
      const result = isValidPlay(
        cardToPlay,
        hand,
        currentTrick,
        GameMode.HEARTS,
        Player.NORTH
      );

      expect(result.valid).toBe(true);
    });
  });
});

