import brezzaMarinaVideo from "./brezza marina.mp4";
import bridgertonVideo from "./briderton.mp4";
import celestialVideo from "./celestial.mp4";
import clubCapriVideo from "./club capri.mp4";
import dolceVitaVideo from "./dolce vita.mp4";
import majesticWhiteVideo from "./majestic white.mp4";
import sakuraKoiVideo from "./sakura koi.mp4";
import sidiBouSaidVideo from "./Mediterranean_Sea_harbor_bougain.mp4";

export const INVITATION_VIDEOS = {
  "brezza-marina": brezzaMarinaVideo,
  bridgerton: bridgertonVideo,
  celestial: celestialVideo,
  "club-capri": clubCapriVideo,
  "dolce-vita": dolceVitaVideo,
  "majestic-white": majesticWhiteVideo,
  "sakura-koi": sakuraKoiVideo,
  "sidi-bousaid": sidiBouSaidVideo,
};

export function getInvitationVideo(templateId) {
  return INVITATION_VIDEOS[templateId] || null;
}
