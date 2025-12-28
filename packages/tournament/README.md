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
  makeBid(view: PlayerView): BidAction;
  playCard(view: PlayerView): Card;
  makeDeclarations?(view: PlayerView): Declaration[];
  announceBelote?(view: PlayerView): boolean;
}
```

