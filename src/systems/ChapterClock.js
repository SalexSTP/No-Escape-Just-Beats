export const basementSeconds = 180
const floodLimit = 30000

export const maxWater = 1.68

// A completed pair stays closed. A second emergency bypasses the shutoffs.
export function recoveryState(seconds = 30) {
  return { hits:[0,0], height:maxWater*(1-seconds/30), drainMs:0 }
}

export function initialClock(flooded = false) {
  return { started:false, elapsed:0, remaining:basementSeconds, floodRemaining:flooded ? 30 : null }
}

export function validClock(data, flooded, legacy = false) {
  if (!data || typeof data.started !== 'boolean') return false
  const { elapsed, remaining, floodRemaining } = data
  const precise = seconds => Number.isFinite(seconds) && Math.abs(Math.round(seconds*1000)/1000-seconds) < 1e-9
  const budget = legacy ? 300 : data.legacyBudget ?? basementSeconds
  const r = data.recovery
  if (r !== undefined) {
    if (!r || !Array.isArray(r.hits) || r.hits.length !== 2 ||
      !r.hits.every(n=>Number.isInteger(n) && n>=0 && n<=2) ||
      (r.suspended !== undefined && (!Number.isInteger(r.suspended) || r.suspended < 0 ||
        r.suspended >= floodLimit || r.suspended > elapsed*1000+1e-6)) ||
      !Number.isFinite(r.height) || r.height < 0 || r.height > maxWater ||
      !Number.isInteger(r.drainMs) || r.drainMs < 0 || r.drainMs > 10000) return false
    if (flooded ? r.drainMs !== 0 : (!r.hits.every(n=>n===2) || (!r.drainMs && r.height))) return false
  }
  if (!precise(budget) || budget < basementSeconds || budget > 300 ||
    remaining > (legacy ? 300 : basementSeconds) || (!data.started && !legacy && budget !== basementSeconds)) return false
  if (!precise(elapsed) || !precise(remaining) || elapsed < 0 || remaining <= 0 ||
    Math.abs(elapsed + remaining - budget - (r?.suspended ?? 0)/1000) > 0.000001 || (!data.started && elapsed !== 0)) return false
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
    // Older runs may already have spent time with a suspended clock.
    // Preserve the saved balance and keep the deadline fixed from here on.
    this.legacyBudget = data.legacyBudget
    this.limit = Math.round((data.elapsed + data.remaining) * 1000)
    this.recovery = data.recovery ? structuredClone(data.recovery)
      : data.floodRemaining === null ? null : recoveryState(data.floodRemaining)
    this.now = now
    this.started = data.started
    this.elapsedMs = Math.round(data.elapsed * 1000)
    this.floodAt = data.floodRemaining === null ? null : this.elapsedMs + Math.round(data.floodRemaining * 1000)
  }

  get elapsed() { return this.elapsedMs / 1000 }
  get used() { return this.recovery?.hits.every(n=>n===2) ?? false }
  get recoverable() { return this.floodAt !== null && !this.used && !this.outcome }
  get height() { return this.recovery?.height ?? 0 }
  get inflow() {
    if (this.floodAt === null) return 0
    return this.used ? 1 : 1 - 0.07*(this.recovery.hits[0]+this.recovery.hits[1])
  }
  get remaining() { return (this.limit - this.elapsedMs) / 1000 }
  get floodRemaining() { return this.floodAt === null ? null : (this.floodAt-this.elapsedMs)/1000 }

  snapshot() {
    const { started, elapsed, remaining, floodRemaining } = this
    const data = { started, elapsed, remaining, floodRemaining }
    if (this.legacyBudget !== undefined) data.legacyBudget = this.legacyBudget
    if (this.recovery) data.recovery = structuredClone(this.recovery)
    return data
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
    const r = this.recovery
    const deadline = Math.min(this.limit, this.floodAt ?? Infinity)
    const previous = this.elapsedMs
    this.elapsedMs = Math.min(deadline, this.elapsedMs + now - this.anchor)
    const dt = this.elapsedMs - previous
    if (this.floodAt !== null) {
      r.height = Math.min(maxWater,r.height + dt*maxWater/floodLimit*this.inflow)
    } else if (r?.drainMs) {
      const remaining = Math.max(0,r.drainMs-dt)
      r.height *= remaining/r.drainMs
      r.drainMs = remaining
    }
    this.anchor = now
    if (this.elapsedMs === deadline) {
      this.outcome = deadline === this.limit ? 'timeout' : 'flooded'
      this.anchor = null
    }
    return this.outcome
  }

  flood() {
    if (this.floodAt !== null || this.tick()) return false
    this.recovery ??= recoveryState()
    this.recovery.drainMs = 0
    this.floodAt = this.elapsedMs + floodLimit
    return true
  }

  valve(index) {
    if (!this.recoverable || ![0,1].includes(index)) return null
    const hits = this.recovery.hits[index]
    if (hits === 2) return null
    const cursor = Math.abs((this.elapsedMs % 2200)/1100 - 1)
    const center = [[0.28,0.72],[0.65,0.32]][index][hits]
    return {cursor,center,width:0.26}
  }

  attempt(index) {
    if (this.anchor === null || this.tick()) return false
    const zone = this.valve(index)
    if (!zone || Math.abs(zone.cursor-zone.center) > zone.width/2) return false
    this.recovery.hits[index]++
    if (this.used) {
      this.floodAt = null
      this.recovery.drainMs = 10000
    }
    return true
  }

  escape() {
    if (this.anchor === null || this.tick()) return null
    this.anchor = null
    this.outcome = 'escaped'
    return { ...this.snapshot(), flooded:this.floodAt !== null, grace:Math.round(this.remaining*1000+60000)/1000 }
  }
}
