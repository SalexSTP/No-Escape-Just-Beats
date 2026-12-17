import '@fontsource/barlow-condensed/latin-800-italic.css'
import { Game } from './core/Game.js'
import { gameConfig } from './config/gameConfig.js'
import { FpsCounter } from './ui/FpsCounter.js'

document.title = gameConfig.title
const viewport = document.querySelector('#viewport')
// Vite can serve different module URLs for the same entry during development.
viewport.game ??= new Game(viewport, new FpsCounter(document.querySelector('#counter')))
export const game = viewport.game
game.start()

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (viewport.game !== game) return
    game.dispose()
    delete viewport.game
  })
}
