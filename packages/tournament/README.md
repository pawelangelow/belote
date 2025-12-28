# @belote/tournament

Tournament system for running Belote games with bots.

## Features

- Bot interface for implementing AI players
- Match runner for playing games with 4 bots
- Tournament system for running multiple matches
- Statistics tracking and reporting

## Usage

```typescript
import { RandomBot, runMatch } from '@belote/tournament';

// Create 4 bots
const bots = [
  new RandomBot('Bot 1'),
  new RandomBot('Bot 2'),
  new RandomBot('Bot 3'),
  new RandomBot('Bot 4'),
];

// Run a match
const result = runMatch(bots);
console.log('Winner:', result.winner);
```

## Bot Interface

Implement the `Bot` interface to create your own AI:

```typescript
interface Bot {
  name: string;

  // Lifecycle hooks
  onGameStart(dealer: Player): void;
  onGameEnd(winner: number, scores: Record<number, number>): void;
  onRoundStart(roundNumber: number, dealer: Player): void;
  onRoundEnd(roundScores: Record<number, number>, totalScores: Record<number, number>): void;
  onBidStart(): void;
  onBidEnd(gameMode: string | null, taker: Player | null): void;

  // Decision methods
  makeBid(view: PlayerView): BidAction;
  playCard(view: PlayerView): Card;
  makeDeclarations(view: PlayerView): Declaration[];
  announceBelote(view: PlayerView): boolean;
}
```

### Lifecycle Hooks

The Bot interface includes several lifecycle hooks that are called at key points during the game:

- **`onGameStart(dealer)`** - Called when a new game (match) starts
- **`onGameEnd(winner, scores)`** - Called when a game ends with the winner and final scores
- **`onRoundStart(roundNumber, dealer)`** - Called at the start of each round
- **`onRoundEnd(roundScores, totalScores)`** - Called at the end of each round with scores
- **`onBidStart()`** - Called when the bidding phase starts
- **`onBidEnd(gameMode, taker)`** - Called when bidding ends with the contract details

These hooks allow bots to track game state, learn from outcomes, and adjust strategies.

