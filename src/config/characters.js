import { playerConfig } from './playerConfig.js'

function character(id, name) {
  return {
    id, name,
    // These are integration points only. No model or audio is loaded yet.
    modelPath: '/assets/models/characters/player-' + id + '.glb',
    animations: { idle: null, walk: null, run: null, crouch: null, hands: null },
    audioProfile: null,
    avatar: { layer: 1, castShadow: true, visibleInMirrors: true },
    dimensions: playerConfig,
  }
}

export const characters = {
  boy: character('boy', 'Boy'),
  girl: character('girl', 'Girl'),
}
