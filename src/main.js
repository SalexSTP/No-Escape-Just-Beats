import '@fontsource/barlow-condensed/latin-800-italic.css'
import './styles/main.css'
import { Game } from './core/Game.js'
import { Overlay } from './ui/Overlay.js'

const viewport = document.querySelector('#viewport')
// Vite can serve different module URLs for the same entry during development.
viewport.game ??= new Game(viewport, new Overlay())
export const game = viewport.game
game.start()

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (viewport.game !== game) return
    game.dispose()
    delete viewport.game
  })
}
