export const State = Object.freeze({
  BOOT: 'BOOT',
  LOADING: 'LOADING',
  READY: 'READY',
  TEST_ROOM: 'TEST_ROOM',
  INVENTORY: 'INVENTORY',
  INSPECTION: 'INSPECTION',
  PUZZLE: 'PUZZLE',
  SESSION_ENDED: 'SESSION_ENDED',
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
    this.previous = null
    this.current = State.BOOT
  }

  startSession() {
    this.reset()
    this.current = State.LOADING
  }

  enter(state) {
    this.current = state
    this.previous = null
  }

  ready() {
    this.enter(State.MAIN_MENU)
  }

  pause() {
    if (![State.MAIN_MENU, State.TEST_ROOM].includes(this.current)) return
    this.previous = this.current
    this.current = State.PAUSED
  }

  resume() {
    if (this.current === State.PAUSED) this.enter(this.previous)
  }
}
