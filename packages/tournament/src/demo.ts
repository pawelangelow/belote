#!/usr/bin/env tsx

import { RandomBot, runMatch } from './index';
import { Player } from '@belote/engine';

console.log('🎴 Belote Tournament Demo\n');
console.log('Running a match with 4 RandomBots...\n');

// Create 4 bots
const bots: [RandomBot, RandomBot, RandomBot, RandomBot] = [
  new RandomBot('South Bot'),
  new RandomBot('West Bot'),
  new RandomBot('North Bot'),
  new RandomBot('East Bot'),
];

console.log('Bots:');
console.log(`  ${bots[0].name} (Team North-South)`);
console.log(`  ${bots[1].name} (Team East-West)`);
console.log(`  ${bots[2].name} (Team North-South)`);
console.log(`  ${bots[3].name} (Team East-West)`);
console.log();

// Run a match of 5 games
const gamesPerMatch = 5;
const targetScore = 501;

console.log(`Running ${gamesPerMatch} games (first to ${targetScore} points wins each game)...\n`);

const startTime = Date.now();
const result = runMatch(bots, gamesPerMatch, targetScore);
const duration = Date.now() - startTime;

console.log('═══════════════════════════════════════════════════════');
console.log('                   MATCH RESULTS');
console.log('═══════════════════════════════════════════════════════\n');

console.log(`Winner: Team ${result.winner === 0 ? 'North-South' : 'East-West'}`);
console.log();

console.log('Games Won:');
console.log(`  Team North-South: ${result.gamesWon[0]}`);
console.log(`  Team East-West:   ${result.gamesWon[1]}`);
console.log();

console.log('Total Points:');
console.log(`  Team North-South: ${result.totalPoints[0]}`);
console.log(`  Team East-West:   ${result.totalPoints[1]}`);
console.log();

console.log('Individual Games:');
result.games.forEach((game, index) => {
  const winnerTeam = game.winner === 0 ? 'North-South' : 'East-West';
  console.log(
    `  Game ${index + 1}: ${winnerTeam} won (${game.scores[0]}-${game.scores[1]}) in ${game.rounds} rounds`
  );
});

console.log();
console.log(`Completed in ${duration}ms`);
console.log('═══════════════════════════════════════════════════════');

