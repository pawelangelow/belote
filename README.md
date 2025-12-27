# Belote

🎄 A TypeScript implementation of the Belote card game engine, developed with AI assistance during Christmas holidays 2025.

## About

This project provides a complete Belote game engine and interactive playground. Belote is a popular trick-taking card game played with 32 cards, primarily in France and other European countries.

## Project Structure

This is a TypeScript monorepo using npm workspaces:

```
belote/
├── packages/
│   ├── engine/          # Core game engine (@belote/engine)
│   ├── loggers/         # Logging implementations (@belote/loggers)
│   └── playground/      # Interactive CLI playground (@belote/playground)
```

### Packages

- **[@belote/engine](./packages/engine)** - Complete game engine with full Belote rules
  - ✅ Bidding phase with Counter/Recontre
  - ✅ Declaration system (sequences, carrés, Belote)
  - ✅ Trick-taking with card play validation
  - ✅ Comprehensive scoring (inside, capot, hanging games)
  - ✅ GameHooks interface for observing game events

- **[@belote/loggers](./packages/loggers)** - Logging implementations
  - 📝 FileLogger - Logs all game events to timestamped files
  - ✅ Integrates via GameHooks - logs come directly from engine
  - 🎯 Single source of truth for game data

- **[@belote/playground](./packages/playground)** - Interactive CLI for testing
  - 🎮 Control all 4 players manually
  - 🎨 Colorful card display with directional player names
  - ✅ Real-time validation feedback
  - 📊 Detailed scoring breakdown
  - 📝 Automatic game logging

## Prerequisites

- **Node.js** >= 22.12.0
- **npm** >= 10.9.0

> **Tip:** Use [nvm](https://github.com/nvm-sh/nvm) to manage Node.js versions:
>
> ```bash
> nvm use
> ```

## Getting Started

### Build

```bash
npm run build
```

### Run the Playground

```bash
npm run playground
```

This will build the engine and start the interactive CLI where you can play a full game of Belote.

### Run Tests

```bash
npm test
```

### Development

```bash
# Lint code
npm run lint

# Format code
npm run format

# Watch mode (engine)
npm run dev --workspace=@belote/engine
```

## Quick Start Example

```typescript
import {
  createGame,
  makeBid,
  playCard,
  Player,
  Team,
  BidActionType,
  GameMode,
} from '@belote/engine';

// Create a new game with South as dealer
const game = createGame(Player.SOUTH);

// Make bids
const gameAfterBid = makeBid(game, Player.WEST, {
  type: BidActionType.BID,
  mode: GameMode.HEARTS,
});

// Play cards
const gameAfterPlay = playCard(gameAfterBid, player, card);
```

See the [engine README](./packages/engine/README.md) for complete API documentation.

## Game Rules

For complete Belote rules including all edge cases, see [RULES.md](./packages/engine/RULES.md).

Key features:

- **Bidding**: Game mode hierarchy, Counter/Recontre multipliers
- **Declarations**: Sequences (Tierce/Quarte/Quinte), Carrés, Belote
- **Card Play**: Trump requirements, overtrumping, suit-following rules
- **Scoring**: Contract validation, inside/capot/hanging games, rounding rules

## Roadmap

- [x] Core game engine implementation
- [x] Interactive CLI playground
- [x] Comprehensive test coverage
- [x] Full Belote rules (including edge cases)
- [ ] Bot tournament platform
- [ ] HTTP API for language-agnostic bot implementations
- [ ] Web-based UI
- [ ] AI bot implementations

## License

MIT
