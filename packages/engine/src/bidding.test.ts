import {
  isValidBid,
  processBid,
  createBiddingState,
  hasContract,
  getBiddingResult,
  getAvailableGameModes,
  getValidBidActionTypes,
} from './bidding';
import { GameMode, BidMultiplier, BidActionType, Player } from './types';

// Player positions (counter-clockwise direction of bidding):
//       North
//    West    East
//       South

describe('bidding', () => {
  describe('bidding order', () => {
    it('should follow counter-clockwise order from dealer', () => {
      // Test with SOUTH as dealer
      let state = createBiddingState(Player.SOUTH);
      expect(state.currentPlayer).toBe(Player.EAST); // First after SOUTH

      state = processBid(state, Player.EAST, { type: BidActionType.PASS });
      expect(state.currentPlayer).toBe(Player.NORTH); // Second

      state = processBid(state, Player.NORTH, { type: BidActionType.PASS });
      expect(state.currentPlayer).toBe(Player.WEST); // Third

      state = processBid(state, Player.WEST, { type: BidActionType.PASS });
      expect(state.currentPlayer).toBe(Player.SOUTH); // Back to dealer
    });

    it('should follow counter-clockwise order from each dealer position', () => {
      // NORTH deals → WEST is first
      let state = createBiddingState(Player.NORTH);
      expect(state.currentPlayer).toBe(Player.WEST);

      // EAST deals → NORTH is first
      state = createBiddingState(Player.EAST);
      expect(state.currentPlayer).toBe(Player.NORTH);

      // WEST deals → SOUTH is first
      state = createBiddingState(Player.WEST);
      expect(state.currentPlayer).toBe(Player.SOUTH);

      // SOUTH deals → EAST is first
      state = createBiddingState(Player.SOUTH);
      expect(state.currentPlayer).toBe(Player.EAST);
    });
  });

  describe('isValidBid', () => {
    describe('first bid', () => {
      it('should allow any game mode as first bid', () => {
        const state = createBiddingState(Player.SOUTH);

        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.CLUBS }, Player.EAST, state).valid
        ).toBe(true);
        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.SPADES }, Player.EAST, state).valid
        ).toBe(true);
        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.NO_TRUMPS }, Player.EAST, state)
            .valid
        ).toBe(true);
        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.ALL_TRUMPS }, Player.EAST, state)
            .valid
        ).toBe(true);
      });

      it('should allow pass as first bid from all players', () => {
        let state = createBiddingState(Player.SOUTH);

        // All 4 players pass (counter-clockwise: EAST → NORTH → WEST → SOUTH)
        state = processBid(state, Player.EAST, { type: BidActionType.PASS });
        state = processBid(state, Player.NORTH, { type: BidActionType.PASS });
        state = processBid(state, Player.WEST, { type: BidActionType.PASS });
        state = processBid(state, Player.SOUTH, { type: BidActionType.PASS });

        // Bidding should be complete with no contract
        expect(state.isComplete).toBe(true);
        expect(hasContract(state)).toBe(false);
      });
    });

    describe('subsequent bids', () => {
      it('should allow higher game mode', () => {
        let state = createBiddingState(Player.SOUTH);
        state = processBid(state, Player.EAST, {
          type: BidActionType.BID,
          mode: GameMode.CLUBS,
        });

        // Higher modes should be valid
        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.DIAMONDS }, Player.NORTH, state)
            .valid
        ).toBe(true);
        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.HEARTS }, Player.NORTH, state).valid
        ).toBe(true);
        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.SPADES }, Player.NORTH, state).valid
        ).toBe(true);
      });

      it('should not allow same or lower game mode', () => {
        let state = createBiddingState(Player.SOUTH);
        state = processBid(state, Player.EAST, {
          type: BidActionType.BID,
          mode: GameMode.HEARTS,
        });

        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.CLUBS }, Player.NORTH, state).valid
        ).toBe(false);
        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.DIAMONDS }, Player.NORTH, state)
            .valid
        ).toBe(false);
        expect(
          isValidBid({ type: BidActionType.BID, mode: GameMode.HEARTS }, Player.NORTH, state).valid
        ).toBe(false);
      });

      it('should allow counter and recontre', () => {
        let state = createBiddingState(Player.SOUTH);
        state = processBid(state, Player.EAST, {
          type: BidActionType.BID,
          mode: GameMode.SPADES,
        });

        // Counter should be valid
        expect(isValidBid({ type: BidActionType.COUNTER }, Player.NORTH, state).valid).toBe(true);

        state = processBid(state, Player.NORTH, { type: BidActionType.COUNTER });

        // Recontre should be valid after counter
        expect(isValidBid({ type: BidActionType.RECONTRE }, Player.WEST, state).valid).toBe(true);
      });
    });
  });

  describe('processBid and bidding completion', () => {
    it('should complete bidding after 3 consecutive passes with a bid', () => {
      let state = createBiddingState(Player.SOUTH);
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.SPADES,
      });
      state = processBid(state, Player.NORTH, { type: BidActionType.PASS });
      state = processBid(state, Player.WEST, { type: BidActionType.PASS });
      state = processBid(state, Player.SOUTH, { type: BidActionType.PASS });

      expect(state.isComplete).toBe(true);
      expect(hasContract(state)).toBe(true);
    });

    it('should complete bidding with no contract if all pass', () => {
      let state = createBiddingState(Player.SOUTH);
      state = processBid(state, Player.EAST, { type: BidActionType.PASS });
      state = processBid(state, Player.NORTH, { type: BidActionType.PASS });
      state = processBid(state, Player.WEST, { type: BidActionType.PASS });
      state = processBid(state, Player.SOUTH, { type: BidActionType.PASS });

      expect(state.isComplete).toBe(true);
      expect(hasContract(state)).toBe(false);
    });

    it('should track the taker correctly', () => {
      let state = createBiddingState(Player.SOUTH);
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.SPADES,
      });
      state = processBid(state, Player.NORTH, { type: BidActionType.PASS });
      state = processBid(state, Player.WEST, { type: BidActionType.PASS });
      state = processBid(state, Player.SOUTH, { type: BidActionType.PASS });

      const result = getBiddingResult(state);
      expect(result.taker).toBe(Player.EAST);
      expect(result.gameMode).toBe(GameMode.SPADES);
    });

    it('should handle counter and recontre multipliers', () => {
      let state = createBiddingState(Player.SOUTH);
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.SPADES,
      });
      state = processBid(state, Player.NORTH, { type: BidActionType.COUNTER });
      state = processBid(state, Player.WEST, { type: BidActionType.RECONTRE });
      state = processBid(state, Player.SOUTH, { type: BidActionType.PASS });
      state = processBid(state, Player.EAST, { type: BidActionType.PASS });
      state = processBid(state, Player.NORTH, { type: BidActionType.PASS });

      expect(state.isComplete).toBe(true);
      const result = getBiddingResult(state);
      expect(result.bidMultiplier).toBe(BidMultiplier.RECONTRE);
    });
  });

  describe('hasContract', () => {
    it('should return true when bidding is complete with a contract', () => {
      let state = createBiddingState(Player.SOUTH);
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.SPADES,
      });
      state = processBid(state, Player.NORTH, { type: BidActionType.PASS });
      state = processBid(state, Player.WEST, { type: BidActionType.PASS });
      state = processBid(state, Player.SOUTH, { type: BidActionType.PASS });

      expect(hasContract(state)).toBe(true);
    });

    it('should return false when all players pass', () => {
      let state = createBiddingState(Player.SOUTH);
      state = processBid(state, Player.EAST, { type: BidActionType.PASS });
      state = processBid(state, Player.NORTH, { type: BidActionType.PASS });
      state = processBid(state, Player.WEST, { type: BidActionType.PASS });
      state = processBid(state, Player.SOUTH, { type: BidActionType.PASS });

      expect(hasContract(state)).toBe(false);
    });
  });

  describe('error handling', () => {
    describe('wrong player turn', () => {
      it('should throw error when wrong player tries to bid', () => {
        const state = createBiddingState(Player.SOUTH);
        // Current player should be EAST (counter-clockwise from SOUTH)
        expect(state.currentPlayer).toBe(Player.EAST);

        // Try to bid with wrong player
        expect(() => {
          processBid(state, Player.NORTH, { type: BidActionType.PASS });
        }).toThrow("Not player 2's turn to bid");

        expect(() => {
          processBid(state, Player.WEST, { type: BidActionType.PASS });
        }).toThrow("Not player 1's turn to bid");

        expect(() => {
          processBid(state, Player.SOUTH, { type: BidActionType.PASS });
        }).toThrow("Not player 0's turn to bid");
      });
    });

    describe('invalid bid validation', () => {
      it('should throw error when bidding after completion', () => {
        let state = createBiddingState(Player.SOUTH);
        // Complete the bidding
        state = processBid(state, Player.EAST, { type: BidActionType.PASS });
        state = processBid(state, Player.NORTH, { type: BidActionType.PASS });
        state = processBid(state, Player.WEST, { type: BidActionType.PASS });
        state = processBid(state, Player.SOUTH, { type: BidActionType.PASS });

        expect(state.isComplete).toBe(true);

        // Try to bid after completion - use the current player from state
        expect(() => {
          processBid(state, state.currentPlayer, {
            type: BidActionType.BID,
            mode: GameMode.SPADES,
          });
        }).toThrow('Invalid bid: Bidding is already complete');
      });

      it('should throw error when bidding same or lower mode', () => {
        let state = createBiddingState(Player.SOUTH);
        state = processBid(state, Player.EAST, {
          type: BidActionType.BID,
          mode: GameMode.HEARTS,
        });

        // Try to bid same mode
        expect(() => {
          processBid(state, Player.NORTH, { type: BidActionType.BID, mode: GameMode.HEARTS });
        }).toThrow('Invalid bid: Must bid higher than current mode');

        // Try to bid lower mode
        expect(() => {
          processBid(state, Player.NORTH, { type: BidActionType.BID, mode: GameMode.CLUBS });
        }).toThrow('Invalid bid: Must bid higher than current mode');
      });

      it('should throw error when countering with nothing to counter', () => {
        const state = createBiddingState(Player.SOUTH);

        expect(() => {
          processBid(state, Player.EAST, { type: BidActionType.COUNTER });
        }).toThrow('Invalid bid: Nothing to counter');
      });

      it('should throw error when countering own team', () => {
        let state = createBiddingState(Player.SOUTH);
        state = processBid(state, Player.EAST, {
          type: BidActionType.BID,
          mode: GameMode.SPADES,
        });
        state = processBid(state, Player.NORTH, { type: BidActionType.PASS });

        // WEST is teammate of EAST (both on WEST-EAST team)
        expect(() => {
          processBid(state, Player.WEST, { type: BidActionType.COUNTER });
        }).toThrow('Invalid bid: Cannot counter your own team');
      });

      it('should throw error when counter is already applied', () => {
        let state = createBiddingState(Player.SOUTH);
        state = processBid(state, Player.EAST, {
          type: BidActionType.BID,
          mode: GameMode.SPADES,
        });
        state = processBid(state, Player.NORTH, { type: BidActionType.COUNTER });

        // Try to counter again
        expect(() => {
          processBid(state, Player.WEST, { type: BidActionType.COUNTER });
        }).toThrow('Invalid bid: Already countered');
      });

      it('should throw error when recontre without counter', () => {
        let state = createBiddingState(Player.SOUTH);
        state = processBid(state, Player.EAST, {
          type: BidActionType.BID,
          mode: GameMode.SPADES,
        });

        expect(() => {
          processBid(state, Player.NORTH, { type: BidActionType.RECONTRE });
        }).toThrow('Invalid bid: Can only recontre after a counter');
      });

      it('should throw error when recontre by non-contracting team', () => {
        let state = createBiddingState(Player.SOUTH);
        state = processBid(state, Player.EAST, {
          type: BidActionType.BID,
          mode: GameMode.SPADES,
        });
        state = processBid(state, Player.NORTH, { type: BidActionType.COUNTER });
        state = processBid(state, Player.WEST, { type: BidActionType.PASS });

        // SOUTH is not on the contracting team (EAST-WEST)
        expect(() => {
          processBid(state, Player.SOUTH, { type: BidActionType.RECONTRE });
        }).toThrow('Invalid bid: Cannot recontre - you are not the contracting team');
      });
    });
  });

  describe('getAvailableGameModes', () => {
    it('should return all modes when no current bid', () => {
      const state = createBiddingState(Player.SOUTH);
      const modes = getAvailableGameModes(state);

      expect(modes).toEqual([
        GameMode.CLUBS,
        GameMode.DIAMONDS,
        GameMode.HEARTS,
        GameMode.SPADES,
        GameMode.NO_TRUMPS,
        GameMode.ALL_TRUMPS,
      ]);
    });

    it('should return only higher modes when there is a current bid', () => {
      let state = createBiddingState(Player.SOUTH);
      // SOUTH deals, so EAST is first
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.HEARTS,
      });

      const modes = getAvailableGameModes(state);

      expect(modes).toEqual([GameMode.SPADES, GameMode.NO_TRUMPS, GameMode.ALL_TRUMPS]);
    });

    it('should return empty array when at highest mode', () => {
      let state = createBiddingState(Player.SOUTH);
      // SOUTH deals, so EAST is first
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.ALL_TRUMPS,
      });

      const modes = getAvailableGameModes(state);

      expect(modes).toEqual([]);
    });
  });

  describe('getValidBidActionTypes', () => {
    it('should return PASS and BID when no current bid', () => {
      const state = createBiddingState(Player.SOUTH);
      // SOUTH deals, so EAST is first
      const actions = getValidBidActionTypes(Player.EAST, state);

      expect(actions).toContain(BidActionType.PASS);
      expect(actions).toContain(BidActionType.BID);
      expect(actions).not.toContain(BidActionType.COUNTER);
      expect(actions).not.toContain(BidActionType.RECONTRE);
    });

    it('should include COUNTER for opposite team', () => {
      let state = createBiddingState(Player.SOUTH);
      // SOUTH deals, so EAST is first
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.HEARTS,
      });

      // NORTH is next, opposite team from EAST
      const actions = getValidBidActionTypes(Player.NORTH, state);

      expect(actions).toContain(BidActionType.PASS);
      expect(actions).toContain(BidActionType.BID);
      expect(actions).toContain(BidActionType.COUNTER);
      expect(actions).not.toContain(BidActionType.RECONTRE);
    });

    it('should not include COUNTER for same team', () => {
      let state = createBiddingState(Player.SOUTH);
      // SOUTH deals, so EAST is first
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.HEARTS,
      });

      // WEST is same team as EAST
      const actions = getValidBidActionTypes(Player.WEST, state);

      expect(actions).toContain(BidActionType.PASS);
      expect(actions).toContain(BidActionType.BID);
      expect(actions).not.toContain(BidActionType.COUNTER);
    });

    it('should include RECONTRE for same team after counter', () => {
      let state = createBiddingState(Player.SOUTH);
      // SOUTH deals, so EAST is first
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.HEARTS,
      });
      state = processBid(state, Player.NORTH, { type: BidActionType.COUNTER });

      // WEST is same team as EAST (the bidder)
      const actions = getValidBidActionTypes(Player.WEST, state);

      expect(actions).toContain(BidActionType.PASS);
      expect(actions).toContain(BidActionType.BID);
      expect(actions).toContain(BidActionType.RECONTRE);
      expect(actions).not.toContain(BidActionType.COUNTER);
    });

    it('should return empty array when bidding is complete', () => {
      let state = createBiddingState(Player.SOUTH);
      // SOUTH deals, so EAST is first
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.HEARTS,
      });
      state = processBid(state, Player.NORTH, { type: BidActionType.PASS });
      state = processBid(state, Player.WEST, { type: BidActionType.PASS });
      state = processBid(state, Player.SOUTH, { type: BidActionType.PASS });

      const actions = getValidBidActionTypes(Player.EAST, state);

      expect(actions).toEqual([]);
    });

    it('should not include BID when at highest mode', () => {
      let state = createBiddingState(Player.SOUTH);
      // SOUTH deals, so EAST is first
      state = processBid(state, Player.EAST, {
        type: BidActionType.BID,
        mode: GameMode.ALL_TRUMPS,
      });

      // NORTH is opposite team
      const actions = getValidBidActionTypes(Player.NORTH, state);

      expect(actions).toContain(BidActionType.PASS);
      expect(actions).toContain(BidActionType.COUNTER);
      expect(actions).not.toContain(BidActionType.BID);
    });
  });
});
