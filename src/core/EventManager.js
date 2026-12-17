export class EventManager {
  listeners = new Set()

  listen(target, type, listener, options) {
    target.addEventListener(type, listener, options)
    const remove = () => {
      target.removeEventListener(type, listener, options)
      this.listeners.delete(remove)
    }
    this.listeners.add(remove)
    return remove
  }

  dispose() {
    for (const remove of this.listeners) remove()
  }
}
