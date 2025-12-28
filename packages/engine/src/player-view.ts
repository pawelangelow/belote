import { GameState, Player, Declaration, Team, Trick } from './types';
import { getPlayerTeam } from './player-utils';

/**
 * Secured declaration - hides cards from other players
 */
export interface SecuredDeclaration {
  type: string;
  points: number;
  cards?: any[];  // Only present for the viewing player's own declarations
}

/**
 * Player-specific view of the game state
 * Hides information the player shouldn't know (other players' hands, cards in their declarations)
 */
export interface PlayerView {
  // Player identity
  player: Player;
  team: Team;
  
  // Game info
  phase: string;
  dealer: Player;
  currentPlayer: Player;
  
  // Player's own hand (only their cards)
  hand: any[];
  
  // Bidding info (all visible)
  bids: Array<{ player: Player; bid: any }>;
  gameMode: any;
  bidMultiplier: any;
  taker: Player | null;
  
  // Declarations (secured - only types and points, not cards for other players)
  declarations: Record<Player, SecuredDeclaration[]>;
  beloteCount: Record<Team, number>;
  
  // Playing (completed tricks and current trick are visible)
  currentTrick: Array<{ player: Player; card: any }>;
  completedTricks: Trick[];
  
  // Scoring (all visible)
  teamScores: Record<Team, number>;
  roundScores: Record<Team, number>;
  hangingPoints: number;
}

/**
 * Secures declarations by hiding cards from other players
 */
function secureDeclarations(
  declarations: Record<Player, Declaration[]>,
  viewingPlayer: Player
): Record<Player, SecuredDeclaration[]> {
  const secured: Record<Player, SecuredDeclaration[]> = {
    [Player.NORTH]: [],
    [Player.EAST]: [],
    [Player.SOUTH]: [],
    [Player.WEST]: [],
  };
  
  for (const player of [Player.NORTH, Player.EAST, Player.SOUTH, Player.WEST]) {
    secured[player] = declarations[player].map(decl => {
      if (player === viewingPlayer) {
        // Player can see their own cards
        return {
          type: decl.type,
          points: decl.points,
          cards: decl.cards,
        };
      } else {
        // Other players: hide the cards
        return {
          type: decl.type,
          points: decl.points,
          // cards omitted
        };
      }
    });
  }
  
  return secured;
}

/**
 * Creates a player-specific view of the game state
 * Hides information that the player shouldn't know:
 * - Other players' hands
 * - Cards in other players' declarations (type and points are visible)
 * 
 * @param state - The full game state
 * @param player - The player viewing the state
 * @returns A secured view of the game state for this player
 */
export function getPlayerView(state: GameState, player: Player): PlayerView {
  return {
    player,
    team: getPlayerTeam(player),
    
    // Game info
    phase: state.phase,
    dealer: state.dealer,
    currentPlayer: state.currentPlayer,
    
    // Only this player's hand
    hand: state.hands[player],
    
    // Bidding (all visible)
    bids: state.bids,
    gameMode: state.gameMode,
    bidMultiplier: state.bidMultiplier,
    taker: state.taker,
    
    // Secured declarations
    declarations: secureDeclarations(state.declarations, player),
    beloteCount: state.beloteCount,
    
    // Playing (completed tricks are visible, current trick is visible)
    currentTrick: state.currentTrick,
    completedTricks: state.completedTricks,
    
    // Scoring (all visible)
    teamScores: state.teamScores,
    roundScores: state.roundScores,
    hangingPoints: state.hangingPoints,
  };
}

