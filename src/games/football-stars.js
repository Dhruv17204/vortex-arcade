// Football Stars - 3D Championship Soccer Shootout
import { PenaltyKick } from './penalty-kick.js';

export class FootballStars extends PenaltyKick {
  getControls() {
    return 'Mouse: Aim Target | Hold Click / Space: Charge Power | A / D: Curve Swerve';
  }
}
