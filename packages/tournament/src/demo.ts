#!/usr/bin/env tsx

import { SmartBot, runMatch, TournamentLogger } from './index';
import { Player } from '@belote/engine';

console.log('🎴 Belote Tournament Demo\n');
console.log('Running a tournament with 4 SmartBots...\n');
console.log('(SmartBots make declarations and announce Belote)\n');

// Create 4 bots
const bots: [SmartBot, SmartBot, SmartBot, SmartBot] = [
  new SmartBot('South Bot'),
  new SmartBot('West Bot'),
  new SmartBot('North Bot'),
  new SmartBot('East Bot'),
];

console.log('Bots:');
console.log(`  ${bots[0].name} (Team North-South)`);
console.log(`  ${bots[1].name} (Team East-West)`);
console.log(`  ${bots[2].name} (Team North-South)`);
console.log(`  ${bots[3].name} (Team East-West)`);
console.log();

// Run a tournament of 5 matches
const matchCount = 5;
const targetScore = 151; // Standard match target

console.log(`Running ${matchCount} matches (first to ${targetScore} points wins each match)...\n`);

// Create tournament logger
const logger = new TournamentLogger();

const startTime = Date.now();
const result = runMatch(bots, matchCount, targetScore, logger);
const duration = Date.now() - startTime;

console.log('═══════════════════════════════════════════════════════');
console.log('                 TOURNAMENT RESULTS');
console.log('═══════════════════════════════════════════════════════\n');

console.log(`Winner: Team ${result.winner === 0 ? 'North-South' : 'East-West'}`);
console.log();

console.log('Matches Won:');
console.log(`  Team North-South: ${result.gamesWon[0]}`);
console.log(`  Team East-West:   ${result.gamesWon[1]}`);
console.log();

console.log('Total Points:');
console.log(`  Team North-South: ${result.totalPoints[0]}`);
console.log(`  Team East-West:   ${result.totalPoints[1]}`);
console.log();

console.log('Individual Matches:');
result.games.forEach((game, index) => {
  const winnerTeam = game.winner === 0 ? 'North-South' : 'East-West';
  console.log(
    `  Match ${index + 1}: ${winnerTeam} won (${game.scores[0]}-${game.scores[1]}) in ${game.rounds} rounds`
  );
});

console.log();
console.log(`Completed in ${duration}ms`);
console.log('═══════════════════════════════════════════════════════');

