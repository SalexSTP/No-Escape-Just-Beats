import { readData, saveData } from '../utils/storage.js'

const controls = [
  ['W A S D', 'Move'], ['Mouse', 'Look around'], ['E', 'Interact / apply equipped item'],
  ['Shift', 'Sprint'], ['C', 'Hold to crouch'],
  ['Space', 'Turn emergency valve'], ['Tab', 'Inventory'], ['Click / Drag', 'Rotate paper / move parts'], ['Mouse Wheel', 'Adjust lock or mirror'],
  ['P', 'Pause'], ['Esc', 'Release mouse / Pause'],
]

export const achievements = [
  ['wasted', 'Wasted', "Destroy Mr. X's GTA collection."],
  ['hit', 'Certified Hit', 'Distract Mr. X with music five times.'],
  ['speed', 'Speedrunner', 'Escape the basement within 90 seconds.'],
  ['plumber', 'Not a Plumber', 'Successfully stop the basement flooding.'],
  ['swim', 'Swimming Lessons', 'Escape the basement during the flood.'],
  ['ghost', 'Ghost Producer', 'Escape the house without being detected.'],
  ['lore', 'The Lore Expert', 'Discover all story notes.'],
  ['close', 'Not Even Close', 'Escape during the final five seconds.'],
  ['escape', 'No Escape? Just Watch Me.', 'Successfully complete the game.'],
]

const key = 'nejb.achievements.v1'

export function awardEscape(escape) {
  award([escape.elapsed <= 90 && 'speed', escape.flooded && 'swim'])
}

export function awardRecovery() {
  award(['plumber'])
}

function award(ids) {
  const saved = readData(key)
  const progress = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}
  const unlocked = ids.filter(id=>id && !progress[id])
  if (unlocked.length) {
    for (const id of unlocked) progress[id] = true
    if (saveData(key,progress)) {
      for (const id of unlocked) document.dispatchEvent(new CustomEvent('achievement-unlocked',{detail:{id}}))
    }
  }
}

export function renderCollections() {
  document.querySelector('#keys').innerHTML = controls.map(([key, action]) => {
    const caps = key === 'W A S D' ? key.split(' ') : [key]
    return `<li><span>${caps.map(k => '<kbd>' + k + '</kbd>').join(' ')}</span>${action}</li>`
  }).join('')

  const saved = readData(key)
  const progress = Object.fromEntries(achievements.map(([id]) => [id, saved?.[id] === true]))
  const count = Object.values(progress).filter(Boolean).length
  document.querySelector('#progress').textContent = count + '/' + achievements.length
  document.querySelector('#awards').innerHTML = achievements.map(([id, title, description]) =>
    `<li><div><strong>${title}</strong>${description}</div>
    <small>${progress[id] ? 'Unlocked' : 'Locked'}</small></li>`
  ).join('')
}
