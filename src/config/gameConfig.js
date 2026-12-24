export const gameConfig = {
  title: 'No Escape, Just Beats',
  debug: import.meta.env?.DEV ?? false,
  unitsPerMeter: 1,
  maxDelta: 0.1,
  physics: { timestep: 1 / 60, maxSubsteps: 6, gravity: { x: 0, y: -9.81, z: 0 } },
  audio: { master: 0.8, music: 0.6, effects: 0.8, ambience: 0.65 },
}
