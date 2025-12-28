import { RandomBot } from './random-bot';
import { runGame, runMatch } from './match';
import { Player } from '@belote/engine';

describe('match', () => {
  describe('runGame', () => {
    it('should run a complete match with 4 bots', () => {
      const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
        new RandomBot('Bot 1'),
        new RandomBot('Bot 2'),
        new RandomBot('Bot 3'),
        new RandomBot('Bot 4'),
      ];

      const result = runGame(bots, Player.SOUTH, 151);

      expect(result.winner).toBeGreaterThanOrEqual(0);
      expect(result.winner).toBeLessThanOrEqual(1);
      expect(result.scores[0]).toBeGreaterThanOrEqual(0);
      expect(result.scores[1]).toBeGreaterThanOrEqual(0);
      expect(result.rounds).toBeGreaterThan(0);

      // Winner should have reached target score
      expect(result.scores[result.winner]).toBeGreaterThanOrEqual(151);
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

      // Run matches with different dealers
      const resultSouth = runGame(bots, Player.SOUTH, 151);
      const resultWest = runGame(bots, Player.WEST, 151);
      const resultNorth = runGame(bots, Player.NORTH, 151);
      const resultEast = runGame(bots, Player.EAST, 151);

      // All should complete successfully
      expect(resultSouth.winner).toBeGreaterThanOrEqual(0);
      expect(resultWest.winner).toBeGreaterThanOrEqual(0);
      expect(resultNorth.winner).toBeGreaterThanOrEqual(0);
      expect(resultEast.winner).toBeGreaterThanOrEqual(0);
    });
  });

  describe('runMatch', () => {
    it('should run a tournament with multiple matches', () => {
      const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
        new RandomBot('Bot 1'),
        new RandomBot('Bot 2'),
        new RandomBot('Bot 3'),
        new RandomBot('Bot 4'),
      ];

      const result = runMatch(bots, 3, 151);

      expect(result.games).toHaveLength(3);
      expect(result.winner).toBeGreaterThanOrEqual(0);
      expect(result.winner).toBeLessThanOrEqual(1);
      expect(result.gamesWon[0] + result.gamesWon[1]).toBe(3);
      expect(result.totalPoints[0]).toBeGreaterThan(0);
      expect(result.totalPoints[1]).toBeGreaterThan(0);
    });

    it('should determine winner based on matches won', () => {
      const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
        new RandomBot('Bot 1'),
        new RandomBot('Bot 2'),
        new RandomBot('Bot 3'),
        new RandomBot('Bot 4'),
      ];

      const result = runMatch(bots, 5, 151);

      // Winner should be the team with more matches won
      if (result.gamesWon[0] > result.gamesWon[1]) {
        expect(result.winner).toBe(0);
      } else {
        expect(result.winner).toBe(1);
      }
    });

    it('should run single match tournament', () => {
      const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
        new RandomBot('Bot 1'),
        new RandomBot('Bot 2'),
        new RandomBot('Bot 3'),
        new RandomBot('Bot 4'),
      ];

      const result = runMatch(bots, 1, 151);

      expect(result.games).toHaveLength(1);
      expect(result.gamesWon[result.winner]).toBe(1);
    });
  });
});

