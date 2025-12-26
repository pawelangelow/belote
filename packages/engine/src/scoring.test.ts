import {
  calculateRoundScore,
  calculateGameScoreAddition,
  calculateTrickPoints,
  calculateDeclarationPoints,
  addLastTrickBonus,
  checkGameWinner,
} from './scoring';
import {
  GameMode,
  BidMultiplier,
  Player,
  Declaration,
  DeclarationType,
  Card,
  Suit,
  Rank,
} from './types';

describe('scoring', () => {
  describe('calculateTrickPoints', () => {
    it('should calculate points for each team', () => {
      const tricks = [
        { winner: Player.SOUTH, points: 20, cards: [] },
        { winner: Player.NORTH, points: 15, cards: [] },
        { winner: Player.WEST, points: 10, cards: [] },
        { winner: Player.EAST, points: 5, cards: [] },
      ];

      const points = calculateTrickPoints(tricks);
      expect(points[0]).toBe(35); // Players 0 and 2
      expect(points[1]).toBe(15); // Players 1 and 3
    });

    it('should return zero points for empty tricks', () => {
      const points = calculateTrickPoints([]);
      expect(points[0]).toBe(0);
      expect(points[1]).toBe(0);
    });
  });

  describe('addLastTrickBonus', () => {
    it('should add bonus to the team that won the last trick', () => {
      const points = { 0: 80, 1: 72 };
      const lastTrick = { winner: Player.SOUTH, points: 10, cards: [] };

      const result = addLastTrickBonus(points, lastTrick);
      expect(result[0]).toBe(90);
      expect(result[1]).toBe(72);
    });

    it('should add bonus to team 1', () => {
      const points = { 0: 80, 1: 72 };
      const lastTrick = { winner: Player.WEST, points: 10, cards: [] };

      const result = addLastTrickBonus(points, lastTrick);
      expect(result[0]).toBe(80);
      expect(result[1]).toBe(82);
    });
  });

  describe('calculateDeclarationPoints', () => {
    it('should calculate points with new rules: sequences compete together, Carré compete separately', () => {
      const declarations: Record<Player, Declaration[]> = {
        0: [
          { type: DeclarationType.QUARTE, cards: [], points: 50 },
          { type: DeclarationType.CARRE, cards: [], points: 200 },
        ],
        1: [{ type: DeclarationType.TIERCE, cards: [], points: 20 }],
        2: [],
        3: [],
      };

      const points = calculateDeclarationPoints(declarations);
      // New rules:
      // - Sequences: Quarte (Team 0) > Tierce (Team 1) → Team 0 wins all sequences
      // - Carré: Only Team 0 has Carré → Team 0 wins
      expect(points[0]).toBe(250); // 50 (Quarte) + 200 (Carré)
      expect(points[1]).toBe(0); // Lost sequence competition
    });

    it('should return zero for no declarations', () => {
      const points = calculateDeclarationPoints({ 0: [], 1: [], 2: [], 3: [] });
      expect(points[0]).toBe(0);
      expect(points[1]).toBe(0);
    });

    it('should award Carré to team with higher Carré only', () => {
      const declarations: Record<Player, Declaration[]> = {
        0: [{ type: DeclarationType.CARRE, cards: [], points: 200 }], // Team 0 - Jacks
        1: [{ type: DeclarationType.CARRE, cards: [], points: 150 }], // Team 1 - Nines
        2: [], // Team 0
        3: [], // Team 1
      };

      const points = calculateDeclarationPoints(declarations);
      // Carré compete: 200 > 150 → Team 0 wins
      expect(points[0]).toBe(200);
      expect(points[1]).toBe(0);
    });

    it('should dismiss tied sequence declarations (same type and highest card)', () => {
      // Need to create actual cards to test properly
      const aceSpades: Card = { suit: Suit.SPADES, rank: Rank.ACE };
      const kingSpades: Card = { suit: Suit.SPADES, rank: Rank.KING };
      const queenSpades: Card = { suit: Suit.SPADES, rank: Rank.QUEEN };
      const aceHearts: Card = { suit: Suit.HEARTS, rank: Rank.ACE };
      const kingHearts: Card = { suit: Suit.HEARTS, rank: Rank.KING };
      const queenHearts: Card = { suit: Suit.HEARTS, rank: Rank.QUEEN };

      const declarations: Record<Player, Declaration[]> = {
        0: [
          {
            type: DeclarationType.TIERCE,
            cards: [queenSpades, kingSpades, aceSpades],
            points: 20,
          },
        ],
        1: [
          {
            type: DeclarationType.TIERCE,
            cards: [queenHearts, kingHearts, aceHearts],
            points: 20,
          },
        ],
        2: [],
        3: [],
      };

      const points = calculateDeclarationPoints(declarations);
      // Both Tierce have same highest card (Ace) → all sequences dismissed
      expect(points[0]).toBe(0);
      expect(points[1]).toBe(0);
    });

    it('should award sequences to team with higher sequence (same type, higher card)', () => {
      const aceSpades: Card = { suit: Suit.SPADES, rank: Rank.ACE };
      const kingSpades: Card = { suit: Suit.SPADES, rank: Rank.KING };
      const queenSpades: Card = { suit: Suit.SPADES, rank: Rank.QUEEN };
      const tenHearts: Card = { suit: Suit.HEARTS, rank: Rank.TEN };
      const nineHearts: Card = { suit: Suit.HEARTS, rank: Rank.NINE };
      const eightHearts: Card = { suit: Suit.HEARTS, rank: Rank.EIGHT };

      const declarations: Record<Player, Declaration[]> = {
        0: [
          {
            type: DeclarationType.TIERCE,
            cards: [queenSpades, kingSpades, aceSpades],
            points: 20,
          },
        ],
        1: [
          {
            type: DeclarationType.TIERCE,
            cards: [eightHearts, nineHearts, tenHearts],
            points: 20,
          },
        ],
        2: [],
        3: [],
      };

      const points = calculateDeclarationPoints(declarations);
      // Team 0 has Ace-high Tierce, Team 1 has Ten-high Tierce
      // Ace > Ten, so Team 0 wins all sequences
      expect(points[0]).toBe(20);
      expect(points[1]).toBe(0);
    });

    it('should dismiss all sequences if highest from each team match', () => {
      const aceSpades: Card = { suit: Suit.SPADES, rank: Rank.ACE };
      const kingSpades: Card = { suit: Suit.SPADES, rank: Rank.KING };
      const queenSpades: Card = { suit: Suit.SPADES, rank: Rank.QUEEN };
      const jackSpades: Card = { suit: Suit.SPADES, rank: Rank.JACK };
      const tenSpades: Card = { suit: Suit.SPADES, rank: Rank.TEN };
      const nineSpades: Card = { suit: Suit.SPADES, rank: Rank.NINE };
      const aceHearts: Card = { suit: Suit.HEARTS, rank: Rank.ACE };
      const kingHearts: Card = { suit: Suit.HEARTS, rank: Rank.KING };
      const queenHearts: Card = { suit: Suit.HEARTS, rank: Rank.QUEEN };

      const declarations: Record<Player, Declaration[]> = {
        0: [
          {
            type: DeclarationType.TIERCE,
            cards: [queenSpades, kingSpades, aceSpades],
            points: 20,
          },
          {
            type: DeclarationType.TIERCE,
            cards: [nineSpades, tenSpades, jackSpades],
            points: 20,
          },
        ],
        1: [
          {
            type: DeclarationType.TIERCE,
            cards: [queenHearts, kingHearts, aceHearts],
            points: 20,
          },
        ],
        2: [],
        3: [],
      };

      const points = calculateDeclarationPoints(declarations);
      // Team 0 has 2 Tierce (Ace-high and Jack-high)
      // Team 1 has 1 Tierce (Ace-high)
      // Highest from each team: both Ace-high Tierce → tie → all sequences dismissed
      expect(points[0]).toBe(0);
      expect(points[1]).toBe(0);
    });

    it('should allow Carré and sequences to score independently', () => {
      const aceSpades: Card = { suit: Suit.SPADES, rank: Rank.ACE };
      const kingSpades: Card = { suit: Suit.SPADES, rank: Rank.KING };
      const queenSpades: Card = { suit: Suit.SPADES, rank: Rank.QUEEN };
      const jackSpades: Card = { suit: Suit.SPADES, rank: Rank.JACK };
      const tenSpades: Card = { suit: Suit.SPADES, rank: Rank.TEN };

      const declarations: Record<Player, Declaration[]> = {
        0: [
          {
            type: DeclarationType.QUINTE,
            cards: [tenSpades, jackSpades, queenSpades, kingSpades, aceSpades],
            points: 100,
          },
        ],
        1: [{ type: DeclarationType.CARRE, cards: [], points: 200 }],
        2: [],
        3: [],
      };

      const points = calculateDeclarationPoints(declarations);
      // Sequences: Team 0 wins (Quinte vs nothing)
      // Carré: Team 1 wins (Carré vs nothing)
      expect(points[0]).toBe(100);
      expect(points[1]).toBe(200);
    });

    it('should award Quinte over Tierce', () => {
      const aceSpades: Card = { suit: Suit.SPADES, rank: Rank.ACE };
      const kingSpades: Card = { suit: Suit.SPADES, rank: Rank.KING };
      const queenSpades: Card = { suit: Suit.SPADES, rank: Rank.QUEEN };
      const jackSpades: Card = { suit: Suit.SPADES, rank: Rank.JACK };
      const tenSpades: Card = { suit: Suit.SPADES, rank: Rank.TEN };
      const nineHearts: Card = { suit: Suit.HEARTS, rank: Rank.NINE };
      const eightHearts: Card = { suit: Suit.HEARTS, rank: Rank.EIGHT };
      const sevenHearts: Card = { suit: Suit.HEARTS, rank: Rank.SEVEN };

      const declarations: Record<Player, Declaration[]> = {
        0: [
          {
            type: DeclarationType.QUINTE,
            cards: [tenSpades, jackSpades, queenSpades, kingSpades, aceSpades],
            points: 100,
          },
        ],
        1: [
          {
            type: DeclarationType.TIERCE,
            cards: [sevenHearts, eightHearts, nineHearts],
            points: 20,
          },
        ],
        2: [],
        3: [],
      };

      const points = calculateDeclarationPoints(declarations);
      // Quinte > Tierce → Team 0 wins all sequences
      expect(points[0]).toBe(100);
      expect(points[1]).toBe(0);
    });

    it('should award all sequences to team with higher sequence (even if other team has matching lower sequence)', () => {
      const sevenSpades: Card = { suit: Suit.SPADES, rank: Rank.SEVEN };
      const eightSpades: Card = { suit: Suit.SPADES, rank: Rank.EIGHT };
      const nineSpades: Card = { suit: Suit.SPADES, rank: Rank.NINE };
      const sevenHearts: Card = { suit: Suit.HEARTS, rank: Rank.SEVEN };
      const eightHearts: Card = { suit: Suit.HEARTS, rank: Rank.EIGHT };
      const nineHearts: Card = { suit: Suit.HEARTS, rank: Rank.NINE };
      const queenHearts: Card = { suit: Suit.HEARTS, rank: Rank.QUEEN };
      const kingHearts: Card = { suit: Suit.HEARTS, rank: Rank.KING };
      const aceHearts: Card = { suit: Suit.HEARTS, rank: Rank.ACE };

      const declarations: Record<Player, Declaration[]> = {
        0: [
          {
            type: DeclarationType.TIERCE,
            cards: [sevenSpades, eightSpades, nineSpades],
            points: 20,
          },
        ],
        1: [
          {
            type: DeclarationType.TIERCE,
            cards: [sevenHearts, eightHearts, nineHearts],
            points: 20,
          },
          {
            type: DeclarationType.TIERCE,
            cards: [queenHearts, kingHearts, aceHearts],
            points: 20,
          },
        ],
        2: [],
        3: [],
      };

      const points = calculateDeclarationPoints(declarations);
      // Team A highest: 9-high Tierce
      // Team B highest: A-high Tierce
      // A-high > 9-high → Team B wins ALL their sequences
      expect(points[0]).toBe(0);
      expect(points[1]).toBe(40); // Both Tierces: 20 + 20
    });
  });

  describe('calculateRoundScore', () => {
    describe('standard mode (Spades)', () => {
      it('should return exact scores when contract is made', () => {
        const result = calculateRoundScore(
          { 0: 82, 1: 80 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.SPADES
        );

        expect(result.scores[0]).toBe(82);
        expect(result.scores[1]).toBe(80);
        expect(result.isHanging).toBe(false);
        expect(result.hangingPoints).toBe(0);
      });

      it('should give all points to defenders when contract fails', () => {
        const result = calculateRoundScore(
          { 0: 80, 1: 82 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.SPADES
        );

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(162);
        expect(result.isHanging).toBe(false);
      });

      it('should handle hanging game (exact tie) with NORMAL bid', () => {
        const result = calculateRoundScore(
          { 0: 81, 1: 81 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.SPADES,
          BidMultiplier.NORMAL
        );

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(81); // Non-bidder gets half
        expect(result.isHanging).toBe(true);
        expect(result.hangingPoints).toBe(81); // Other half hangs
      });

      it('should give all points to defenders on tie with COUNTER', () => {
        const result = calculateRoundScore(
          { 0: 81, 1: 81 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.SPADES,
          BidMultiplier.COUNTER
        );

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(162); // Defenders get ALL points
        expect(result.isHanging).toBe(false); // Not hanging - defenders won
        expect(result.hangingPoints).toBe(0);
      });

      it('should give all points to defenders on tie with RECONTRE', () => {
        const result = calculateRoundScore(
          { 0: 81, 1: 81 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.SPADES,
          BidMultiplier.RECONTRE
        );

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(162); // Defenders get ALL points
        expect(result.isHanging).toBe(false); // Not hanging - defenders won
        expect(result.hangingPoints).toBe(0);
      });
    });

    describe('No Trumps mode', () => {
      it('should double scores when contract is made', () => {
        const result = calculateRoundScore(
          { 0: 130, 1: 0 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.NO_TRUMPS
        );

        expect(result.scores[0]).toBe(260);
        expect(result.scores[1]).toBe(0);
        expect(result.isHanging).toBe(false);
      });

      it('should double all points to defenders when contract fails', () => {
        const result = calculateRoundScore(
          { 0: 60, 1: 70 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.NO_TRUMPS
        );

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(260);
      });

      it('should handle hanging game with doubling and NORMAL bid', () => {
        const result = calculateRoundScore(
          { 0: 65, 1: 65 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.NO_TRUMPS,
          BidMultiplier.NORMAL
        );

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(130); // Half of 260
        expect(result.isHanging).toBe(true);
        expect(result.hangingPoints).toBe(130);
      });

      it('should give all doubled points to defenders on tie with COUNTER', () => {
        const result = calculateRoundScore(
          { 0: 65, 1: 65 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.NO_TRUMPS,
          BidMultiplier.COUNTER
        );

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(260); // Defenders get ALL doubled points
        expect(result.isHanging).toBe(false); // Not hanging - defenders won
        expect(result.hangingPoints).toBe(0);
      });

      it('should give all doubled points to defenders on tie with RECONTRE', () => {
        const result = calculateRoundScore(
          { 0: 65, 1: 65 },
          { 0: 0, 1: 0 },
          null,
          0,
          GameMode.NO_TRUMPS,
          BidMultiplier.RECONTRE
        );

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(260); // Defenders get ALL doubled points
        expect(result.isHanging).toBe(false); // Not hanging - defenders won
        expect(result.hangingPoints).toBe(0);
      });
    });
  });

  describe('calculateGameScoreAddition', () => {
    describe('rounding rules', () => {
      it('should round to nearest 10 and divide by 10 for standard mode', () => {
        const result = calculateGameScoreAddition(
          { 0: 115, 1: 67 },
          GameMode.SPADES,
          BidMultiplier.NORMAL
        );

        // 115 -> 110 -> 11, 67 -> 70 -> 7
        expect(result[0]).toBe(11);
        expect(result[1]).toBe(7);
      });

      it('should handle All Trumps rounding (4 rounds up for lower team)', () => {
        const result = calculateGameScoreAddition(
          { 0: 34, 1: 224 },
          GameMode.ALL_TRUMPS,
          BidMultiplier.NORMAL
        );

        // 34 (lower) -> 40 -> 4, 224 -> 220 -> 22
        expect(result[0]).toBe(4);
        expect(result[1]).toBe(22);
      });

      it('should handle Trump Suit rounding (6 rounds up for lower team)', () => {
        const result = calculateGameScoreAddition(
          { 0: 56, 1: 106 },
          GameMode.SPADES,
          BidMultiplier.NORMAL
        );

        // 56 (lower) -> 60 -> 6, 106 -> 100 -> 10
        expect(result[0]).toBe(6);
        expect(result[1]).toBe(10);
      });

      it('should handle No Trumps rounding (standard at 5)', () => {
        const result = calculateGameScoreAddition(
          { 0: 85, 1: 77 },
          GameMode.NO_TRUMPS,
          BidMultiplier.NORMAL
        );

        // 85 -> 90 -> 9, 77 (lower) -> 80 -> 8
        expect(result[0]).toBe(9);
        expect(result[1]).toBe(8);
      });
    });

    describe('multipliers', () => {
      it('should apply NORMAL multiplier (1x) - both teams get points', () => {
        const result = calculateGameScoreAddition(
          { 0: 82, 1: 80 },
          GameMode.SPADES,
          BidMultiplier.NORMAL
        );

        // Both teams get their rounded points
        expect(result[0]).toBe(8);
        expect(result[1]).toBe(8);
      });

      it('should apply COUNTER multiplier (2x) - only winner gets points', () => {
        const result = calculateGameScoreAddition(
          { 0: 82, 1: 80 },
          GameMode.SPADES,
          BidMultiplier.COUNTER
        );

        // Team 0 wins (82 > 80), gets total (8+8) * 2 = 32, Team 1 gets 0
        expect(result[0]).toBe(32);
        expect(result[1]).toBe(0);
      });

      it('should apply RECONTRE multiplier (4x) - only winner gets points', () => {
        const result = calculateGameScoreAddition(
          { 0: 82, 1: 80 },
          GameMode.SPADES,
          BidMultiplier.RECONTRE
        );

        // Team 0 wins (82 > 80), gets total (8+8) * 4 = 64, Team 1 gets 0
        expect(result[0]).toBe(64);
        expect(result[1]).toBe(0);
      });

      it('should apply COUNTER when Team 1 wins', () => {
        const result = calculateGameScoreAddition(
          { 0: 48, 1: 210 },
          GameMode.ALL_TRUMPS,
          BidMultiplier.COUNTER
        );

        // 48 -> 50 -> 5, 210 -> 210 -> 21
        // Team 1 wins (210 > 48), gets total (5+21) * 2 = 52, Team 0 gets 0
        expect(result[0]).toBe(0);
        expect(result[1]).toBe(52);
      });

      it('should apply RECONTRE when Team 1 wins', () => {
        const result = calculateGameScoreAddition(
          { 0: 48, 1: 210 },
          GameMode.ALL_TRUMPS,
          BidMultiplier.RECONTRE
        );

        // 48 -> 50 -> 5, 210 -> 210 -> 21
        // Team 1 wins (210 > 48), gets total (5+21) * 4 = 104, Team 0 gets 0
        expect(result[0]).toBe(0);
        expect(result[1]).toBe(104);
      });

      it('should NOT apply multiplier for hanging games (NORMAL bid only)', () => {
        // Hanging game with NORMAL bid: defender gets half immediately (no multiplier)
        const result = calculateGameScoreAddition(
          { 0: 0, 1: 130 },
          GameMode.NO_TRUMPS,
          BidMultiplier.NORMAL,
          true // isHanging = true
        );

        // 0 -> 0 -> 0, 130 -> 130 -> 13
        // Hanging game: no multiplier applied
        expect(result[0]).toBe(0);
        expect(result[1]).toBe(13);
      });
    });
  });

  describe('checkGameWinner', () => {
    it('should return null when no team has reached winning score', () => {
      expect(checkGameWinner({ 0: 500, 1: 600 }, 1000)).toBeNull();
    });

    it('should return team 0 when only team 0 reaches winning score', () => {
      expect(checkGameWinner({ 0: 1000, 1: 800 }, 1000)).toBe(0);
    });

    it('should return team 1 when only team 1 reaches winning score', () => {
      expect(checkGameWinner({ 0: 800, 1: 1000 }, 1000)).toBe(1);
    });

    it('should return higher scoring team when both reach winning score', () => {
      expect(checkGameWinner({ 0: 1050, 1: 1100 }, 1000)).toBe(1);
      expect(checkGameWinner({ 0: 1100, 1: 1050 }, 1000)).toBe(0);
    });

    it('should work with custom winning score', () => {
      expect(checkGameWinner({ 0: 151, 1: 140 }, 151)).toBe(0);
    });
  });

  describe('calculateGameScoreAddition - Capot', () => {
    describe('Suit modes', () => {
      it('should award 25 game points for capot without declarations (NORMAL)', () => {
        // Team 0 wins all tricks, no declarations
        const roundPoints = { 0: 162, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.SPADES,
          BidMultiplier.NORMAL,
          false,
          true // isCapot
        );

        // Team 0: 25 (capot) + 16 (162→160→16) = 41
        // But wait, if team 0 has all points, team 1 has 0
        // Team 0: 25 (capot) + 0 (their declarations) = 25
        // Actually, the 162 includes trick points, not just declarations
        // Let me recalculate: capot gives 25 base points
        // Team 0 gets 25 capot + rounded(162)/10 = 25 + 16 = 41
        // Team 1 gets rounded(0)/10 = 0
        expect(result[0]).toBe(41);
        expect(result[1]).toBe(0);
      });

      it('should award capot with declarations (NORMAL)', () => {
        // Team 0 wins all tricks
        // Team 0 has 50 declaration points, Team 1 has 20 declaration points
        const roundPoints = { 0: 50, 1: 20 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.HEARTS,
          BidMultiplier.NORMAL,
          false,
          true // isCapot
        );

        // Team 0: 25 (capot) + 5 (50→50→5) = 30
        // Team 1: 2 (20→20→2) = 2
        expect(result[0]).toBe(30);
        expect(result[1]).toBe(2);
      });

      it('should apply COUNTER multiplier to capot', () => {
        // Team 0 wins all tricks with 100 declaration points
        const roundPoints = { 0: 100, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.CLUBS,
          BidMultiplier.COUNTER,
          false,
          true // isCapot
        );

        // Before multiplier: Team 0 = 25 + 10 = 35, Team 1 = 0
        // With COUNTER: Team 0 gets (35 + 0) × 2 = 70, Team 1 gets 0
        expect(result[0]).toBe(70);
        expect(result[1]).toBe(0);
      });

      it('should apply RECONTRE multiplier to capot', () => {
        // Team 1 wins all tricks with 50 declaration points
        const roundPoints = { 0: 0, 1: 50 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.DIAMONDS,
          BidMultiplier.RECONTRE,
          false,
          true // isCapot
        );

        // Before multiplier: Team 0 = 0, Team 1 = 25 + 5 = 30
        // With RECONTRE: Team 1 gets (0 + 30) × 4 = 120, Team 0 gets 0
        expect(result[0]).toBe(0);
        expect(result[1]).toBe(120);
      });
    });

    describe('All Trumps', () => {
      it('should award 35 game points for capot (NORMAL)', () => {
        // Team 0 wins all tricks, no declarations
        const roundPoints = { 0: 258, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.ALL_TRUMPS,
          BidMultiplier.NORMAL,
          false,
          true // isCapot
        );

        // Team 0: 35 (capot) + 26 (258→260→26) = 61
        // Team 1: 0
        expect(result[0]).toBe(61);
        expect(result[1]).toBe(0);
      });

      it('should award capot with declarations (COUNTER)', () => {
        // Team 0 wins all tricks with 100 declaration points
        const roundPoints = { 0: 100, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.ALL_TRUMPS,
          BidMultiplier.COUNTER,
          false,
          true // isCapot
        );

        // Before multiplier: Team 0 = 35 + 10 = 45, Team 1 = 0
        // With COUNTER: Team 0 gets (45 + 0) × 2 = 90, Team 1 gets 0
        expect(result[0]).toBe(90);
        expect(result[1]).toBe(0);
      });
    });

    describe('No Trumps', () => {
      it('should award 35 game points for capot (NORMAL)', () => {
        // Team 1 wins all tricks, no declarations (not allowed in No Trumps)
        const roundPoints = { 0: 0, 1: 260 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.NO_TRUMPS,
          BidMultiplier.NORMAL,
          false,
          true // isCapot
        );

        // Team 0: 0
        // Team 1: 35 (capot) + 26 (260→260→26) = 61
        expect(result[0]).toBe(0);
        expect(result[1]).toBe(61);
      });

      it('should apply RECONTRE multiplier to capot', () => {
        // Team 0 wins all tricks
        const roundPoints = { 0: 260, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.NO_TRUMPS,
          BidMultiplier.RECONTRE,
          false,
          true // isCapot
        );

        // Before multiplier: Team 0 = 35 + 26 = 61, Team 1 = 0
        // With RECONTRE: Team 0 gets (61 + 0) × 4 = 244, Team 1 gets 0
        expect(result[0]).toBe(244);
        expect(result[1]).toBe(0);
      });
    });

    it('should not apply capot bonus when isCapot is false', () => {
      // Normal game, not capot
      const roundPoints = { 0: 100, 1: 62 };
      const result = calculateGameScoreAddition(
        roundPoints,
        GameMode.SPADES,
        BidMultiplier.NORMAL,
        false,
        false // NOT capot
      );

      // Normal scoring: 100→100→10, 62→60→6
      expect(result[0]).toBe(10);
      expect(result[1]).toBe(6);
    });
  });
});
