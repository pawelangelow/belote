import { RandomBot } from './random-bot';
import { runGame, runMatch } from './match';
import { Player } from '@belote/engine';

describe('match', () => {
  describe('runGame', () => {
    it('should run a complete game with 4 bots', () => {
      const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
        new RandomBot('Bot 1'),
        new RandomBot('Bot 2'),
        new RandomBot('Bot 3'),
        new RandomBot('Bot 4'),
      ];

      const result = runGame(bots, Player.SOUTH, 501);

      expect(result.winner).toBeGreaterThanOrEqual(0);
      expect(result.winner).toBeLessThanOrEqual(1);
      expect(result.scores[0]).toBeGreaterThanOrEqual(0);
      expect(result.scores[1]).toBeGreaterThanOrEqual(0);
      expect(result.rounds).toBeGreaterThan(0);
      
      // One team should have won
      expect(
        result.scores[result.winner] >= 501 || 
        result.scores[result.winner] > result.scores[1 - result.winner]
      ).toBe(true);
    });

    it('should throw error if not exactly 4 bots', () => {
      const bots = [new RandomBot('Bot 1'), new RandomBot('Bot 2')] as any;
      
      expect(() => runGame(bots)).toThrow('Exactly 4 bots are required');
    });

    it('should rotate dealer correctly', () => {
      const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
        new RandomBot('Bot 1'),
        new RandomBot('Bot 2'),
        new RandomBot('Bot 3'),
        new RandomBot('Bot 4'),
      ];

      // Run games with different dealers
      const resultSouth = runGame(bots, Player.SOUTH, 501);
      const resultWest = runGame(bots, Player.WEST, 501);
      const resultNorth = runGame(bots, Player.NORTH, 501);
      const resultEast = runGame(bots, Player.EAST, 501);

      // All should complete successfully
      expect(resultSouth.winner).toBeGreaterThanOrEqual(0);
      expect(resultWest.winner).toBeGreaterThanOrEqual(0);
      expect(resultNorth.winner).toBeGreaterThanOrEqual(0);
      expect(resultEast.winner).toBeGreaterThanOrEqual(0);
    });
  });

  describe('runMatch', () => {
    it('should run a match with multiple games', () => {
      const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
        new RandomBot('Bot 1'),
        new RandomBot('Bot 2'),
        new RandomBot('Bot 3'),
        new RandomBot('Bot 4'),
      ];

      const result = runMatch(bots, 3, 501);

      expect(result.games).toHaveLength(3);
      expect(result.winner).toBeGreaterThanOrEqual(0);
      expect(result.winner).toBeLessThanOrEqual(1);
      expect(result.gamesWon[0] + result.gamesWon[1]).toBe(3);
      expect(result.totalPoints[0]).toBeGreaterThan(0);
      expect(result.totalPoints[1]).toBeGreaterThan(0);
    });

    it('should determine winner based on games won', () => {
      const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
        new RandomBot('Bot 1'),
        new RandomBot('Bot 2'),
        new RandomBot('Bot 3'),
        new RandomBot('Bot 4'),
      ];

      const result = runMatch(bots, 5, 501);

      // Winner should be the team with more games won
      if (result.gamesWon[0] > result.gamesWon[1]) {
        expect(result.winner).toBe(0);
      } else {
        expect(result.winner).toBe(1);
      }
    });

    it('should run single game match', () => {
      const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
        new RandomBot('Bot 1'),
        new RandomBot('Bot 2'),
        new RandomBot('Bot 3'),
        new RandomBot('Bot 4'),
      ];

      const result = runMatch(bots, 1, 501);

      expect(result.games).toHaveLength(1);
      expect(result.gamesWon[result.winner]).toBe(1);
    });
  });
});

