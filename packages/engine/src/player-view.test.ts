import { getPlayerView } from './player-view';
import { createGame, makeBid, playCard } from './game';
import { Player, GamePhase, Card, Suit, Rank, DeclarationType, BidActionType, GameMode } from './types';

describe('getPlayerView', () => {
  it('should return player-specific view with only their hand', () => {
    const game = createGame(Player.SOUTH);
    const view = getPlayerView(game, Player.SOUTH);

    expect(view.player).toBe(Player.SOUTH);
    expect(view.hand).toEqual(game.hands[Player.SOUTH]);
    expect(view.hand.length).toBe(5); // Initial 5 cards
  });

  it('should include player team information', () => {
    const game = createGame(Player.SOUTH);
    const southView = getPlayerView(game, Player.SOUTH);
    const westView = getPlayerView(game, Player.WEST);

    expect(southView.team).toBe(0); // Team.NORTH_SOUTH
    expect(westView.team).toBe(1); // Team.EAST_WEST
  });

  it('should show all bidding information', () => {
    let game = createGame(Player.SOUTH);

    // Make some bids (in correct turn order: SOUTH -> EAST -> NORTH -> WEST)
    game = makeBid(game, Player.EAST, { type: BidActionType.PASS });
    game = makeBid(game, Player.NORTH, { type: BidActionType.BID, mode: GameMode.SPADES });
    game = makeBid(game, Player.WEST, { type: BidActionType.PASS });

    const view = getPlayerView(game, Player.SOUTH);

    expect(view.bids).toHaveLength(3);
    expect(view.bids[0]).toEqual({ player: Player.EAST, bid: { type: BidActionType.PASS } });
    expect(view.bids[1]).toEqual({ player: Player.NORTH, bid: { type: BidActionType.BID, mode: GameMode.SPADES } });
    expect(view.bids[2]).toEqual({ player: Player.WEST, bid: { type: BidActionType.PASS } });
  });

  it('should show current trick and completed tricks', () => {
    const game = createGame(Player.SOUTH);
    const view = getPlayerView(game, Player.SOUTH);

    expect(view.currentTrick).toEqual(game.currentTrick);
    expect(view.completedTricks).toEqual(game.completedTricks);
  });

  it('should show all scoring information', () => {
    const game = createGame(Player.SOUTH);
    const view = getPlayerView(game, Player.SOUTH);

    expect(view.teamScores).toEqual(game.teamScores);
    expect(view.roundScores).toEqual(game.roundScores);
    expect(view.hangingPoints).toBe(game.hangingPoints);
  });

  it('should show game phase and current player', () => {
    const game = createGame(Player.SOUTH);
    const view = getPlayerView(game, Player.SOUTH);

    expect(view.phase).toBe(GamePhase.BIDDING);
    expect(view.currentPlayer).toBe(Player.EAST); // First player after dealer (counter-clockwise)
    expect(view.dealer).toBe(Player.SOUTH);
    expect(view.team).toBe(0); // South is in Team NORTH_SOUTH
  });

  it('should secure declarations - hide cards from other players', () => {
    const game = createGame(Player.SOUTH);
    
    // Manually add some declarations for testing
    const southDeclaration = {
      type: DeclarationType.TIERCE,
      points: 20,
      cards: [
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.SPADES, rank: Rank.EIGHT },
        { suit: Suit.SPADES, rank: Rank.NINE },
      ],
    };
    
    const northDeclaration = {
      type: DeclarationType.QUARTE,
      points: 50,
      cards: [
        { suit: Suit.HEARTS, rank: Rank.JACK },
        { suit: Suit.HEARTS, rank: Rank.QUEEN },
        { suit: Suit.HEARTS, rank: Rank.KING },
        { suit: Suit.HEARTS, rank: Rank.ACE },
      ],
    };
    
    game.declarations[Player.SOUTH] = [southDeclaration];
    game.declarations[Player.NORTH] = [northDeclaration];
    
    const southView = getPlayerView(game, Player.SOUTH);

    // South should see their own cards
    expect(southView.declarations[Player.SOUTH]).toHaveLength(1);
    expect(southView.declarations[Player.SOUTH][0].type).toBe(DeclarationType.TIERCE);
    expect(southView.declarations[Player.SOUTH][0].points).toBe(20);
    expect(southView.declarations[Player.SOUTH][0].cards).toBeDefined();
    expect(southView.declarations[Player.SOUTH][0].cards).toHaveLength(3);

    // South should NOT see North's cards (teammate)
    expect(southView.declarations[Player.NORTH]).toHaveLength(1);
    expect(southView.declarations[Player.NORTH][0].type).toBe(DeclarationType.QUARTE);
    expect(southView.declarations[Player.NORTH][0].points).toBe(50);
    expect(southView.declarations[Player.NORTH][0].cards).toBeUndefined();
  });

  it('should secure declarations for all players', () => {
    const game = createGame(Player.SOUTH);
    
    // Add declarations for all players
    const declaration = {
      type: DeclarationType.TIERCE,
      points: 20,
      cards: [
        { suit: Suit.SPADES, rank: Rank.SEVEN },
        { suit: Suit.SPADES, rank: Rank.EIGHT },
        { suit: Suit.SPADES, rank: Rank.NINE },
      ],
    };
    
    game.declarations[Player.NORTH] = [declaration];
    game.declarations[Player.EAST] = [declaration];
    game.declarations[Player.SOUTH] = [declaration];
    game.declarations[Player.WEST] = [declaration];
    
    // Each player should only see their own cards
    for (const player of [Player.NORTH, Player.EAST, Player.SOUTH, Player.WEST]) {
      const view = getPlayerView(game, player);
      
      // Own declaration has cards
      expect(view.declarations[player][0].cards).toBeDefined();
      
      // Other players' declarations don't have cards
      for (const otherPlayer of [Player.NORTH, Player.EAST, Player.SOUTH, Player.WEST]) {
        if (otherPlayer !== player) {
          expect(view.declarations[otherPlayer][0].cards).toBeUndefined();
          expect(view.declarations[otherPlayer][0].type).toBe(DeclarationType.TIERCE);
          expect(view.declarations[otherPlayer][0].points).toBe(20);
        }
      }
    }
  });

  it('should show belote count for both teams', () => {
    const game = createGame(Player.SOUTH);
    game.beloteCount = { 0: 1, 1: 2 };
    
    const view = getPlayerView(game, Player.SOUTH);
    
    expect(view.beloteCount).toEqual({ 0: 1, 1: 2 });
  });
});

