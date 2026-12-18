import { readData, saveData } from '../utils/storage.js'

const controls = [
  ['W A S D', 'Move'], ['Mouse', 'Look around'], ['E', 'Interact'],
  ['Left Mouse Button', 'Use / Select'], ['Right Mouse Button', 'Inspect'],
  ['Shift', 'Sprint'], ['C', 'Hold to crouch'], ['Space', 'Special actions (planned)'],
  ['Tab', 'Open inventory'], ['Mouse Wheel', 'Adjust mechanisms (planned)'],
  ['P', 'Pause'], ['Esc', 'Release mouse / Pause'],
]

const achievements = [
  ['wasted', 'Wasted', "Destroy Mr. X's GTA collection."],
  ['hit', 'Certified Hit', 'Distract Mr. X with music five times.'],
  ['speed', 'Speedrunner', 'Escape the basement in under two minutes.'],
  ['swim', 'Swimming Lessons', 'Escape the basement during the flood.'],
  ['ghost', 'Ghost Producer', 'Escape the house without being detected.'],
  ['lore', 'The Lore Expert', 'Discover all story notes.'],
  ['close', 'Not Even Close', 'Escape during the final five seconds.'],
  ['escape', 'No Escape? Just Watch Me.', 'Successfully complete the game.'],
]

export function renderCollections() {
  document.querySelector('#keys').innerHTML = controls.map(([key, action]) => {
    const caps = key === 'W A S D' ? key.split(' ') : [key]
    return `<li><span>${caps.map(k => '<kbd>' + k + '</kbd>').join(' ')}</span>${action}</li>`
  }).join('')

  const key = 'nejb.achievements.v1'
  const saved = readData(key)
  const progress = Object.fromEntries(achievements.map(([id]) => [id, saved?.[id] === true]))
  saveData(key, progress)
  const count = Object.values(progress).filter(Boolean).length
  document.querySelector('#progress').textContent = count + '/' + achievements.length
  document.querySelector('#awards').innerHTML = achievements.map(([id, title, description]) =>
    `<li><div><strong>${title}</strong>${description}</div>
    <small>${progress[id] ? 'Unlocked' : 'Locked'}</small></li>`
  ).join('')
}
