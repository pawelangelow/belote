# @belote/loggers

Logging implementations for the Belote game engine.

## Overview

This package provides logger implementations that integrate with the `@belote/engine` via the `GameHooks` interface. All loggers receive game events directly from the engine, ensuring that logged data accurately reflects what actually happened during gameplay.

## Installation

```bash
npm install @belote/loggers
```

## Usage

### FileLogger

Logs all game events to a timestamped file.

```typescript
import { createGame } from '@belote/engine';
import { FileLogger } from '@belote/loggers';

// Create logger (logs will be saved to ./game-logs/)
const logger = new FileLogger();

// Initialize game log
logger.logGameStart(dealer);

// Create game with logger as hooks
const game = createGame(dealer, { hooks: logger });

// Play the game...
// All bidding and playing actions are automatically logged!

// End and save the log
logger.logGameEnd();
logger.save();
```

### Custom Log Directory

```typescript
const logger = new FileLogger('./my-custom-logs');
```

## What Gets Logged

The FileLogger automatically captures:

### Bidding Phase
- Each bid action (PASS, BID, COUNTER, RECONTRE)
- Final contract (game mode, taker, multiplier)

### Playing Phase
- Each card played with full hand visible
- Declarations made during first trick
- Trick completion (winner, points)

### Round Results
- Declaration competition results (sequence/carré winners)
- Belote announcements
- Round scores per team
- Game scores per team

## Architecture

All loggers implement the `GameHooks` interface from `@belote/engine`:

```typescript
interface GameHooks {
  onBidMade?(params: BidMadeParams): void;
  onCardPlayed?(params: CardPlayedParams): void;
}
```

This ensures:
- ✅ Logs come directly from engine execution
- ✅ No coupling between engine and logger
- ✅ Type-safe event data
- ✅ Single source of truth

## Log File Format

Logs are saved as plain text files with the naming pattern:
```
game-{timestamp}.txt
```

Example: `game-2024-12-27T10-30-45-123Z.txt`

## API

### FileLogger

#### Constructor
```typescript
new FileLogger(logDir?: string)
```
- `logDir` - Directory to save log files (default: `./game-logs`)

#### Methods
- `logGameStart(dealer: Player): void` - Initialize the game log
- `logGameEnd(): void` - Finalize the game log
- `save(): void` - Write the log to disk
- `getLogPath(): string` - Get the path to the log file

## License

MIT

