const limit = 300000
const floodLimit = 30000

export function initialClock(flooded = false) {
  return { started:false, elapsed:0, remaining:300, floodRemaining:flooded ? 30 : null }
}

export function validClock(data, flooded) {
  if (!data || typeof data.started !== 'boolean') return false
  const { elapsed, remaining, floodRemaining } = data
  const precise = seconds => Number.isFinite(seconds) && Math.abs(Math.round(seconds*1000)/1000-seconds) < 1e-9
  if (!precise(elapsed) || !precise(remaining) || elapsed < 0 || remaining <= 0 ||
    Math.abs(elapsed + remaining - 300) > 0.000001 || (!data.started && elapsed !== 0)) return false
  if (!flooded) return floodRemaining === null
  return precise(floodRemaining) && floodRemaining > 0 && floodRemaining <= 30 &&
    30 - floodRemaining <= elapsed + 0.000001
}

export function formatTime(seconds) {
  const total = Math.ceil(seconds)
  return [Math.floor(total/60),total%60].map(n=>String(n).padStart(2,'0')).join(':')
}

// Integer milliseconds of active play. Never persist a wall-clock timestamp as a deadline.
export class ChapterClock {
  anchor = null
  outcome = null

  constructor(data = initialClock(), now = () => performance.now()) {
    this.now = now
    this.started = data.started
    this.elapsedMs = Math.round(data.elapsed * 1000)
    this.floodAt = data.floodRemaining === null ? null : this.elapsedMs + Math.round(data.floodRemaining * 1000)
  }

  get elapsed() { return this.elapsedMs / 1000 }
  get remaining() { return (limit - this.elapsedMs) / 1000 }
  get floodRemaining() { return this.floodAt === null ? null : (this.floodAt-this.elapsedMs)/1000 }

  snapshot() {
    const { started, elapsed, remaining, floodRemaining } = this
    return { started, elapsed, remaining, floodRemaining }
  }

  resume() {
    if (this.outcome || this.anchor !== null) return
    this.started = true
    this.anchor = Math.floor(this.now())
  }

  pause() {
    this.tick()
    this.anchor = null
  }

  tick() {
    if (this.anchor === null) return this.outcome
    const now = Math.max(this.anchor, Math.floor(this.now()))
    const deadline = Math.min(limit, this.floodAt ?? Infinity)
    this.elapsedMs = Math.min(deadline, this.elapsedMs + now - this.anchor)
    this.anchor = now
    if (this.elapsedMs === deadline) {
      this.outcome = deadline === limit ? 'timeout' : 'flooded'
      this.anchor = null
    }
    return this.outcome
  }

  flood() {
    if (this.floodAt !== null || this.tick()) return false
    this.floodAt = this.elapsedMs + floodLimit
    return true
  }

  escape() {
    if (this.anchor === null || this.tick()) return null
    this.anchor = null
    this.outcome = 'escaped'
    return { ...this.snapshot(), flooded:this.floodAt !== null, grace:(limit-this.elapsedMs+60000)/1000 }
  }
}
