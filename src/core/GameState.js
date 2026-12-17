export const State = Object.freeze({
  BOOT: 'BOOT',
  LOADING: 'LOADING',
  DEVELOPMENT: 'DEVELOPMENT',
  PAUSED: 'PAUSED',
  MAIN_MENU: 'MAIN_MENU',
  BASEMENT: 'BASEMENT',
  BASEMENT_FLOODING: 'BASEMENT_FLOODING',
  HOUSE_GRACE_PERIOD: 'HOUSE_GRACE_PERIOD',
  HOUSE_INVESTIGATION: 'HOUSE_INVESTIGATION',
  HOUSE_HUNT: 'HOUSE_HUNT',
  CUTSCENE: 'CUTSCENE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
})

export class GameState {
  current = State.BOOT

  reset() {
    this.current = State.BOOT
  }

  startSession() {
    this.reset()
    this.current = State.LOADING
  }

  ready() {
    if (this.current === State.LOADING) this.current = State.DEVELOPMENT
  }

  pause() {
    if (this.current === State.DEVELOPMENT) this.current = State.PAUSED
  }

  resume() {
    if (this.current === State.PAUSED) this.current = State.DEVELOPMENT
  }
}
