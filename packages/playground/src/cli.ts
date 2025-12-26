#!/usr/bin/env node

import inquirer from 'inquirer';
import {
  createGame,
  makeBid,
  playCard,
  GameState,
  GamePhase,
  GameMode,
  Player,
  Card,
  BidAction,
  BidActionType,
  Declaration,
  findAllDeclarations,
  getValidPlays,
  sortHand,
  canAnnounceBelote,
  areTeammates,
} from '@belote/engine';
import {
  displayGameHeader,
  displayPlayerHand,
  displayCurrentTrick,
  displayBiddingHistory,
  displayDeclarations,
  displayTrickResult,
  displayRoundResult,
  displayError,
  displaySuccess,
  displayCard,
  getPlayerName,
} from './display';
import { GameLogger } from './game-logger';

async function promptBid(player: Player, state: GameState): Promise<BidAction> {
  const choices: string[] = [BidActionType.PASS];

  // Can always bid higher
  if (state.gameMode === null) {
    choices.push(BidActionType.BID);
  } else {
    // Can bid higher modes
    const currentModeIndex = [
      GameMode.CLUBS,
      GameMode.DIAMONDS,
      GameMode.HEARTS,
      GameMode.SPADES,
      GameMode.NO_TRUMPS,
      GameMode.ALL_TRUMPS,
    ].indexOf(state.gameMode);

    if (currentModeIndex < 5) {
      // Can still bid higher
      choices.push(BidActionType.BID);
    }
  }

  // Can counter if opposite team has bid and no counter yet
  if (state.gameMode !== null && state.taker !== null) {
    if (!areTeammates(player, state.taker) && state.bidMultiplier === 'NORMAL') {
      choices.push(BidActionType.COUNTER);
    }

    // Can recontre if same team and counter exists
    if (areTeammates(player, state.taker) && state.bidMultiplier === 'COUNTER') {
      choices.push(BidActionType.RECONTRE);
    }
  }

  const { action } = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: `${getPlayerName(player)}, what do you want to do?`,
      choices,
    },
  ]);

  if (action === BidActionType.PASS) {
    return { type: BidActionType.PASS };
  }

  if (action === BidActionType.COUNTER) {
    return { type: BidActionType.COUNTER };
  }

  if (action === BidActionType.RECONTRE) {
    return { type: BidActionType.RECONTRE };
  }

  // BID action - choose mode
  const availableModes: GameMode[] = [];

  if (state.gameMode === null) {
    availableModes.push(
      GameMode.CLUBS,
      GameMode.DIAMONDS,
      GameMode.HEARTS,
      GameMode.SPADES,
      GameMode.NO_TRUMPS,
      GameMode.ALL_TRUMPS
    );
  } else {
    const hierarchy = [
      GameMode.CLUBS,
      GameMode.DIAMONDS,
      GameMode.HEARTS,
      GameMode.SPADES,
      GameMode.NO_TRUMPS,
      GameMode.ALL_TRUMPS,
    ];
    const currentIndex = hierarchy.indexOf(state.gameMode);
    availableModes.push(...hierarchy.slice(currentIndex + 1));
  }

  const { mode } = await inquirer.prompt([
    {
      type: 'list',
      name: 'mode',
      message: 'Choose game mode:',
      choices: availableModes,
    },
  ]);

  return { type: BidActionType.BID, mode };
}

async function promptDeclarations(player: Player, hand: Card[]): Promise<boolean> {
  const declarations = findAllDeclarations(hand);

  if (declarations.length === 0) {
    displaySuccess(`${getPlayerName(player)} has no declarations.`);
    return false;
  }

  console.log(`\n${getPlayerName(player)} found ${declarations.length} possible declaration(s):`);
  declarations.forEach((decl, idx) => {
    const cards = decl.cards.map((c) => displayCard(c)).join(' ');
    console.log(`  ${idx + 1}. ${decl.type} (${decl.points}pts): ${cards}`);
  });

  const { declare } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'declare',
      message: 'Do you want to declare these?',
      default: true,
    },
  ]);

  return declare;
}

async function promptCardPlay(
  player: Player,
  hand: Card[],
  currentTrick: Array<{ player: Player; card: Card }>,
  gameMode: GameMode
): Promise<Card> {
  const validPlays = getValidPlays(hand, currentTrick, gameMode, player);
  const sortedHand = sortHand(hand, gameMode);

  const choices = sortedHand.map((card, idx) => {
    const isValid = validPlays.some((v) => v.suit === card.suit && v.rank === card.rank);
    const display = displayCard(card);
    return {
      name: isValid ? display : `${display} (invalid)`,
      value: idx,
      disabled: !isValid,
    };
  });

  const { cardIndex } = await inquirer.prompt([
    {
      type: 'list',
      name: 'cardIndex',
      message: `${getPlayerName(player)}, choose a card to play:`,
      choices,
      pageSize: 10,
    },
  ]);

  return sortedHand[cardIndex];
}

