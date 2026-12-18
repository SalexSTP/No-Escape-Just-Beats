export class Inventory {
  slots = Array(4).fill(null)

  add(item) {
    const slot = this.slots.indexOf(null)
    if (slot < 0 || this.slots.some(entry => entry?.id === item.id)) return false
    this.slots[slot] = item
    return true
  }
}
