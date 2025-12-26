# @belote/engine

Core game engine for the classic 4-player French Belote card game.

## Features

- ✅ Complete game state management
- ✅ Bidding phase with game mode hierarchy and Counter/Recontre
- ✅ Declaration system (sequences, carrés, and Belote)
- ✅ Trick-taking with proper card play validation
- ✅ Comprehensive scoring system with all edge cases
- ✅ Full TypeScript support with type safety

## Installation

```bash
npm install @belote/engine
```

## Quick Start

```typescript
import {
  createGame,
  makeBid,
  playCard,
  getPlayerView,
  Player,        // Optional: Use semantic player names
  BidActionType,
  GameMode,
} from '@belote/engine';

// Create a new game (using Player enum for readability)
const game = createGame(Player.SOUTH); // or use 0 for numeric

// Make bids
const gameAfterBid = makeBid(game, Player.WEST, {
  type: BidActionType.BID,
  mode: GameMode.HEARTS,
});

// Play cards (with optional declarations on first trick)
const gameAfterPlay = playCard(gameAfterBid, player, card, declarations);

// Get player-specific view (hides other players' hands)
const playerView = getPlayerView(game, Player.SOUTH);
```

### Player and Team Enums

For better code readability, you can use semantic enums instead of numbers:

```typescript
import { Player, Team, getPlayerTeam, areTeammates } from '@belote/engine';

// Players (clockwise seating)
Player.SOUTH  // 0 - Bottom (dealer position)
Player.WEST   // 1 - Left of dealer
Player.NORTH  // 2 - Top (across from dealer)
Player.EAST   // 3 - Right of dealer

// Teams
Team.NORTH_SOUTH  // 0 - Players SOUTH (0) and NORTH (2)
Team.EAST_WEST    // 1 - Players WEST (1) and EAST (3)

// Helper functions work with both enums and numbers
const team = getPlayerTeam(Player.SOUTH);  // Returns Team.NORTH_SOUTH
const teammates = areTeammates(Player.SOUTH, Player.NORTH);  // true
```

## Game Flow

1. **Bidding Phase** - Players bid to determine game mode and contract
2. **Playing Phase** - 8 tricks of card play (declarations made during first trick)
3. **Finished** - Scoring and round completion

## Rules

For complete game rules including all edge cases, see **[RULES.md](./RULES.md)**.

Quick summary:
- **Bidding**: Game mode hierarchy (Clubs → Diamonds → Hearts → Spades → No Trumps → All Trumps), Counter/Recontre multipliers
- **Declarations**: Sequences (Tierce/Quarte/Quinte), Carrés, Belote - made during first trick
- **Card Play**: Trump requirements, overtrumping, different rules for each game mode
- **Scoring**: Contract thresholds, rounding rules, hanging games, multipliers

---

## API Reference

### Core Functions

#### `createGame(dealer?: Player): GameState`

Creates a new game with shuffled and dealt cards.

```typescript
const game = createGame(Player.SOUTH); // South is dealer
```

#### `makeBid(state: GameState, player: Player, bid: BidAction): GameState`

Processes a bid action.

```typescript
// Bid for a game mode
const game1 = makeBid(game, Player.WEST, {
  type: BidActionType.BID,
  mode: GameMode.HEARTS,
});

// Pass
const game2 = makeBid(game1, Player.NORTH, {
  type: BidActionType.PASS,
});

// Counter
const game3 = makeBid(game2, Player.EAST, {
  type: BidActionType.COUNTER,
});

// Recontre
const game4 = makeBid(game3, Player.WEST, {
  type: BidActionType.RECONTRE,
});
```

#### `playCard(state: GameState, player: Player, card: Card, declarations?: Declaration[]): GameState`

Plays a card and optionally declares during the first trick.

```typescript
// Play without declarations
const game1 = playCard(game, Player.SOUTH, {
  suit: Suit.HEARTS,
  rank: Rank.ACE,
});

// Play with declarations (first trick only)
const game2 = playCard(game, Player.SOUTH, card, [
  {
    type: DeclarationType.QUARTE,
    cards: [/* 4 cards */],
    points: 50,
  },
]);
```

#### `getPlayerView(state: GameState, player: Player): Partial<GameState>`

Gets a player-specific view (hides other players' hands).

```typescript
const playerView = getPlayerView(game, Player.SOUTH);
// playerView.hands only contains Player.SOUTH's hand
```

### Helper Functions

#### `calculateDeclarationPoints(declarations: Record<Player, Declaration[]>): Record<Team, number>`

Calculates which declarations score points based on competition rules.

#### `calculateRoundScore(...): RoundScoreResult`

Calculates exact round scores including contract validation and hanging games.

#### `calculateGameScoreAddition(...): Record<Team, number>`

Converts round scores to game points with rounding and multipliers.

#### `getPlayerTeam(player: Player): Team`

Returns the team for a given player.

#### `areTeammates(player1: Player, player2: Player): boolean`

Checks if two players are on the same team.

---

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Lint
npm run lint

# Watch mode
npm run dev
```

## Testing

The engine includes comprehensive test coverage:

- **Bidding**: 12 tests covering all bid actions and edge cases
- **Declarations**: 30 tests for sequences, carrés, and validation
- **Deck**: 20 tests for card operations and trick resolution
- **Scoring**: 39 tests for all scoring scenarios and edge cases

Run tests with:
```bash
npm test
```

---

## License

MIT

