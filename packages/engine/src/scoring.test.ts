import {
  calculateRoundScore,
  calculateGameScoreAddition,
  calculateTrickPoints,
  calculateDeclarationPoints,
  addLastTrickBonus,
  checkGameWinner,
  checkMatchWinner,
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
  Team,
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
        const result = calculateRoundScore({
          trickPoints: { 0: 82, 1: 80 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.SPADES,
        });

        expect(result.scores[0]).toBe(82);
        expect(result.scores[1]).toBe(80);
        expect(result.isHanging).toBe(false);
        expect(result.hangingPoints).toBe(0);
      });

      it('should give all points to defenders when contract fails', () => {
        const result = calculateRoundScore({
          trickPoints: { 0: 80, 1: 82 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.SPADES,
        });

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(162);
        expect(result.isHanging).toBe(false);
      });

      it('should handle hanging game (exact tie) with NORMAL bid', () => {
        const result = calculateRoundScore({
          trickPoints: { 0: 81, 1: 81 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.SPADES,
          bidMultiplier: BidMultiplier.NORMAL,
        });

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(81); // Non-bidder gets half
        expect(result.isHanging).toBe(true);
        expect(result.hangingPoints).toBe(81); // Other half hangs
      });

      it('should give all points to defenders on tie with COUNTER', () => {
        const result = calculateRoundScore({
          trickPoints: { 0: 81, 1: 81 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.SPADES,
          bidMultiplier: BidMultiplier.COUNTER,
        });

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(162); // Defenders get ALL points
        expect(result.isHanging).toBe(false); // Not hanging - defenders won
        expect(result.hangingPoints).toBe(0);
      });

      it('should give all points to defenders on tie with RECONTRE', () => {
        const result = calculateRoundScore({
          trickPoints: { 0: 81, 1: 81 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.SPADES,
          bidMultiplier: BidMultiplier.RECONTRE,
        });

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(162); // Defenders get ALL points
        expect(result.isHanging).toBe(false); // Not hanging - defenders won
        expect(result.hangingPoints).toBe(0);
      });
    });

    describe('No Trumps mode', () => {
      it('should double scores when contract is made', () => {
        const result = calculateRoundScore({
          trickPoints: { 0: 130, 1: 0 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.NO_TRUMPS,
        });

        expect(result.scores[0]).toBe(260);
        expect(result.scores[1]).toBe(0);
        expect(result.isHanging).toBe(false);
      });

      it('should double all points to defenders when contract fails', () => {
        const result = calculateRoundScore({
          trickPoints: { 0: 60, 1: 70 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.NO_TRUMPS,
        });

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(260);
      });

      it('should handle hanging game with doubling and NORMAL bid', () => {
        const result = calculateRoundScore({
          trickPoints: { 0: 65, 1: 65 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.NO_TRUMPS,
          bidMultiplier: BidMultiplier.NORMAL,
        });

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(130); // Half of 260
        expect(result.isHanging).toBe(true);
        expect(result.hangingPoints).toBe(130);
      });

      it('should give all doubled points to defenders on tie with COUNTER', () => {
        const result = calculateRoundScore({
          trickPoints: { 0: 65, 1: 65 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.NO_TRUMPS,
          bidMultiplier: BidMultiplier.COUNTER,
        });

        expect(result.scores[0]).toBe(0);
        expect(result.scores[1]).toBe(260); // Defenders get ALL doubled points
        expect(result.isHanging).toBe(false); // Not hanging - defenders won
        expect(result.hangingPoints).toBe(0);
      });

      it('should give all doubled points to defenders on tie with RECONTRE', () => {
        const result = calculateRoundScore({
          trickPoints: { 0: 65, 1: 65 },
          declarationPoints: { 0: 0, 1: 0 },
          beloteCount: { 0: 0, 1: 0 },
          takerTeam: 0,
          gameMode: GameMode.NO_TRUMPS,
          bidMultiplier: BidMultiplier.RECONTRE,
        });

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
      it('should award 25 game points for capot without declarations - taker wins (NORMAL)', () => {
        // Team 0 (taker) wins all tricks, no declarations
        const roundPoints = { 0: 162, 1: 0 };
        const declarationPoints = { 0: 0, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.SPADES,
          BidMultiplier.NORMAL,
          false,
          true, // isCapot
          declarationPoints,
          0 // Team 0 is taker
        );

        // Taker wins CAPOT: Team 0: 25 (capot) + 0 (their declarations) = 25
        // Team 1: 0 (their declarations)
        expect(result[0]).toBe(25);
        expect(result[1]).toBe(0);
      });

      it('should award capot with declarations - taker wins (NORMAL)', () => {
        // Team 0 (taker) wins all tricks
        // Team 0 has 50 declaration points, Team 1 has 20 declaration points
        const roundPoints = { 0: 212, 1: 20 }; // 162 tricks + 50 declarations for team 0
        const declarationPoints = { 0: 50, 1: 20 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.HEARTS,
          BidMultiplier.NORMAL,
          false,
          true, // isCapot
          declarationPoints,
          0 // Team 0 is taker
        );

        // Taker wins CAPOT: Team 0: 25 (capot) + 5 (their 50 decl) = 30
        // Team 1: 2 (their 20 decl)
        expect(result[0]).toBe(30);
        expect(result[1]).toBe(2);
      });

      it('should award capot with declarations - defenders win (NORMAL)', () => {
        // Team 0 (defenders) wins all tricks, Team 1 (taker) has declarations
        // Team 0 has 0 declaration points, Team 1 has 40 declaration points
        const roundPoints = { 0: 162, 1: 40 };
        const declarationPoints = { 0: 0, 1: 40 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.HEARTS,
          BidMultiplier.NORMAL,
          false,
          true, // isCapot
          declarationPoints,
          1 // Team 1 is taker
        );

        // Defenders win CAPOT (CAPOT + INSIDE): Team 0: 25 (capot) + 4 (all decl) = 29
        // Team 1: 0
        expect(result[0]).toBe(29);
        expect(result[1]).toBe(0);
      });

      it('should apply COUNTER multiplier to capot - taker wins', () => {
        // Team 0 (taker) wins all tricks with 100 declaration points
        const roundPoints = { 0: 262, 1: 0 }; // 162 tricks + 100 declarations
        const declarationPoints = { 0: 100, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.CLUBS,
          BidMultiplier.COUNTER,
          false,
          true, // isCapot
          declarationPoints,
          0 // Team 0 is taker
        );

        // Taker wins CAPOT: Before multiplier: Team 0 = 25 + 10 = 35, Team 1 = 0
        // With COUNTER: (35 + 0) × 2 = 70 to winner
        expect(result[0]).toBe(70);
        expect(result[1]).toBe(0);
      });

      it('should apply RECONTRE multiplier to capot - defenders win', () => {
        // Team 1 (defenders) wins all tricks, Team 0 (taker) has 50 declaration points
        const roundPoints = { 0: 50, 1: 212 }; // Team 1: 162 tricks + 50 from team 0
        const declarationPoints = { 0: 50, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.DIAMONDS,
          BidMultiplier.RECONTRE,
          false,
          true, // isCapot
          declarationPoints,
          0 // Team 0 is taker
        );

        // Defenders win CAPOT (CAPOT + INSIDE): Before multiplier: Team 1 = 25 + 5 = 30
        // With RECONTRE: 30 × 4 = 120 to winner
        expect(result[0]).toBe(0);
        expect(result[1]).toBe(120);
      });
    });

    describe('All Trumps', () => {
      it('should award 35 game points for capot - taker wins (NORMAL)', () => {
        // Team 0 (taker) wins all tricks, no declarations
        const roundPoints = { 0: 258, 1: 0 };
        const declarationPoints = { 0: 0, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.ALL_TRUMPS,
          BidMultiplier.NORMAL,
          false,
          true, // isCapot
          declarationPoints,
          0 // Team 0 is taker
        );

        // Taker wins CAPOT: Team 0: 35 (capot) + 0 (no declarations) = 35
        // Team 1: 0
        expect(result[0]).toBe(35);
        expect(result[1]).toBe(0);
      });

      it('should award capot with declarations - defenders win (COUNTER)', () => {
        // Team 0 (defenders) wins all tricks, Team 1 (taker) has 100 declaration points
        const roundPoints = { 0: 258, 1: 100 }; // 258 tricks + 100 declarations from team 1
        const declarationPoints = { 0: 0, 1: 100 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.ALL_TRUMPS,
          BidMultiplier.COUNTER,
          false,
          true, // isCapot
          declarationPoints,
          1 // Team 1 is taker
        );

        // Defenders win CAPOT (CAPOT + INSIDE): Before multiplier: Team 0 = 35 + 10 = 45
        // With COUNTER: 45 × 2 = 90 to winner
        expect(result[0]).toBe(90);
        expect(result[1]).toBe(0);
      });
    });

    describe('No Trumps', () => {
      it('should award 35 game points for capot - taker wins (NORMAL)', () => {
        // Team 1 (taker) wins all tricks, no declarations (not allowed in No Trumps)
        const roundPoints = { 0: 0, 1: 260 };
        const declarationPoints = { 0: 0, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.NO_TRUMPS,
          BidMultiplier.NORMAL,
          false,
          true, // isCapot
          declarationPoints,
          1 // Team 1 is taker
        );

        // Taker wins CAPOT: Team 0: 0
        // Team 1: 35 (capot) + 0 (no declarations) = 35
        expect(result[0]).toBe(0);
        expect(result[1]).toBe(35);
      });

      it('should apply RECONTRE multiplier to capot - taker wins', () => {
        // Team 0 (taker) wins all tricks
        const roundPoints = { 0: 260, 1: 0 };
        const declarationPoints = { 0: 0, 1: 0 };
        const result = calculateGameScoreAddition(
          roundPoints,
          GameMode.NO_TRUMPS,
          BidMultiplier.RECONTRE,
          false,
          true, // isCapot
          declarationPoints,
          0 // Team 0 is taker
        );

        // Taker wins CAPOT: Before multiplier: Team 0 = 35 + 0 = 35
        // With RECONTRE: (35 + 0) × 4 = 140 to winner
        expect(result[0]).toBe(140);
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

  describe('CAPOT edge cases', () => {
    it('should apply CAPOT scoring when taker wins all 8 tricks', () => {
      // Taker (team 0) wins all tricks
      const trickPoints = { 0: 152, 1: 0 };
      const declarationPoints = { 0: 0, 1: 0 };

      const result = calculateRoundScore({
        trickPoints,
        declarationPoints,
        beloteCount: { 0: 0, 1: 0 },
        takerTeam: 0, // Team 0 is taker
        gameMode: GameMode.HEARTS,
        bidMultiplier: BidMultiplier.NORMAL,
        isCapot: true,
      });

      // CAPOT: taker made contract, normal scoring applies
      expect(result.scores[0]).toBe(152);
      expect(result.scores[1]).toBe(0);
      expect(result.isHanging).toBe(false);
    });

    it('should apply CAPOT scoring when defenders win all 8 tricks (CAPOT takes precedence over INSIDE)', () => {
      // Defenders (team 0) win all tricks, taker (team 1) has declarations
      const trickPoints = { 0: 152, 1: 0 };
      const declarationPoints = { 0: 0, 1: 20 };
      const beloteCount = { 0: 0, 1: 1 }; // Team 1 has 1 Belote

      const result = calculateRoundScore({
        trickPoints,
        declarationPoints,
        beloteCount,
        takerTeam: 1, // Team 1 is taker
        gameMode: GameMode.HEARTS,
        bidMultiplier: BidMultiplier.NORMAL,
        isCapot: true,
      });

      // CAPOT takes precedence over INSIDE
      // Team 0 gets trick points, Team 1 gets declarations + Belote
      expect(result.scores[0]).toBe(152);
      expect(result.scores[1]).toBe(40); // 20 declarations + 20 Belote
      expect(result.isHanging).toBe(false);
    });

    it('should apply CAPOT scoring in ALL_TRUMPS mode', () => {
      // Defenders (team 0) win all tricks in ALL_TRUMPS
      const trickPoints = { 0: 248, 1: 0 };
      const declarationPoints = { 0: 0, 1: 20 };
      const beloteCount = { 0: 0, 1: 1 }; // Team 1 has 1 Belote

      const result = calculateRoundScore({
        trickPoints,
        declarationPoints,
        beloteCount,
        takerTeam: 1, // Team 1 is taker
        gameMode: GameMode.ALL_TRUMPS,
        bidMultiplier: BidMultiplier.NORMAL,
        isCapot: true,
      });

      // CAPOT: Team 0 gets tricks, Team 1 gets declarations
      expect(result.scores[0]).toBe(248);
      expect(result.scores[1]).toBe(40);
      expect(result.isHanging).toBe(false);
    });

    it('should NOT apply INSIDE when CAPOT is true', () => {
      // This is the key test: CAPOT takes precedence over INSIDE
      const trickPoints = { 0: 152, 1: 0 };
      const declarationPoints = { 0: 0, 1: 20 };
      const beloteCount = { 0: 0, 1: 1 }; // Team 1 has 1 Belote

      // Without isCapot=true, this would be INSIDE (all points to team 0)
      const resultWithoutCapot = calculateRoundScore({
        trickPoints,
        declarationPoints,
        beloteCount,
        takerTeam: 1, // Team 1 is taker (failed contract)
        gameMode: GameMode.HEARTS,
        bidMultiplier: BidMultiplier.NORMAL,
        isCapot: false, // NOT capot
      });

      // INSIDE: all points go to defenders
      expect(resultWithoutCapot.scores[0]).toBe(192); // 152 + 20 + 20
      expect(resultWithoutCapot.scores[1]).toBe(0);

      // With isCapot=true, CAPOT scoring applies
      const resultWithCapot = calculateRoundScore({
        trickPoints,
        declarationPoints,
        beloteCount,
        takerTeam: 1, // Team 1 is taker
        gameMode: GameMode.HEARTS,
        bidMultiplier: BidMultiplier.NORMAL,
        isCapot: true,
      });

      // CAPOT: each team keeps their points
      expect(resultWithCapot.scores[0]).toBe(152);
      expect(resultWithCapot.scores[1]).toBe(40);
    });

    it('should handle multiple Belotes in ALL_TRUMPS mode', () => {
      // In ALL_TRUMPS, both teams can announce multiple Belotes (one per suit)
      const trickPoints = { 0: 130, 1: 128 };
      const declarationPoints = { 0: 20, 1: 0 };
      const beloteCount = { 0: 2, 1: 1 }; // Team 0 has 2 Belotes, Team 1 has 1

      const result = calculateRoundScore({
        trickPoints,
        declarationPoints,
        beloteCount,
        takerTeam: 0,
        gameMode: GameMode.ALL_TRUMPS,
        bidMultiplier: BidMultiplier.NORMAL,
        isCapot: false,
      });

      // Team 0: 130 (tricks) + 20 (declarations) + 40 (2 Belotes) = 190
      // Team 1: 128 (tricks) + 0 (declarations) + 20 (1 Belote) = 148
      // Team 0 made contract (190 > 129), so normal scoring
      expect(result.scores[0]).toBe(190);
      expect(result.scores[1]).toBe(148);
      expect(result.isHanging).toBe(false);
    });

    it('should apply CAPOT game points correctly - defenders win', () => {
      // Test the full flow: round points → game points with CAPOT
      // Team 0 (defenders) wins all tricks (258), Team 1 (taker) has 40 declarations
      const roundPoints = { 0: 258, 1: 40 };
      const declarationPoints = { 0: 0, 1: 40 };

      const gamePoints = calculateGameScoreAddition(
        roundPoints,
        GameMode.ALL_TRUMPS,
        BidMultiplier.NORMAL,
        false, // not hanging
        true, // isCapot
        declarationPoints,
        1 // Team 1 is taker
      );

      // Defenders win CAPOT (CAPOT + INSIDE): 35 base points
      // Winner gets: 35 (capot) + ALL declarations (40→40→4)
      // Loser gets: 0
      expect(gamePoints[0]).toBe(39); // 35 + 4
      expect(gamePoints[1]).toBe(0);
    });
  });

  describe('checkMatchWinner', () => {
    describe('normal match ending', () => {
      it('should return North-South as winner when they reach target score', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 151, [Team.EAST_WEST]: 100 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: false,
          targetScore: 151,
        });

        expect(result).toBe(Team.NORTH_SOUTH);
      });

      it('should return East-West as winner when they reach target score', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 100, [Team.EAST_WEST]: 151 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: false,
          targetScore: 151,
        });

        expect(result).toBe(Team.EAST_WEST);
      });

      it('should return null when neither team reached target score', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 140, [Team.EAST_WEST]: 130 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: false,
          targetScore: 151,
        });

        expect(result).toBeNull();
      });

      it('should use default target score of 151', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 151, [Team.EAST_WEST]: 100 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: false,
        });

        expect(result).toBe(Team.NORTH_SOUTH);
      });
    });

    describe('both teams above target score', () => {
      it('should return team with higher score when both are above target', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 180, [Team.EAST_WEST]: 160 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: false,
          targetScore: 151,
        });

        expect(result).toBe(Team.NORTH_SOUTH);
      });

      it('should return East-West when they have higher score and both above target', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 160, [Team.EAST_WEST]: 180 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: false,
          targetScore: 151,
        });

        expect(result).toBe(Team.EAST_WEST);
      });

      it('should handle exact tie when both above target (East-West wins on tie)', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 170, [Team.EAST_WEST]: 170 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: false,
          targetScore: 151,
        });

        // When tied, East-West wins (based on > comparison favoring second team)
        expect(result).toBe(Team.EAST_WEST);
      });
    });

    describe('capot round blocking', () => {
      it('should return null when last round was capot, even if team reached target', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 200, [Team.EAST_WEST]: 50 },
          lastRoundWasCapot: true,
          lastRoundWasHanging: false,
          targetScore: 151,
        });

        expect(result).toBeNull();
      });

      it('should return null when last round was capot and both teams above target', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 180, [Team.EAST_WEST]: 160 },
          lastRoundWasCapot: true,
          lastRoundWasHanging: false,
          targetScore: 151,
        });

        expect(result).toBeNull();
      });
    });

    describe('hanging round blocking', () => {
      it('should return null when last round was hanging, even if team reached target', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 200, [Team.EAST_WEST]: 50 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: true,
          targetScore: 151,
        });

        expect(result).toBeNull();
      });

      it('should return null when last round was hanging and both teams above target', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 180, [Team.EAST_WEST]: 160 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: true,
          targetScore: 151,
        });

        expect(result).toBeNull();
      });
    });

    describe('both capot and hanging', () => {
      it('should return null when both flags are true', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 200, [Team.EAST_WEST]: 50 },
          lastRoundWasCapot: true,
          lastRoundWasHanging: true,
          targetScore: 151,
        });

        expect(result).toBeNull();
      });
    });

    describe('custom target scores', () => {
      it('should work with custom target score of 500', () => {
        const result = checkMatchWinner({
          teamScores: { [Team.NORTH_SOUTH]: 500, [Team.EAST_WEST]: 400 },
          lastRoundWasCapot: false,
          lastRoundWasHanging: false,
          targetScore: 500,
        });

        expect(result).toBe(Team.NORTH_SOUTH);
      });
    });
  });
});
