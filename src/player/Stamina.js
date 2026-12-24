const maximum = 100
const recoveryThreshold = 20

export class Stamina {
  value = maximum
  delay = 0
  exhausted = false

  static valid(s) {
    return Number.isFinite(s?.value) && s.value >= 0 && s.value <= maximum &&
      Number.isFinite(s.delay) && s.delay >= 0 && s.delay <= 1 &&
      typeof s.exhausted === 'boolean' && (s.exhausted ? s.value < recoveryThreshold : s.value > 0)
  }

  snapshot() {
    return { value:this.value, delay:this.delay, exhausted:this.exhausted }
  }

  restore(data) {
    if (!Stamina.valid(data)) return
    this.value = data.value
    this.delay = data.delay
    this.exhausted = data.exhausted
  }

  update(dt, sprinting) {
    if (sprinting && !this.exhausted) {
      this.value -= dt * maximum / 8
      this.delay = 1
      if (this.value < 1e-8) {
        this.value = 0
        this.exhausted = true
      }
      return
    }
    const waiting = Math.min(dt,this.delay)
    this.delay -= waiting
    this.value += (dt-waiting)*maximum/6
    if (this.value >= maximum-1e-8) this.value = maximum
    if (this.value >= recoveryThreshold-1e-8) {
      this.value = Math.max(this.value,recoveryThreshold)
      this.exhausted = false
    }
  }
}