async function runBiddingPhase(state: GameState, logger: GameLogger): Promise<GameState> {
  let currentState = state;

  logger.logBiddingStart();
  displayBiddingHistory(currentState.bids);

  while (currentState.phase === GamePhase.BIDDING) {
    const player = currentState.currentPlayer;

    displayPlayerHand(player, currentState.hands[player], currentState.gameMode);

    try {
      const bid = await promptBid(player, currentState);
      currentState = makeBid(currentState, player, bid);

      logger.logBid(player, bid);

      if (bid.type === BidActionType.PASS) {
        displaySuccess(`${getPlayerName(player)} passed.`);
      } else if (bid.type === BidActionType.COUNTER) {
        displaySuccess(`${getPlayerName(player)} countered!`);
      } else if (bid.type === BidActionType.RECONTRE) {
        displaySuccess(`${getPlayerName(player)} recontred!`);
      } else {
        displaySuccess(`${getPlayerName(player)} bids ${bid.mode}!`);
      }

      displayBiddingHistory(currentState.bids);
    } catch (error) {
      displayError((error as Error).message);
    }
  }

  logger.logBiddingResult(currentState);
  return currentState;
}

// Declarations phase has been removed - declarations now happen during the first trick

async function runPlayingPhase(state: GameState, logger: GameLogger): Promise<GameState> {
  let currentState = state;
  let trickNumber = 1;

  logger.logPlayingStart();
  console.log('\n━━━ Playing Phase ━━━\n');

  while (currentState.phase === GamePhase.PLAYING) {
    const player = currentState.currentPlayer;
    const isFirstTrick = currentState.completedTricks.length === 0;

    displayCurrentTrick(currentState.currentTrick);
    displayPlayerHand(player, currentState.hands[player], currentState.gameMode);

    try {
      // Prompt for declarations during the first trick
      let declarations: Declaration[] = [];
      if (isFirstTrick) {
        const shouldDeclare = await promptDeclarations(player, currentState.hands[player]);
        declarations = shouldDeclare ? findAllDeclarations(currentState.hands[player]) : [];

        if (declarations.length > 0) {
          console.log(`\n${getPlayerName(player)} declares:`);
          declarations.forEach((decl) => {
            console.log(`  - ${decl.type}: ${decl.points} points`);
          });
        }
      }

      // During PLAYING phase, gameMode is always set
      if (currentState.gameMode === null) {
        throw new Error('Game mode must be set during playing phase');
      }

      const card = await promptCardPlay(
        player,
        currentState.hands[player],
        currentState.currentTrick,
        currentState.gameMode
      );

      // Check if player can announce Belote
      let announceBelote = false;
      if (currentState.beloteTeam === null) {
        const canAnnounce = canAnnounceBelote(card, currentState.hands[player], currentState.gameMode, currentState.currentTrick);

        if (canAnnounce) {
          const { announce } = await inquirer.prompt([
            {
              type: 'confirm',
              name: 'announce',
              message: 'Announce Belote?',
              default: true,
            },
          ]);
          announceBelote = announce;
        }
      }

      const previousTrickLength = currentState.currentTrick.length;

      // Log the card play (before playing, so we have the full hand)
      logger.logCardPlay(player, currentState.hands[player], card, declarations, isFirstTrick);

      currentState = playCard(currentState, player, card, declarations, announceBelote);

      displaySuccess(`${getPlayerName(player)} played ${displayCard(card)}`);
      if (announceBelote) {
        displaySuccess(`${getPlayerName(player)} announces Belote! 🎉`);
      }

      // Check if trick was completed
      if (
        previousTrickLength === 3 &&
        currentState.currentTrick.length === 0 &&
        currentState.completedTricks.length === trickNumber
      ) {
        const lastTrick = currentState.completedTricks[trickNumber - 1];
        logger.logTrickResult(trickNumber, lastTrick.winner, lastTrick.points);
        displayTrickResult(trickNumber, lastTrick.winner, lastTrick.points);
        trickNumber++;

        // Display declarations after first trick is complete
        if (trickNumber === 2) {
          displayDeclarations(currentState);
        }

        // Pause before next trick
        await inquirer.prompt([
          {
            type: 'input',
            name: 'continue',
            message: 'Press Enter to continue...',
          },
        ]);
      }
    } catch (error) {
      displayError((error as Error).message);
    }
  }

  return currentState;
}

async function playGame(): Promise<void> {
  console.clear();

  const { dealer } = await inquirer.prompt([
    {
      type: 'list',
      name: 'dealer',
      message: 'Who should be the dealer?',
      choices: [
        { name: 'South (Team North-South)', value: Player.SOUTH },
        { name: 'West (Team East-West)', value: Player.WEST },
        { name: 'North (Team North-South)', value: Player.NORTH },
        { name: 'East (Team East-West)', value: Player.EAST },
      ],
      default: Player.SOUTH,
    },
  ]);

  // Create game logger
  const logger = new GameLogger();
  logger.logGameStart(dealer as Player);

  let game = createGame(dealer as Player);

  displayGameHeader(game);

  // Bidding phase
  game = await runBiddingPhase(game, logger);

  if (game.phase === GamePhase.FINISHED) {
    displayError('No one took! Round is over.');
    logger.logGameEnd();
    logger.save();
    return;
  }

  displayGameHeader(game);

  // Playing phase (declarations happen during first trick)
  game = await runPlayingPhase(game, logger);

  // Show results
  logger.logRoundResult(game);
  displayRoundResult(game);

  // End game logging
  logger.logGameEnd();
  logger.save();

  // Ask to play again
  const { playAgain } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'playAgain',
      message: 'Play another round?',
      default: true,
    },
  ]);

  if (playAgain) {
    await playGame();
  } else {
    console.log('\nThanks for playing!\n');
  }
}

// Start the game
playGame().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
