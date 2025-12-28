# Tournament System Usage Guide

## Quick Start

### Run the Demo Tournament

The easiest way to see the tournament system in action:

```bash
npm run tournament
```

This runs a demo match with 4 RandomBots playing games.

## Using the Tournament System in Your Code

### 1. Basic Match

```typescript
import { RandomBot, runMatch } from '@belote/tournament';

// Create 4 bots
const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
  new RandomBot('Bot 1'),
  new RandomBot('Bot 2'),
  new RandomBot('Bot 3'),
  new RandomBot('Bot 4'),
];

// Run a match of 5 games
const result = runMatch(bots, 5, 501);

console.log('Winner:', result.winner === 0 ? 'Team North-South' : 'Team East-West');
console.log('Games won:', result.gamesWon);
console.log('Total points:', result.totalPoints);
```

### 2. Single Game

```typescript
import { RandomBot, runGame } from '@belote/tournament';
import { Player } from '@belote/engine';

const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
  new RandomBot('Bot 1'),
  new RandomBot('Bot 2'),
  new RandomBot('Bot 3'),
  new RandomBot('Bot 4'),
];

// Run a single game
const result = runGame(bots, Player.SOUTH, 501);

console.log('Winner:', result.winner);
console.log('Scores:', result.scores);
console.log('Rounds:', result.rounds);
```

### 3. Create Your Own Bot

Implement the `Bot` interface:

```typescript
import { Bot, PlayerView, BidAction, Card, Declaration } from '@belote/tournament';
import { BidActionType, GameMode, getValidPlays, Player } from '@belote/engine';

class MyBot implements Bot {
  constructor(public name: string) {}

  // Lifecycle hooks - called at key points during the game
  onGameStart(_dealer: Player): void {
    // Called when a new game starts
    // Use this to reset any game-level state
  }

  onGameEnd(_winner: number, _scores: Record<number, number>): void {
    // Called when a game ends
    // Use this to learn from the game outcome
  }

  onRoundStart(_roundNumber: number, _dealer: Player): void {
    // Called at the start of each round
    // Use this to reset round-level state
  }

  onRoundEnd(_roundScores: Record<number, number>, _totalScores: Record<number, number>): void {
    // Called at the end of each round
    // Use this to track scoring patterns
  }

  onBidStart(): void {
    // Called when bidding phase starts
  }

  onBidEnd(_gameMode: string | null, _taker: Player | null): void {
    // Called when bidding phase ends
    // Use this to know the final contract
  }

  // Decision methods - must return valid actions
  makeBid(view: PlayerView): BidAction {
    // Your bidding logic here
    // For now, just pass
    return { type: BidActionType.PASS };
  }

  playCard(view: PlayerView): Card {
    // Your card playing logic here
    const validPlays = getValidPlays(
      view.hand,
      view.currentTrick,
      view.gameMode!,
      view.player
    );

    // For now, just play the first valid card
    return validPlays[0];
  }

  makeDeclarations(view: PlayerView): Declaration[] {
    // Return declarations to make (empty if none)
    return [];
  }

  announceBelote(view: PlayerView): boolean {
    // Return true to announce Belote
    return false;
  }
}

// Use your bot
const bots: [MyBot, MyBot, MyBot, MyBot] = [
  new MyBot('My Bot 1'),
  new MyBot('My Bot 2'),
  new MyBot('My Bot 3'),
  new MyBot('My Bot 4'),
];

const result = runMatch(bots, 10, 501);
```

## PlayerView Interface

The `PlayerView` interface provides all the information a bot can see:

```typescript
interface PlayerView {
  // Player identity
  player: Player;           // Which player this bot is
  team: Team;              // Which team (0 or 1)
  
  // Game state
  phase: GamePhase;        // BIDDING, PLAYING, or FINISHED
  dealer: Player;
  currentPlayer: Player;
  
  // Cards
  hand: Card[];            // Bot's own cards (only!)
  
  // Bidding
  bids: Array<{ player: Player; bid: BidAction }>;
  gameMode: GameMode | null;
  bidMultiplier: BidMultiplier;
  taker: Player | null;
  
  // Declarations (secured - only shows type & points for other players)
  declarations: Record<Player, SecuredDeclaration[]>;
  beloteCount: Record<Team, number>;
  
  // Tricks
  currentTrick: Array<{ player: Player; card: Card }>;
  completedTricks: Trick[];
  
  // Scores
  teamScores: Record<Team, number>;
  roundScores: Record<Team, number>;
  hangingPoints: number;
}
```

## Tips for Bot Development

1. **Start Simple**: Begin with a bot that passes and plays random valid cards
2. **Use Helper Functions**: The engine exports many useful functions:
   - `getValidPlays()` - Get all valid cards to play
   - `getAvailableGameModes()` - Get valid game modes to bid
   - `getValidBidActionTypes()` - Get valid bid action types
3. **Test Incrementally**: Run matches to see how your bot performs
4. **Study the RandomBot**: See `packages/tournament/src/random-bot.ts` for a working example

## Running Custom Scripts

You can create your own tournament scripts:

```typescript
// my-tournament.ts
import { RandomBot, runMatch } from '@belote/tournament';

// Your custom tournament logic here
const result = runMatch([...], 100, 501);
```

Run with:

```bash
npx tsx my-tournament.ts
```

Or add to package.json scripts:

```json
{
  "scripts": {
    "my-tournament": "tsx my-tournament.ts"
  }
}
```

