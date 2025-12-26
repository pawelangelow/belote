# Belote Game Rules

Complete rules reference for the classic 4-player French Belote card game as implemented in this engine.

## TL;DR - Key Edge Cases & Contradicting Rules

If you already know Belote, here are the **specific rules and edge cases** implemented in this engine that often vary between different rule sets:

### Card Play Rules

- **No Trumps - No Overtrumping Required**: When playing No Trumps, you can play ANY card of the led suit (no need to play higher). If you don't have the led suit, you can play any card. → [Details](#no-trumps-1)
- **Suit Modes - Overtrumping Only on Trump Suit**: When the trump suit is led, you MUST overtrump if possible. When non-trump suits are led, no overtrumping required (like No Trumps). → [Details](#suit-modes-clubs-diamonds-hearts-spades)
- **All Trumps - Always Overtrump**: When following suit (any suit), you MUST overtrump if possible since all suits are trump. → [Details](#all-trumps-1)

### Counter/Recontre Rules

- **Tie (draw) with Counter/Recontre**: Defenders win ALL points (no hanging game). → [Details](#with-counter-or-recontre)
- **Capot with Counter/Recontre**: Winner gets `(capot + declarations) × multiplier`, loser gets 0. → [Details](#capot-all-tricks)

### Declaration Rules

- **Sequences vs Carré**: These compete independently - both can score in the same round. → [Details](#declaration-hierarchy)

### Scoring & Rounding Rules

- **Suit Modes - Rounding**: Lower-scoring team rounds UP if score ends in 6. → [Details](#game-score-calculation)
  - Example: You have 74, opponent has 88 → You round 74→**8** (ends in 4, but you're lower so 6-rule doesn't apply), opponent rounds 88→**9**
  - Example: You have 76, opponent has 86 → You round 76→**8** (ends in 6, you're lower, round UP), opponent rounds 86→**9**
- **All Trumps - Rounding**: Lower-scoring team rounds UP if score ends in 4. → [Details](#game-score-calculation)
  - Example: You have 74, opponent has 184 → You round 74→**8** (ends in 4, you're lower, round UP), opponent rounds 184→**18**
  - Example: You have 76, opponent has 182 → You round 76→**8**, opponent rounds 182→**18**
- **No Trumps - Doubling**: All trick points are doubled BEFORE rounding, then standard rounding (5+) applies. → [Details](#no-trumps-2)

### Capot (All 8 Tricks)

- **Capot Bonus**: 25 game points (suit modes) or 35 game points (No Trumps/All Trumps). → [Details](#capot-all-tricks)
- **Taker wins CAPOT**: Winner gets capot + their declarations, loser gets their declarations. → [Details](#capot-all-tricks)
- **Defenders win CAPOT**: Winner gets capot + ALL declarations (both teams), loser gets 0. This is CAPOT + INSIDE. → [Details](#capot-all-tricks)
- **With Multipliers**: COUNTER (×2) or RECONTRE (×4) multiply the winner's total. → [Details](#capot-all-tricks)
- **Trick points are ignored** in CAPOT scoring. → [Details](#capot-all-tricks)

---

## Table of Contents

- [TL;DR - Key Edge Cases](#tldr---key-edge-cases--contradicting-rules)
- [Game Setup](#game-setup)
- [Bidding Rules](#bidding-rules)
- [Declaration Rules](#declaration-rules)
- [Card Play Rules](#card-play-rules)
- [Scoring Rules](#scoring-rules)
- [Edge Cases](#edge-cases)

---

## Game Setup

### Players and Teams

- **4 Players**: Positions 0, 1, 2, 3 (sitting in order around the table)
- **2 Teams**:
  - Team A (Team 0): Players 0 and 2
  - Team B (Team 1): Players 1 and 3
- **Dealer**: Rotates each round, starting player is dealer + 1

### Card Deck

- **32 Cards**: 7, 8, 9, 10, J, Q, K, A in each of 4 suits (♥ ♦ ♣ ♠)
- **Deal**:
  - First round: 3 cards to each player (12 cards dealt)
  - Second round: 2 more cards to each player (8 cards dealt, 20 total)
  - Players declare their bids based on these 5 cards
  - After bidding ends: 3 final cards to each player (all 32 cards dealt)

---

## Bidding Rules

### Game Mode Hierarchy

Players bid for the right to choose the game mode. Modes are ranked from lowest to highest:

1. **Clubs** (♣)
2. **Diamonds** (♦)
3. **Hearts** (♥)
4. **Spades** (♠)
5. **No Trumps** (no trump suit)
6. **All Trumps** (all suits are trump)

### Bid Actions

- **BID**: Propose a game mode (must be higher than current bid)
- **PASS**: Don't make a bid (you may agree with current bid or have no interest in bidding)
- **COUNTER** (Contre): Double the points (only defenders can counter)
- **RECONTRE** (Recontre): Quadruple the points (only attackers can recontre after a counter)

### Bid Multipliers

- **NORMAL**: 1x points (default)
- **COUNTER**: 2x points (defenders challenge the contract)
- **RECONTRE**: 4x points (attackers accept the challenge)

### Bidding End Conditions

1. **3 Consecutive Passes**: If there's an active bid, bidding ends and that bid becomes the contract
2. **All 4 Pass**: If all players pass without any bid, the deal passes to the next player and the game continues with dealer rotation

### Bidding Rules

- First player to bid becomes the **taker** (also called the **attacker** - the contract holder)
- Any player can bid higher than the current bid (including the taker's partner)
- The taker is the player with the highest bid when bidding ends
- Only the defending team (opponents of the taker) can COUNTER
- Only the attacking team (taker and partner) can RECONTRE (after a COUNTER)
- Cannot counter or recontre without an active bid

---

## Declaration Rules

### When to Declare

- **Timing**: Declarations are made during the **first trick only**
- **How**: When playing a card in the first trick, a player can announce their declarations
- **No separate phase**: Declarations happen during card play, not before

### Declaration Types

#### Sequences (Tierce, Quarte, Quinte)

Consecutive cards in the same suit, in sequence order: **7-8-9-10-J-Q-K-A**

- **Tierce**: 3 consecutive cards = **20 points**
  - Example: 7♠ 8♠ 9♠
- **Quarte**: 4 consecutive cards = **50 points**
  - Example: 10♥ J♥ Q♥ K♥
- **Quinte**: 5+ consecutive cards = **100 points**
  - Example: 9♦ 10♦ J♦ Q♦ K♦ A♦

**Restrictions:**

- Not allowed in **No Trumps** mode
- Allowed in suit-based modes (Clubs, Diamonds, Hearts, Spades) and All Trumps
- Can be from trump or non-trump suits

#### Carré (Four of a Kind)

Four cards of the same rank:

- **Carré of Jacks**: **200 points**
- **Carré of 9s**: **150 points**
- **Carré of Aces, 10s, Kings, or Queens**: **100 points**
- Carré of 7s or 8s: Not valid (no points)

**Restrictions:**

- Not allowed in **No Trumps** mode

#### Belote

- **King and Queen of trump suit**: **20 points**
- **Must be announced**: Player must announce "Belote" when playing K or Q of trump
- **Trump suit only**: The K or Q must be played on a trick where trump is led, or when leading trump
  - In suit-based modes: Only the trump suit (the bid suit) has Belote
  - In All Trumps mode: Each suit can have its own Belote (K+Q of any suit when that suit is led)
- **Not available in No Trumps** (no trump suit exists)
- Always scores (no competition)

### Declaration Competition Rules

**Critical Rule**: Sequences and Carrés compete **separately**

#### Sequence Competition

All sequences (Tierce, Quarte, Quinte) compete together in one category:

1. **Higher type wins**: Quinte (100pts) > Quarte (50pts) > Tierce (20pts)
2. **Same type**: Compare by highest card in the sequence
   - Card order: 7 < 8 < 9 < 10 < J < Q < K < A
3. **Exact tie**: ALL sequences are dismissed (no team scores sequence points)
4. **Winner**: Gets ALL their sequence points (can have multiple sequences)

**Example 1**: Team A has Quarte (50pts), Team B has Tierce (20pts)

- Result: Team A wins, gets 50 points

**Example 2**: Team A has Tierce to K♠, Team B has Tierce to A♥

- Result: Team B wins (A > K), gets 20 points

**Example 3**: Team A has Tierce to K♠, Team B has Tierce to K♥

- Result: Tie! Both teams' sequences are dismissed, no points

#### Carré Competition

All Carrés compete separately from sequences:

1. **Higher Carré wins** (by point value):
   - Carré of Jacks: **200 points** (highest)
   - Carré of 9s: **150 points**
   - Carré of Aces: **100 points**
   - Carré of 10s: **100 points**
   - Carré of Kings: **100 points**
   - Carré of Queens: **100 points** (lowest valid)
2. **Winner**: Gets ALL their Carré points
3. **No ties possible**: Can't have identical Carrés

**Example**: Team A has Carré of Jacks (200pts), Team B has Carré of 9s (150pts)

- Result: Team A wins, gets 200 points

#### Independence of Categories

Sequences and Carrés are **independent** - both can score in the same round!

**Example**:

- Team A: Quarte (50pts) + Carré of Aces (100pts)
- Team B: Tierce (20pts) + Carré of Jacks (200pts)
- Result:
  - Sequences: Team A wins (Quarte > Tierce), gets 50 points
  - Carrés: Team B wins (J > A), gets 200 points
  - Total: Team A gets 50, Team B gets 200

### Card Uniqueness Rule

**A card can only be used in ONE declaration**

**Valid Example**:

- Hand: A♠ A♥ A♦ A♣ K♠ Q♠ J♠ 10♠
- Declarations: Carré of Aces (A♠ A♥ A♦ A♣) + Quarte (K♠ Q♠ J♠ 10♠)
- ✓ All cards are unique

**Invalid Example**:

- Hand: A♠ A♥ A♦ A♣ K♠ Q♠ J♠ 10♠
- Declarations: Carré of Aces (A♠ A♥ A♦ A♣) + Quinte (A♠ K♠ Q♠ J♠ 10♠)
- ✗ A♠ is used in both declarations

---

## Card Play Rules

### Card Values

#### Trump Cards

- **Jack (J)**: 20 points
- **Nine (9)**: 14 points
- **Ace (A)**: 11 points
- **Ten (10)**: 10 points
- **King (K)**: 4 points
- **Queen (Q)**: 3 points
- **Eight (8)**: 0 points
- **Seven (7)**: 0 points

#### Non-Trump Cards

- **Ace (A)**: 11 points
- **Ten (10)**: 10 points
- **King (K)**: 4 points
- **Queen (Q)**: 3 points
- **Jack (J)**: 2 points
- **Nine (9)**: 0 points
- **Eight (8)**: 0 points
- **Seven (7)**: 0 points

### Card Strength Order

#### Trump Suit

Weakest to strongest: **7 < 8 < Q < K < 10 < A < 9 < J**

#### Non-Trump Suit

Weakest to strongest: **7 < 8 < 9 < J < Q < K < 10 < A**

### Play Rules by Game Mode

#### Suit-Based Modes (Clubs, Diamonds, Hearts, Spades)

**When trump is led:**

- Must follow suit if possible
- If cannot follow, must trump if possible
- If cannot trump, can play any card
- **Must overtrump**: If playing trump, must play higher than any trump already played
  - If cannot overtrump, can play any trump

**When non-trump is led:**

- Must follow suit if possible
- If cannot follow suit:
  - Must trump if possible
  - If partner is currently winning, can play any card
  - If partner is not winning, must trump if possible
  - If cannot trump, can play any card
- **Must overtrump**: If playing trump, must play higher than any trump already played
  - If cannot overtrump, can play any trump

#### No Trumps Mode

- Must follow suit if possible
- If cannot follow suit, can play any card
- **No overtrumping requirement**: No need to play higher cards
- Highest card of led suit wins

#### All Trumps Mode

- All suits are trump (each suit uses trump card values and strength)
- Must follow suit if possible
- **Must overtrump when following suit**: If playing the led suit, must play higher than the currently winning card
  - If cannot play higher, can play any card of that suit
- If cannot follow suit, can play any card from any suit (no overtrumping requirement)

---

## Scoring Rules

### Round Scoring

#### Trick Points

- Each trick is worth the sum of card values in it
- **Last trick bonus**: +10 points to the team that wins the last (8th) trick
- **Total available**:
  - **Suit modes** (Clubs, Diamonds, Hearts, Spades): **162 points**
  - **All Trumps**: **258 points**
  - **No Trumps**: **260 points** (130 × 2, after doubling)

#### Declaration Points

- Added to the team's score based on declaration competition results
- Belote: Always +20 points (no competition)

#### Contract Threshold

The taker's team must score **more than half** of the total points available in the round.

**Formula**: `(Total Round Points / 2) + 1`

Where Total Round Points = Trick Points + Declaration Points + Belote Bonus

**Base thresholds** (without declarations or Belote):

- **Suit modes**: 82 points (half of 162 + 1)
- **No Trumps**: 66 points (half of 130 + 1, before doubling)
- **All Trumps**: 130 points (half of 258 + 1)

**Examples with declarations**:

- All Trumps with 2 Belotes: Total = 258 + 20 + 20 = 298 → Threshold = 150
- Suit mode with 100pts declarations: Total = 162 + 100 = 262 → Threshold = 132
- No Trumps (no declarations): Total = 130 → Threshold = 66 (before doubling)

#### Contract Success/Failure

**Contract Made** (Taker's team ≥ threshold):

- Each team keeps their exact points
- For No Trumps: All scores are doubled

**Contract Failed** (Taker's team < threshold):

- Taker's team gets 0 points
- Defending team gets ALL points
  - Suit modes: 162 points (+ declarations)
  - All Trumps: 258 points (+ declarations)
  - No Trumps: 260 points (130 × 2, no declarations possible)

#### No Trumps Special Rules

- All round scores are **doubled**
- Contract threshold is **66 points** (before doubling, becomes 132 after doubling)
- Total points available: **260 points** (130 × 2)
- **No declarations allowed** (no sequences, no Carrés, no Belote)
- No trump suit exists

### Game Score Calculation

Round points are converted to game points:

1. **Round to nearest 10**:
   - **All Trumps**: If ends in 4, lower-scoring team rounds UP
   - **Suit modes**: If ends in 6, lower-scoring team rounds UP
   - **No Trumps**: Standard rounding (5 and above rounds up)

2. **Divide by 10**: Convert to game points
   - Example: 115 → 110 → 11 game points

3. **Apply bid multiplier**:
   - **NORMAL (1x)**: Both teams get their game points
   - **COUNTER (2x)**: Winner gets (team0 + team1) × 2, loser gets 0
   - **RECONTRE (4x)**: Winner gets (team0 + team1) × 4, loser gets 0

**Example (RECONTRE)**:

- Round points: Team A: 48, Team B: 210 (All Trumps)
- Rounding: 48 → 50 → 5, 210 → 210 → 21
- Team B wins (210 > 48)
- Game points: Team B gets (5 + 21) × 4 = **104**, Team A gets **0**

### Capot (All Tricks)

When a team wins **all 8 tricks**, they made the other team "capot" and receive bonus points:

**Capot Bonus Points** (without declarations):

- **Suit modes** (Clubs, Diamonds, Hearts, Spades): **25 game points**
- **No Trumps**: **35 game points**
- **All Trumps**: **35 game points**

**Scoring with Capot**:

CAPOT scoring depends on **who won the CAPOT**:

**1. Taker wins CAPOT** (taker got all 8 tricks):
- **Winning team (taker)**: Gets capot bonus + their declaration points
- **Losing team (defenders)**: Gets their declaration points
- **Trick points are ignored** - only capot bonus and declarations count

**2. Defenders win CAPOT** (taker failed + defenders got all 8 tricks):
- **Winning team (defenders)**: Gets capot bonus + ALL declaration points (both teams)
- **Losing team (taker)**: Gets 0
- **This is CAPOT + INSIDE combined** - taker loses everything

**Multipliers apply**: COUNTER (×2) and RECONTRE (×4) multiply the winner's total

**Example 1 - Taker wins CAPOT (Suit mode, NORMAL)**:

- Team A (taker) wins all 8 tricks
- Team A has 50 declaration points, Team B has 20 declaration points
- Team A: 25 (capot) + 5 (50→50→5) = **30 game points**
- Team B: 2 (20→20→2) = **2 game points**

**Example 2 - Defenders win CAPOT (All Trumps, COUNTER)**:

- Team A (taker) bids All Trumps but Team B wins all 8 tricks
- Team A has 100 declaration points, Team B has 0 declaration points
- Total declarations: 100 → 100 → 10 game points
- Before multiplier: Team B = 35 + 10 = 45
- With COUNTER: Team B gets 45 × 2 = **90 game points**, Team A gets **0**

**⚠️ IMPORTANT: CAPOT Takes Precedence Over INSIDE**

When defenders win all 8 tricks (CAPOT) and the taker failed to make their contract (INSIDE), **CAPOT scoring takes precedence**:

- **This is CAPOT + INSIDE combined**
- **Defenders get**: CAPOT bonus + ALL declarations (both teams)
- **Taker gets**: 0 (loses everything, even their declarations)
- **Trick points are ignored**: Only capot bonus and declarations count

**Example (Defenders win CAPOT + Taker Failed Contract)**:

- Team A (taker) bids ALL_TRUMPS
- Team B (defenders) wins all 8 tricks (CAPOT)
- Trick points: Team A: 0, Team B: 258 (ignored in CAPOT)
- Declarations: Team A: 20, Team B: 0
- Belote: Team A: 20, Team B: 0
- **Total declarations**: 40

Without CAPOT (regular INSIDE):
- Team A failed contract (40 < 149)
- Team B would get all 298 points → 30 game points
- Team A would get 0 game points

With CAPOT (actual result - CAPOT + INSIDE):
- Total declarations: 40 → 40 → 4 game points
- Team B: 35 (capot) + 4 (all declarations) = **39 game points**
- Team A: **0 game points**

**Note**: If the taker wins CAPOT, they still get their capot bonus + their declarations, and the defenders keep their declarations (normal CAPOT rules).

### Hanging (Tie) Games

When both teams score **exactly the same points**:

#### With NORMAL Bid

- Points are split:
  - **Defending team** gets half immediately (converted to game points)
  - **Other half** goes to "hanging pool" (stored as raw points)
- Next team to win a non-hanging game gets the hanging pool points

**Example**:

- Round: 81 - 81 (Spades, Team A is taker)
- Team B (defender) gets 81 → 80 → 8 game points immediately
- 81 raw points go to hanging pool
- Next winner gets: their game points + (81 → 80 → 8) = +8 bonus

#### With COUNTER or RECONTRE

**Defenders win automatically!**

- Tie means the taker failed to score **strictly more** than defenders
- Defenders get **ALL** points (no split, no hanging)
- Bid multiplier **DOES** apply

**Example**:

- Round: 65 - 65 (No Trumps, Recontre, Team A is taker)
- Total: 130 × 2 = 260 points
- Defenders (Team B) get ALL 260 points
- Game points: (0 + 26) × 4 = **104** to Team B, **0** to Team A

---

## Edge Cases

### Multiple Declarations

#### Same Player, Multiple Declarations

A player can declare multiple sequences or carrés, as long as:

- No card is used twice
- All cards are in their hand

**Example**: Player has A♠ A♥ A♦ A♣ J♠ J♥ J♦ J♣

- Can declare: Carré of Aces + Carré of Jacks
- Gets: 100 + 200 = 300 points (if team wins Carré competition)

#### Sequence + Carré Combinations

**Possible without card sharing** (4 + 4 = 8 cards):

- Quarte + Carré: ✓ Valid
- Tierce + Carré: ✓ Valid

**Impossible without card sharing** (5 + 4 = 9 cards > 8):

- Quinte + Carré: Only valid if they share a card (which is illegal)

**Possible with unique cards**:

- Tierce + Tierce: ✓ Valid (6 cards)
- Tierce + Quarte: ✓ Valid (7 cards)
- Tierce + Quinte: ✓ Valid (8 cards)

**Impossible without card sharing**:

- Quarte + Quinte: ✗ (9 cards)
- Quinte + Quinte: ✗ (10 cards)

### Counter/Recontre Edge Cases

#### Tie Game with Counter/Recontre

- **Rule**: Defenders win (contract failed)
- **Points**: Defenders get ALL points × multiplier
- **No hanging**: Points are not split

#### Failed Contract with Counter/Recontre

- Defenders get all 162/258/260 points
- Then multiplier is applied: × 2 for Counter, × 4 for Recontre
- Example: Failed contract, Recontre → Defenders get 162 → (0 + 16) × 4 = 64 game points

### Declaration Edge Cases

#### Sequence Tie

When both teams have the same highest sequence:

- **ALL sequences are dismissed**
- Neither team gets sequence points
- Carrés can still score (independent category)

**Example**:

- Team A: Tierce to K♠ (20pts) + Carré of Aces (100pts)
- Team B: Tierce to K♥ (20pts)
- Result: Sequences tied → dismissed, Team A gets 100 from Carré

#### No Trumps Restrictions

- **No declarations allowed**: Cannot declare sequences, Carrés, or Belote
- No trump suit exists

#### All Trumps

- **All suits are trump**: Use trump card values for all cards
- **Sequences allowed**: Can declare sequences from any suit
- **Belote**: Not applicable (no single trump suit)

### Rounding Edge Cases

#### All Trumps - Ends in 4

- Total: 258 points (always ends in 8)
- If split 34 - 224:
  - 34 is lower → rounds UP to 40 → 4 game points
  - 224 rounds to 220 → 22 game points

#### Suit Modes - Ends in 6

- Total: 162 points (always ends in 2)
- If split 86 - 76:
  - 76 is lower → rounds UP to 80 → 8 game points
  - 86 rounds to 90 → 9 game points

#### No Trumps - Standard Rounding

- Total: 260 points (after doubling)
- Standard rounding at 5
- Example: 135 → 140 → 14, 125 → 120 → 12
