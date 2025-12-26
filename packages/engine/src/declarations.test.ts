import {
  findSequences,
  findCarres,
  findAllDeclarations,
  compareDeclarations,
  validateDeclarations,
} from './declarations';
import { Card, Suit, Rank, DeclarationType } from './types';

describe('declarations', () => {
  describe('findSequences', () => {
    it('should find a tierce (3 consecutive cards)', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.SPADES, rank: Rank.EIGHT },
        { suit: Suit.SPADES, rank: Rank.NINE },
        { suit: Suit.HEARTS, rank: Rank.ACE },
      ];

      const sequences = findSequences(hand);
      expect(sequences).toHaveLength(1);
      expect(sequences[0].type).toBe(DeclarationType.TIERCE);
      expect(sequences[0].points).toBe(20);
      expect(sequences[0].cards).toHaveLength(3);
    });

    it('should find a quarte (4 consecutive cards)', () => {
      const hand: Card[] = [
        { suit: Suit.HEARTS, rank: Rank.TEN },
        { suit: Suit.HEARTS, rank: Rank.JACK },
        { suit: Suit.HEARTS, rank: Rank.QUEEN },
        { suit: Suit.HEARTS, rank: Rank.KING },
      ];

      const sequences = findSequences(hand);
      expect(sequences).toHaveLength(1);
      expect(sequences[0].type).toBe(DeclarationType.QUARTE);
      expect(sequences[0].points).toBe(50);
      expect(sequences[0].cards).toHaveLength(4);
    });

    it('should find a quinte (5 consecutive cards)', () => {
      const hand: Card[] = [
        { suit: Suit.CLUBS, rank: Rank.QUEEN },
        { suit: Suit.CLUBS, rank: Rank.TEN },
        { suit: Suit.CLUBS, rank: Rank.JACK },
        { suit: Suit.CLUBS, rank: Rank.KING },
        { suit: Suit.CLUBS, rank: Rank.ACE },
      ];

      const sequences = findSequences(hand);
      expect(sequences).toHaveLength(1);
      expect(sequences[0].type).toBe(DeclarationType.QUINTE);
      expect(sequences[0].points).toBe(100);
      expect(sequences[0].cards).toHaveLength(5);
    });

    it('should find multiple sequences in different suits', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.SPADES, rank: Rank.EIGHT },
        { suit: Suit.SPADES, rank: Rank.NINE },
        { suit: Suit.HEARTS, rank: Rank.TEN },
        { suit: Suit.HEARTS, rank: Rank.JACK },
        { suit: Suit.HEARTS, rank: Rank.QUEEN },
      ];

      const sequences = findSequences(hand);
      expect(sequences).toHaveLength(2);
      expect(sequences.every((s) => s.type === DeclarationType.TIERCE)).toBe(true);
    });

    it('should find multiple sequences in the same suit when separated', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.SPADES, rank: Rank.EIGHT },
        { suit: Suit.SPADES, rank: Rank.NINE },
        // Gap here (no 10)
        { suit: Suit.SPADES, rank: Rank.JACK },
        { suit: Suit.SPADES, rank: Rank.QUEEN },
        { suit: Suit.SPADES, rank: Rank.KING },
      ];

      const sequences = findSequences(hand);
      expect(sequences).toHaveLength(2);
      expect(sequences.every((s) => s.type === DeclarationType.TIERCE)).toBe(true);
    });

    it('should not find sequences with less than 3 cards', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.SPADES, rank: Rank.EIGHT },
        { suit: Suit.HEARTS, rank: Rank.ACE },
      ];

      const sequences = findSequences(hand);
      expect(sequences).toHaveLength(0);
    });

    it('should not find sequences with non-consecutive cards', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.SPADES, rank: Rank.NINE },
        { suit: Suit.SPADES, rank: Rank.JACK },
      ];

      const sequences = findSequences(hand);
      expect(sequences).toHaveLength(0);
    });

    it('should handle a quinte (6+ consecutive cards) as quinte', () => {
      const hand: Card[] = [
        { suit: Suit.DIAMONDS, rank: Rank.NINE },
        { suit: Suit.DIAMONDS, rank: Rank.TEN },
        { suit: Suit.DIAMONDS, rank: Rank.JACK },
        { suit: Suit.DIAMONDS, rank: Rank.QUEEN },
        { suit: Suit.DIAMONDS, rank: Rank.KING },
        { suit: Suit.DIAMONDS, rank: Rank.ACE },
      ];

      const sequences = findSequences(hand);
      expect(sequences).toHaveLength(1);
      expect(sequences[0].type).toBe(DeclarationType.QUINTE);
      expect(sequences[0].points).toBe(100);
      expect(sequences[0].cards).toHaveLength(6);
    });
  });

  describe('findCarres', () => {
    it('should find carré of Jacks (200 points)', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.JACK },
        { suit: Suit.HEARTS, rank: Rank.JACK },
        { suit: Suit.DIAMONDS, rank: Rank.JACK },
        { suit: Suit.CLUBS, rank: Rank.JACK },
      ];

      const carres = findCarres(hand);
      expect(carres).toHaveLength(1);
      expect(carres[0].type).toBe(DeclarationType.CARRE);
      expect(carres[0].points).toBe(200);
      expect(carres[0].cards).toHaveLength(4);
    });

    it('should find carré of Nines (150 points)', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.NINE },
        { suit: Suit.HEARTS, rank: Rank.NINE },
        { suit: Suit.DIAMONDS, rank: Rank.NINE },
        { suit: Suit.CLUBS, rank: Rank.NINE },
      ];

      const carres = findCarres(hand);
      expect(carres).toHaveLength(1);
      expect(carres[0].points).toBe(150);
    });

    it('should find carré of Aces (100 points)', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.ACE },
        { suit: Suit.HEARTS, rank: Rank.ACE },
        { suit: Suit.DIAMONDS, rank: Rank.ACE },
        { suit: Suit.CLUBS, rank: Rank.ACE },
      ];

      const carres = findCarres(hand);
      expect(carres).toHaveLength(1);
      expect(carres[0].points).toBe(100);
    });

    it('should find carré of Tens (100 points)', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.TEN },
        { suit: Suit.HEARTS, rank: Rank.TEN },
        { suit: Suit.DIAMONDS, rank: Rank.TEN },
        { suit: Suit.CLUBS, rank: Rank.TEN },
      ];

      const carres = findCarres(hand);
      expect(carres).toHaveLength(1);
      expect(carres[0].points).toBe(100);
    });

    it('should find carré of Kings (100 points)', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.KING },
        { suit: Suit.HEARTS, rank: Rank.KING },
        { suit: Suit.DIAMONDS, rank: Rank.KING },
        { suit: Suit.CLUBS, rank: Rank.KING },
      ];

      const carres = findCarres(hand);
      expect(carres).toHaveLength(1);
      expect(carres[0].points).toBe(100);
    });

    it('should find carré of Queens (100 points)', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.QUEEN },
        { suit: Suit.HEARTS, rank: Rank.QUEEN },
        { suit: Suit.DIAMONDS, rank: Rank.QUEEN },
        { suit: Suit.CLUBS, rank: Rank.QUEEN },
      ];

      const carres = findCarres(hand);
      expect(carres).toHaveLength(1);
      expect(carres[0].points).toBe(100);
    });

    it('should not find carré of Sevens (0 points)', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.HEARTS, rank: Rank.SEVEN },
        { suit: Suit.DIAMONDS, rank: Rank.SEVEN },
        { suit: Suit.CLUBS, rank: Rank.SEVEN },
      ];

      const carres = findCarres(hand);
      expect(carres).toHaveLength(0);
    });

    it('should not find carré of Eights (0 points)', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.EIGHT },
        { suit: Suit.HEARTS, rank: Rank.EIGHT },
        { suit: Suit.DIAMONDS, rank: Rank.EIGHT },
        { suit: Suit.CLUBS, rank: Rank.EIGHT },
      ];

      const carres = findCarres(hand);
      expect(carres).toHaveLength(0);
    });

    it('should not find carré with less than 4 cards', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.JACK },
        { suit: Suit.HEARTS, rank: Rank.JACK },
        { suit: Suit.DIAMONDS, rank: Rank.JACK },
      ];

      const carres = findCarres(hand);
      expect(carres).toHaveLength(0);
    });
  });

  describe('findAllDeclarations', () => {
    it('should find both sequences and carres', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.JACK },
        { suit: Suit.HEARTS, rank: Rank.JACK },
        { suit: Suit.DIAMONDS, rank: Rank.JACK },
        { suit: Suit.CLUBS, rank: Rank.JACK },
        { suit: Suit.HEARTS, rank: Rank.SEVEN },
        { suit: Suit.HEARTS, rank: Rank.EIGHT },
        { suit: Suit.HEARTS, rank: Rank.NINE },
      ];

      const declarations = findAllDeclarations(hand);
      expect(declarations).toHaveLength(2); // 1 carré + 1 tierce
      expect(declarations.some((d) => d.type === DeclarationType.CARRE)).toBe(true);
      expect(declarations.some((d) => d.type === DeclarationType.TIERCE)).toBe(true);
    });

    it('should return empty array for hand with no declarations', () => {
      const hand: Card[] = [
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.HEARTS, rank: Rank.NINE },
        { suit: Suit.DIAMONDS, rank: Rank.JACK },
        { suit: Suit.CLUBS, rank: Rank.KING },
      ];

      const declarations = findAllDeclarations(hand);
      expect(declarations).toHaveLength(0);
    });
  });

  describe('compareDeclarations', () => {
    it('should rank Quinte > Quarte', () => {
      const quinte = {
        type: DeclarationType.QUINTE,
        cards: [
          { suit: Suit.SPADES, rank: Rank.SEVEN },
          { suit: Suit.SPADES, rank: Rank.EIGHT },
          { suit: Suit.SPADES, rank: Rank.NINE },
          { suit: Suit.SPADES, rank: Rank.TEN },
          { suit: Suit.SPADES, rank: Rank.JACK },
        ],
        points: 100,
      };

      const quarte = {
        type: DeclarationType.QUARTE,
        cards: [
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.ACE },
          { suit: Suit.HEARTS, rank: Rank.TEN },
        ],
        points: 50,
      };

      expect(compareDeclarations(quinte, quarte)).toBeGreaterThan(0);
      expect(compareDeclarations(quarte, quinte)).toBeLessThan(0);
    });

    it('should rank Quarte > Tierce', () => {
      const quarte = {
        type: DeclarationType.QUARTE,
        cards: [
          { suit: Suit.SPADES, rank: Rank.SEVEN },
          { suit: Suit.SPADES, rank: Rank.EIGHT },
          { suit: Suit.SPADES, rank: Rank.NINE },
          { suit: Suit.SPADES, rank: Rank.TEN },
        ],
        points: 50,
      };

      const tierce = {
        type: DeclarationType.TIERCE,
        cards: [
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.ACE },
        ],
        points: 20,
      };

      expect(compareDeclarations(quarte, tierce)).toBeGreaterThan(0);
      expect(compareDeclarations(tierce, quarte)).toBeLessThan(0);
    });

    it('should rank Quinte > Tierce', () => {
      const quinte = {
        type: DeclarationType.QUINTE,
        cards: [
          { suit: Suit.SPADES, rank: Rank.SEVEN },
          { suit: Suit.SPADES, rank: Rank.EIGHT },
          { suit: Suit.SPADES, rank: Rank.NINE },
          { suit: Suit.SPADES, rank: Rank.TEN },
          { suit: Suit.SPADES, rank: Rank.JACK },
        ],
        points: 100,
      };

      const tierce = {
        type: DeclarationType.TIERCE,
        cards: [
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.ACE },
        ],
        points: 20,
      };

      expect(compareDeclarations(quinte, tierce)).toBeGreaterThan(0);
      expect(compareDeclarations(tierce, quinte)).toBeLessThan(0);
    });

    it('should compare same type sequences by highest card', () => {
      const tierceAceHigh = {
        type: DeclarationType.TIERCE,
        cards: [
          { suit: Suit.SPADES, rank: Rank.QUEEN },
          { suit: Suit.SPADES, rank: Rank.KING },
          { suit: Suit.SPADES, rank: Rank.ACE },
        ],
        points: 20,
      };

      const tierceNineHigh = {
        type: DeclarationType.TIERCE,
        cards: [
          { suit: Suit.HEARTS, rank: Rank.SEVEN },
          { suit: Suit.HEARTS, rank: Rank.EIGHT },
          { suit: Suit.HEARTS, rank: Rank.NINE },
        ],
        points: 20,
      };

      expect(compareDeclarations(tierceAceHigh, tierceNineHigh)).toBeGreaterThan(0);
      expect(compareDeclarations(tierceNineHigh, tierceAceHigh)).toBeLessThan(0);
    });

    it('should return 0 for same type sequences with same highest card', () => {
      const tierce1 = {
        type: DeclarationType.TIERCE,
        cards: [
          { suit: Suit.SPADES, rank: Rank.QUEEN },
          { suit: Suit.SPADES, rank: Rank.KING },
          { suit: Suit.SPADES, rank: Rank.ACE },
        ],
        points: 20,
      };

      const tierce2 = {
        type: DeclarationType.TIERCE,
        cards: [
          { suit: Suit.HEARTS, rank: Rank.QUEEN },
          { suit: Suit.HEARTS, rank: Rank.KING },
          { suit: Suit.HEARTS, rank: Rank.ACE },
        ],
        points: 20,
      };

      expect(compareDeclarations(tierce1, tierce2)).toBe(0);
    });

    it('should compare Carré by points', () => {
      const carreJacks = {
        type: DeclarationType.CARRE,
        cards: [],
        points: 200,
      };

      const carreNines = {
        type: DeclarationType.CARRE,
        cards: [],
        points: 150,
      };

      const carreAces = {
        type: DeclarationType.CARRE,
        cards: [],
        points: 100,
      };

      expect(compareDeclarations(carreJacks, carreNines)).toBeGreaterThan(0);
      expect(compareDeclarations(carreNines, carreJacks)).toBeLessThan(0);
      expect(compareDeclarations(carreNines, carreAces)).toBeGreaterThan(0);
      expect(compareDeclarations(carreAces, carreNines)).toBeLessThan(0);
    });
  });

  describe('validateDeclarations', () => {
    describe('empty and single declarations', () => {
      it('should accept empty declarations array', () => {
        const result = validateDeclarations([]);
        expect(result.valid).toBe(true);
      });

      it('should accept single declaration', () => {
        const declarations = [
          {
            type: DeclarationType.QUINTE,
            cards: [
              { suit: Suit.HEARTS, rank: Rank.TEN },
              { suit: Suit.HEARTS, rank: Rank.JACK },
              { suit: Suit.HEARTS, rank: Rank.QUEEN },
              { suit: Suit.HEARTS, rank: Rank.KING },
              { suit: Suit.HEARTS, rank: Rank.ACE },
            ],
            points: 100,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(true);
      });
    });

    describe('tierce and tierce', () => {
      it('should accept with unique cards', () => {
        const declarations = [
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.SEVEN },
              { suit: Suit.SPADES, rank: Rank.EIGHT },
              { suit: Suit.SPADES, rank: Rank.NINE },
            ],
            points: 20,
          },
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.HEARTS, rank: Rank.JACK },
              { suit: Suit.HEARTS, rank: Rank.QUEEN },
              { suit: Suit.HEARTS, rank: Rank.KING },
            ],
            points: 20,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(true);
      });

      it('should reject with shared card', () => {
        const declarations = [
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.SEVEN },
              { suit: Suit.SPADES, rank: Rank.EIGHT },
              { suit: Suit.SPADES, rank: Rank.NINE },
            ],
            points: 20,
          },
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.NINE }, // Duplicate!
              { suit: Suit.SPADES, rank: Rank.TEN },
              { suit: Suit.SPADES, rank: Rank.JACK },
            ],
            points: 20,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(false);
        expect(result.reason).toContain('9 of SPADES');
        expect(result.reason).toContain('multiple declarations');
      });
    });

    describe('tierce and quarte', () => {
      it('should accept with unique cards', () => {
        const declarations = [
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.SEVEN },
              { suit: Suit.SPADES, rank: Rank.EIGHT },
              { suit: Suit.SPADES, rank: Rank.NINE },
            ],
            points: 20,
          },
          {
            type: DeclarationType.QUARTE,
            cards: [
              { suit: Suit.HEARTS, rank: Rank.JACK },
              { suit: Suit.HEARTS, rank: Rank.QUEEN },
              { suit: Suit.HEARTS, rank: Rank.KING },
              { suit: Suit.HEARTS, rank: Rank.ACE },
            ],
            points: 50,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(true);
      });

      it('should reject with shared card', () => {
        const declarations = [
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.NINE },
              { suit: Suit.SPADES, rank: Rank.TEN },
              { suit: Suit.SPADES, rank: Rank.JACK },
            ],
            points: 20,
          },
          {
            type: DeclarationType.QUARTE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.JACK }, // Duplicate!
              { suit: Suit.SPADES, rank: Rank.QUEEN },
              { suit: Suit.SPADES, rank: Rank.KING },
              { suit: Suit.SPADES, rank: Rank.ACE },
            ],
            points: 50,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(false);
        expect(result.reason).toContain('J of SPADES');
        expect(result.reason).toContain('multiple declarations');
      });
    });

    describe('tierce and quinte', () => {
      it('should accept with unique cards', () => {
        const declarations = [
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.HEARTS, rank: Rank.SEVEN },
              { suit: Suit.HEARTS, rank: Rank.EIGHT },
              { suit: Suit.HEARTS, rank: Rank.NINE },
            ],
            points: 20,
          },
          {
            type: DeclarationType.QUINTE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.TEN },
              { suit: Suit.SPADES, rank: Rank.JACK },
              { suit: Suit.SPADES, rank: Rank.QUEEN },
              { suit: Suit.SPADES, rank: Rank.KING },
              { suit: Suit.SPADES, rank: Rank.ACE },
            ],
            points: 100,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(true);
      });

      it('should reject with shared card', () => {
        const declarations = [
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.TEN },
              { suit: Suit.SPADES, rank: Rank.JACK },
              { suit: Suit.SPADES, rank: Rank.QUEEN },
            ],
            points: 20,
          },
          {
            type: DeclarationType.QUINTE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.TEN }, // Duplicate!
              { suit: Suit.SPADES, rank: Rank.JACK }, // Duplicate!
              { suit: Suit.SPADES, rank: Rank.QUEEN }, // Duplicate!
              { suit: Suit.SPADES, rank: Rank.KING },
              { suit: Suit.SPADES, rank: Rank.ACE },
            ],
            points: 100,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(false);
        expect(result.reason).toContain('10 of SPADES');
        expect(result.reason).toContain('multiple declarations');
      });
    });

    describe('tierce and carre', () => {
      it('should accept with unique cards', () => {
        const declarations = [
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.SEVEN },
              { suit: Suit.SPADES, rank: Rank.EIGHT },
              { suit: Suit.SPADES, rank: Rank.NINE },
            ],
            points: 20,
          },
          {
            type: DeclarationType.CARRE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.JACK },
              { suit: Suit.HEARTS, rank: Rank.JACK },
              { suit: Suit.DIAMONDS, rank: Rank.JACK },
              { suit: Suit.CLUBS, rank: Rank.JACK },
            ],
            points: 200,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(true);
      });

      it('should reject with shared card', () => {
        const declarations = [
          {
            type: DeclarationType.TIERCE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.ACE },
              { suit: Suit.SPADES, rank: Rank.KING },
              { suit: Suit.SPADES, rank: Rank.QUEEN },
            ],
            points: 20,
          },
          {
            type: DeclarationType.CARRE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.ACE }, // Duplicate!
              { suit: Suit.HEARTS, rank: Rank.ACE },
              { suit: Suit.DIAMONDS, rank: Rank.ACE },
              { suit: Suit.CLUBS, rank: Rank.ACE },
            ],
            points: 100,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(false);
        expect(result.reason).toContain('A of SPADES');
        expect(result.reason).toContain('multiple declarations');
      });
    });

    describe('quarte and quinte', () => {
      // (not possible without shared card as 4 + 5 > 8)
      it('should reject with shared card', () => {
        const declarations = [
          {
            type: DeclarationType.QUARTE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.NINE },
              { suit: Suit.SPADES, rank: Rank.TEN },
              { suit: Suit.SPADES, rank: Rank.JACK },
              { suit: Suit.SPADES, rank: Rank.QUEEN },
            ],
            points: 50,
          },
          {
            type: DeclarationType.QUINTE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.TEN }, // Duplicate!
              { suit: Suit.SPADES, rank: Rank.JACK }, // Duplicate!
              { suit: Suit.SPADES, rank: Rank.QUEEN }, // Duplicate!
              { suit: Suit.SPADES, rank: Rank.KING },
              { suit: Suit.SPADES, rank: Rank.ACE },
            ],
            points: 100,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(false);
        expect(result.reason).toContain('10 of SPADES');
        expect(result.reason).toContain('multiple declarations');
      });
    });

    describe('quarte and carre', () => {
      it('should accept with unique cards', () => {
        // Hand: A♠ A♥ A♦ A♣ K♠ Q♠ J♠ 10♠
        // Valid: Carré of Aces + Quarte (K-Q-J-10)
        const declarations = [
          {
            type: DeclarationType.CARRE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.ACE },
              { suit: Suit.HEARTS, rank: Rank.ACE },
              { suit: Suit.DIAMONDS, rank: Rank.ACE },
              { suit: Suit.CLUBS, rank: Rank.ACE },
            ],
            points: 100,
          },
          {
            type: DeclarationType.QUARTE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.KING },
              { suit: Suit.SPADES, rank: Rank.QUEEN },
              { suit: Suit.SPADES, rank: Rank.JACK },
              { suit: Suit.SPADES, rank: Rank.TEN },
            ],
            points: 50,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(true);
      });

      it('should reject with shared card', () => {
        const declarations = [
          {
            type: DeclarationType.QUARTE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.ACE },
              { suit: Suit.SPADES, rank: Rank.KING },
              { suit: Suit.SPADES, rank: Rank.QUEEN },
              { suit: Suit.SPADES, rank: Rank.JACK },
            ],
            points: 50,
          },
          {
            type: DeclarationType.CARRE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.ACE }, // Duplicate!
              { suit: Suit.HEARTS, rank: Rank.ACE },
              { suit: Suit.DIAMONDS, rank: Rank.ACE },
              { suit: Suit.CLUBS, rank: Rank.ACE },
            ],
            points: 100,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(false);
        expect(result.reason).toContain('A of SPADES');
        expect(result.reason).toContain('multiple declarations');
      });
    });

    describe('quinte and carre', () => {
      // (not possible without shared card as 5 + 4 > 8)
      it('should reject with shared card ', () => {
        // Hand: A♠ A♥ A♦ A♣ K♠ Q♠ J♠ 10♠
        // Invalid: Carré of Aces + Quinte (A-K-Q-J-10) - A♠ used in both
        const declarations = [
          {
            type: DeclarationType.CARRE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.ACE },
              { suit: Suit.HEARTS, rank: Rank.ACE },
              { suit: Suit.DIAMONDS, rank: Rank.ACE },
              { suit: Suit.CLUBS, rank: Rank.ACE },
            ],
            points: 100,
          },
          {
            type: DeclarationType.QUINTE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.ACE }, // Duplicate!
              { suit: Suit.SPADES, rank: Rank.KING },
              { suit: Suit.SPADES, rank: Rank.QUEEN },
              { suit: Suit.SPADES, rank: Rank.JACK },
              { suit: Suit.SPADES, rank: Rank.TEN },
            ],
            points: 100,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(false);
        expect(result.reason).toContain('A of SPADES');
        expect(result.reason).toContain('multiple declarations');
      });
    });

    describe('carre and carre', () => {
      it('should accept with unique cards', () => {
        // Hand: A♠ A♥ A♦ A♣ J♠ J♥ J♦ J♣
        // Valid: Carré of Aces + Carré of Jacks
        const declarations = [
          {
            type: DeclarationType.CARRE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.ACE },
              { suit: Suit.HEARTS, rank: Rank.ACE },
              { suit: Suit.DIAMONDS, rank: Rank.ACE },
              { suit: Suit.CLUBS, rank: Rank.ACE },
            ],
            points: 100,
          },
          {
            type: DeclarationType.CARRE,
            cards: [
              { suit: Suit.SPADES, rank: Rank.JACK },
              { suit: Suit.HEARTS, rank: Rank.JACK },
              { suit: Suit.DIAMONDS, rank: Rank.JACK },
              { suit: Suit.CLUBS, rank: Rank.JACK },
            ],
            points: 200,
          },
        ];

        const result = validateDeclarations(declarations);
        expect(result.valid).toBe(true);
      });
    });
  });
});
