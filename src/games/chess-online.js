// Chess Online - Multiplayer Staunton Wooden Chess
import { ChessBlitz } from './chess-blitz.js';

export class ChessOnline extends ChessBlitz {
  getControls() {
    return 'Click Piece: Select Square | Click Green Ring: Execute Move | Supports Local 2-Player Pass & Play & Grandmaster AI';
  }
}
