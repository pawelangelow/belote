# @belote/playground

Interactive CLI playground for testing the Belote game engine. Control all 4 players manually to test game mechanics, try invalid moves, and understand the game flow.

## Features

- 🎮 **Interactive CLI** - Control all 4 players from your terminal
- 🎨 **Colorful Display** - Cards displayed with suit colors
- ✅ **Validation Feedback** - See which cards are valid/invalid to play
- 🔍 **Error Testing** - Try invalid bids and plays to see error messages
- 📊 **Game State Visibility** - See hands, tricks, scores, and declarations

## Installation

From the root of the monorepo:

```bash
npm install
npm run build
```

## Usage

### Run the playground

```bash
cd packages/playground
npm run dev
```

Or from the root:

```bash
npm run dev --workspace=@belote/playground
```

### After building, you can also run:

```bash
npm start --workspace=@belote/playground
```

## Game Flow

1. **Choose Dealer** - Select which player (South/West/North/East) deals first
2. **Bidding Phase** - Each player can BID (choose game mode), PASS, COUNTER, or RECONTRE
3. **Playing Phase** - Play 8 tricks with card validation
   - Declarations (sequences, carrés, Belote) are made during the first trick
4. **Results** - See detailed scoring breakdown:
   - Trick points, declaration points, Belote bonus
   - Total round points (before inside logic)
   - Game points (after rounding and inside/capot/hanging logic)
   - Running game scores

## Features for Testing

### Valid Move Highlighting

- Valid cards are shown normally
- Invalid cards are marked as "(invalid)" and disabled

### Error Messages

- Try to play out of turn
- Try to play invalid cards
- Try to bid when it's not your turn
- See helpful error messages for all violations

### Game State Display

- Current player's hand (sorted by suit and rank)
- Current trick in progress
- Bidding history
- All declarations
- Team scores
- Trump suit

## Example Session

```
╔════════════════════════════════════════╗
║         BELOTE PLAYGROUND              ║
╚════════════════════════════════════════╝

Phase: BIDDING
Dealer: South
Taker: (none yet)

Team Scores:
  Team North-South (South & North): 0 points
  Team East-West (West & East): 0 points

━━━ West's Hand ━━━
A♥ K♥ 10♥ 7♥ J♣ 9♣ K♠ Q♠

? West, what do you want to do? BID
? Choose game mode: HEARTS

✓ West bids HEARTS!
```

## Tips

- **Test Invalid Moves**: Try playing cards that don't follow suit to see validation
- **Explore Declarations**: Look for sequences and carrés in your hand
- **Watch Scoring**: See how contract validation affects final scores
- **Multiple Rounds**: Play multiple rounds to see cumulative scoring

## Development

```bash
# Build
npm run build

# Lint
npm run lint

# Run
npm run dev
```
