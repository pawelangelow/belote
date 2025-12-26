import {
  Card,
  Suit,
  Rank,
  Declaration,
  DeclarationType,
  RANK_ORDER_SEQUENCE,
  GameMode,
} from './types';

// Sort cards by sequence order (always 7-8-9-10-J-Q-K-A)
const sortForSequence = (a: Card, b: Card) =>
  RANK_ORDER_SEQUENCE.indexOf(a.rank) - RANK_ORDER_SEQUENCE.indexOf(b.rank);

const groupCardsBy = <K extends Suit | Rank>(
  hand: Card[],
  keyFn: (card: Card) => K
): Map<K, Card[]> => {
  const groups = new Map<K, Card[]>();
  for (const card of hand) {
    const key = keyFn(card);
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(card);
  }
  return groups;
};

export const findSequences = (hand: Card[]): Declaration[] => {
  const declarations: Declaration[] = [];

  const cardsBySuit = groupCardsBy(hand, (card) => card.suit);

  for (const cards of cardsBySuit.values()) {
    // Skip suits with less than 3 cards
    if (cards.length < 3) continue;

    const sortedCards = cards.sort(sortForSequence);

    // Find consecutive sequences
    let currentSequence: Card[] = [sortedCards[0]];

    for (let i = 1; i < sortedCards.length; i++) {
      const prevIndex = RANK_ORDER_SEQUENCE.indexOf(sortedCards[i - 1].rank);
      const currIndex = RANK_ORDER_SEQUENCE.indexOf(sortedCards[i].rank);

      if (currIndex === prevIndex + 1) {
        currentSequence.push(sortedCards[i]);
      } else {
        // Check if current sequence is valid (3+ cards)
        if (currentSequence.length >= 3) {
          declarations.push(createSequenceDeclaration(currentSequence));
        }
        currentSequence = [sortedCards[i]];
      }
    }

    // Check final sequence
    if (currentSequence.length >= 3) {
      declarations.push(createSequenceDeclaration(currentSequence));
    }
  }

  return declarations;
};

const createSequenceDeclaration = (cards: Card[]): Declaration => {
  let type: DeclarationType;
  let points: number;

  if (cards.length === 3) {
    type = DeclarationType.TIERCE;
    points = 20;
  } else if (cards.length === 4) {
    type = DeclarationType.QUARTE;
    points = 50;
  } else {
    type = DeclarationType.QUINTE;
    points = 100;
  }

  return { type, cards: [...cards], points };
};

export const findCarres = (hand: Card[]): Declaration[] => {
  const declarations: Declaration[] = [];

  const cardsByRank = groupCardsBy(hand, (card) => card.rank);

  // Check for four of a kind
  for (const [rank, cards] of cardsByRank) {
    if (cards.length === 4) {
      const points = getCarrePoints(rank);
      if (points > 0) {
        declarations.push({
          type: DeclarationType.CARRE,
          cards: [...cards],
          points,
        });
      }
    }
  }

  return declarations;
};

const getCarrePoints = (rank: Rank): number => {
  switch (rank) {
    case Rank.JACK:
      return 200;
    case Rank.NINE:
      return 150;
    case Rank.ACE:
    case Rank.TEN:
    case Rank.KING:
    case Rank.QUEEN:
      return 100;
    default:
      return 0; // 7s and 8s don't count
  }
};

export const findAllDeclarations = (hand: Card[]): Declaration[] => {
  const sequences = findSequences(hand);
  const carres = findCarres(hand);
  return [...sequences, ...carres];
};

/**
 * Compares two declarations to determine which is stronger
 * Returns positive if decl1 is stronger, negative if decl2 is stronger, 0 if equal
 *
 * For sequences (Tierce, Quarte, Quinte):
 * - First compare by type: Quinte > Quarte > Tierce
 * - Same type → compare by highest card
 * - Same highest card = tie (return 0)
 *
 * For Carré:
 * - Compare by points (J=200, 9=150, A/10/K/Q=100)
 *
 * Note: Sequences and Carrés are never compared against each other (they are independent)
 */
export function compareDeclarations(decl1: Declaration, decl2: Declaration): number {
  const isDecl1Carre = decl1.type === DeclarationType.CARRE;
  const isDecl2Carre = decl2.type === DeclarationType.CARRE;

  // Both are Carrés - compare by points
  if (isDecl1Carre && isDecl2Carre) {
    return decl1.points - decl2.points;
  }

  // Both are sequences - compare by type, then by highest card
  if (!isDecl1Carre && !isDecl2Carre) {
    const typeOrder = {
      [DeclarationType.TIERCE]: 1,
      [DeclarationType.QUARTE]: 2,
      [DeclarationType.QUINTE]: 3,
    };

    const type1Order =
      typeOrder[
        decl1.type as DeclarationType.TIERCE | DeclarationType.QUARTE | DeclarationType.QUINTE
      ];
    const type2Order =
      typeOrder[
        decl2.type as DeclarationType.TIERCE | DeclarationType.QUARTE | DeclarationType.QUINTE
      ];

    // Different types - higher type wins
    if (type1Order !== type2Order) {
      return type1Order - type2Order;
    }

    // Same type - compare by highest card (using sequence order)
    const decl1High = getHighestCard(decl1.cards);
    const decl2High = getHighestCard(decl2.cards);

    const rank1Index = RANK_ORDER_SEQUENCE.indexOf(decl1High.rank);
    const rank2Index = RANK_ORDER_SEQUENCE.indexOf(decl2High.rank);

    return rank1Index - rank2Index;
  }

  // Invalid: comparing Carré with sequence
  throw new Error('Cannot compare Carré with sequences - they are independent declaration types');
}

const getHighestCard = (cards: Card[]): Card =>
  cards.reduce((highest, card) => {
    const highestIndex = RANK_ORDER_SEQUENCE.indexOf(highest.rank);
    const cardIndex = RANK_ORDER_SEQUENCE.indexOf(card.rank);
    return cardIndex > highestIndex ? card : highest;
  });

export const canMakeDeclarations = (
  completedTricks: number,
  gameMode: GameMode
): { valid: boolean; reason?: string } => {
  // TODO: implement declarations deny (a.k.a. east declared sequences, north declares higher sequence, west can't declares lower sequence)
  // Declarations can only be made during the first trick
  if (completedTricks > 0) {
    return { valid: false, reason: 'Declarations can only be made during the first trick' };
  }

  // No declarations allowed in No Trumps mode
  if (gameMode === GameMode.NO_TRUMPS) {
    return { valid: false, reason: 'No declarations are allowed in No Trumps mode' };
  }

  return { valid: true };
};

export const validateDeclarationCards = (
  declarations: Declaration[],
  hand: Card[]
): { valid: boolean; reason?: string } => {
  for (const declaration of declarations) {
    for (const card of declaration.cards) {
      const hasCard = hand.some((c) => c.suit === card.suit && c.rank === card.rank);
      if (!hasCard) {
        return {
          valid: false,
          reason: `Card ${card.rank} of ${card.suit} is not in player's hand`,
        };
      }
    }
  }
  return { valid: true };
};

export const validateDeclarations = (
  declarations: Declaration[]
): {
  valid: boolean;
  reason?: string;
} => {
  const usedCards = new Set<string>();

  for (const declaration of declarations) {
    for (const card of declaration.cards) {
      const cardKey = `${card.suit}-${card.rank}`;

      if (usedCards.has(cardKey)) {
        return {
          valid: false,
          reason: `Card ${card.rank} of ${card.suit} is used in multiple declarations`,
        };
      }

      usedCards.add(cardKey);
    }
  }

  return { valid: true };
};
