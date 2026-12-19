// An escapement in 6/8. All the stops, glass and brass are synthesized locally.
export function makeAudio() {
  let ctx, master, room, bed, close, hall, wave, steel, pin, wood, glass, tine, air
  let muted = false, lastHover = -1, lastOrbit = -1, nextBar = 0, measure = 0, quietUntil = 0
  const rand = (a, b) => a + Math.random() * (b - a)
  const ratio = n => 2 ** (n / 12)
  const hz = n => 440 * ratio(n - 69)
  const sr = 24000

  function gain(out, level) {
    const node = ctx.createGain()
    node.gain.value = level
    node.connect(out)
    return node
  }

  // A bank of damped modes excited by a short impulse. Render once, then
  // reuse the recordings at slightly different speeds for each tooth.
  function strike(fundamental, length, modes, hammer = 0, attack = .0004) {
    const b = ctx.createBuffer(1, Math.ceil(sr * length), sr)
    const data = b.getChannelData(0)
    for (const [multiple, amplitude, decay] of modes) {
      const w = 2 * Math.PI * fundamental * multiple / sr
      const r = Math.exp(-1 / (sr * decay))
      const k = 2 * Math.cos(w) * r
      let x = 0, y = amplitude * Math.sin(w)
      const end = Math.min(data.length, Math.ceil(8 * decay * sr))
      for (let i = 0; i < end; i++) {
        data[i] += y
        const s = k * y - r * r * x
        x = y
        y = s
      }
    }
    const fall = Math.exp(-1 / (sr * .002))
    for (let i = 0; i < data.length; i++) {
      if (i < 400) data[i] += hammer * rand(-1, 1)
      hammer *= fall
      data[i] *= Math.min(1, i / (attack * sr), (data.length - i) / 500)
    }
    return b
  }

  function makeRoom(out) {
    const rate = ctx.sampleRate
    const ir = ctx.createBuffer(2, Math.floor(rate * 2.35), rate)
    let seed = 83174
    const scatter = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
    for (let ch = 0; ch < 2; ch++) {
      const a = ir.getChannelData(ch)
      let low = 0, energy = 0
      for (let i = Math.floor(.023 * rate); i < a.length; i++) {
        const t = i / rate
        low += (.45 / (1 + t * 2)) * (2 * scatter() - 1 - low)
        a[i] = low * Math.min(1, (t - .023) * 28) * Math.exp(-2.55 * t)
        energy += a[i] * a[i]
      }
      const scale = .47 / Math.sqrt(energy)
      for (let i = 0; i < a.length; i++) a[i] *= scale
      for (const t of [.017, .031, .056, .069]) {
        a[Math.floor((t + .006 * scatter() - .003) * rate)] += .12 + .09 * scatter()
      }
    }
    const conv = ctx.createConvolver()
    conv.normalize = false
    conv.buffer = ir
    conv.connect(out)
    return conv
  }

  function send(source, level, pan, out) {
    const volume = gain(out, level)
    const panner = ctx.createStereoPanner()
    panner.pan.value = pan
    panner.connect(volume)
    source.connect(panner)
    return volume.gain
  }

  function hit(buffer, t, speed, level, pan, out = close) {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.playbackRate.value = speed
    send(src, level, pan, out)
    src.start(t)
  }

  function airSound(t, seconds, level, speed, pan, out = close) {
    const src = ctx.createBufferSource()
    src.buffer = air
    src.playbackRate.value = speed
    const vol = send(src, 0, pan, out)
    vol.setValueAtTime(0, t)
    vol.linearRampToValueAtTime(level, t + seconds * .38)
    vol.exponentialRampToValueAtTime(.00001, t + seconds)
    src.start(t, rand(0, .8))
    src.stop(t + seconds)
  }

  function chord(t, pitches, duration, level, out = bed) {
    pitches.forEach((note, i) => {
      const start = t + i * .074
      for (const side of [-1, 1]) {
        const osc = ctx.createOscillator()
        osc.setPeriodicWave(wave)
        osc.frequency.value = hz(note)
        osc.detune.value = side * rand(2.5, 6)
        const env = send(osc, 0, side * .57, out)
        const v = level * (i === 0 ? 1 : .65) * rand(.82, 1)
        env.setValueAtTime(0, start)
        env.linearRampToValueAtTime(v, start + duration * .29)
        env.linearRampToValueAtTime(v * .83, start + duration * .59)
        env.exponentialRampToValueAtTime(.00001, start + duration)
        osc.start(start)
        osc.stop(start + duration)
      }
    })
  }

  function note(t, midi, level, pan, out = hall) {
    hit(tine, t, ratio(midi - 76), level, pan, out)
  }

  const harmony = [
    [40, 47, 55, 62], [36, 48, 55, 59], [43, 50, 59, 64], [38, 45, 54, 64],
    [40, 47, 54, 62], [36, 48, 55, 59], [33, 45, 55, 60], [35, 47, 57, 62]
  ]
  const seals = [
    [71, 76, 79, 86], [72, 76, 79, 83], [74, 78, 81, 88], [71, 74, 79, 88]
  ]
  // Two verses for the upper comb, with space left for the puzzle keys.
  const comb = [
    [4,83, 5,78, 6,79, 9,74], [1,76, 6,71], [3,74, 5,79, 6,83, 10,81], [0,78],
    [3,71, 6,76, 9,78, 10,79], [0,83, 3,79, 8,76], [3,72, 6,71, 8,69], [2,66, 3,71],
    [6,67, 8,71, 10,74], [0,76, 4,83, 5,81, 6,79], [2,74, 4,71], [6,66, 9,69],
    [0,71, 4,78, 6,74], [0,72, 2,76, 6,79, 8,83], [0,81, 3,76, 9,72], [0,71]
  ]

  function score() {
    if (muted || document.hidden || ctx.state === 'suspended') return
    const now = ctx.currentTime
    if (nextBar > now + .45) return
    const t = Math.max(nextBar, now + .04)
    const bar = measure++ % comb.length
    nextBar = t + 4.8
    chord(t, harmony[bar % 8], 7.45, .015)
    const notes = comb[bar]
    for (let j = 0; j < notes.length; j += 2) {
      if (measure > 16 && Math.random() < .2) continue
      const when = t + notes[j] * .4 + rand(-.02, .02)
      const key = notes[j + 1]
      note(when, key, rand(.034, .054), rand(-.5, .5), bed)
      if (Math.random() < .22) note(when + .61, key, .013, .52, bed)
    }
    // The pendulum catches on alternating teeth, with a faint knock in the case.
    for (let j = 0; j < 8; j++) {
      const side = j % 2 ? 1 : -1
      const when = t + j * .6
      hit(pin, when, .88 + .13 * side, rand(.021, .028), side * .34, bed)
      hit(wood, when + .009, 1.58 + .18 * side, rand(.012, .018), side * .21, bed)
    }
  }

  function duck(t, seconds, floor) {
    quietUntil = Math.max(quietUntil, t + seconds)
    const g = bed.gain
    g.cancelScheduledValues(t)
    g.setTargetAtTime(floor, t, .06)
    g.setTargetAtTime(1, quietUntil, .55)
  }

  function fade() {
    if (!master) return
    const t = ctx.currentTime
    master.gain.cancelScheduledValues(t)
    master.gain.setTargetAtTime(muted || document.hidden ? 0 : .94, t, .018)
  }

  function start() {
    if (ctx) {
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try { ctx = new AC({latencyHint:'interactive'}) } catch { return }
    ctx.resume().catch(() => {})
    master = gain(ctx.destination, muted || document.hidden ? 0 : .94)
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -13
    limiter.knee.value = 9
    limiter.ratio.value = 4
    limiter.attack.value = .004
    limiter.release.value = .19
    limiter.connect(master)
    room = makeRoom(limiter)
    close = gain(limiter, 1)
    hall = gain(limiter, 1)
    bed = gain(limiter, 1)
    close.connect(gain(room, .16))
    hall.connect(gain(room, .31))
    bed.connect(gain(room, .47))
    wave = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, .36, .14, .035, .034, .014]))
    steel = strike(825, .44, [[1,.34,.036], [1.62,.21,.009], [2.57,.31,.016], [4.18,.19,.064], [6.5,.12,.011]], .77)
    wood = strike(157, .29, [[1,.73,.036], [1.45,.32,.022], [2.89,.21,.018], [5.47,.17,.008]], .46)
    pin = strike(1284, .15, [[1,.36,.014], [2.1,.31,.01], [3.66,.18,.022]], .8)
    glass = strike(hz(71), 2.7, [[1,.7,.39], [1.003,.16,.28], [2,.18,.2], [3.01,.09,.16], [5.37,.063,.066], [8.89,.066,.029]], .14, .0025)
    tine = strike(hz(76), 3.8, [[1,.61,.6], [1.002,.13,.49], [2,.23,.3], [2.77,.068,.12], [5.41,.12,.072], [8.94,.034,.055]], .12, .003)
    air = ctx.createBuffer(1, sr * 4, sr)
    const a = air.getChannelData(0)
    let brown = 0, pink = 0
    for (let i = 0; i < a.length; i++) {
      const x = rand(-1, 1)
      brown = .984 * brown + .028 * x
      pink = .75 * pink + .13 * x
      a[i] = (brown + pink + .05 * x) * Math.min(i / 150, 1, (a.length - i) / 150)
    }
    for (const side of [-1, 1]) {
      const src = ctx.createBufferSource()
      src.buffer = air
      src.loop = true
      src.playbackRate.value = .52 + .1 * side
      const level = send(src, 0, side * .76, bed)
      level.setTargetAtTime(.023, ctx.currentTime, .75)
      src.start(0, side + 1)
    }
    document.addEventListener('visibilitychange', fade)
    score()
    setInterval(score, 200)
  }

  function mute(value) {
    muted = !!value
    fade()
  }

  function latch(t, p, strength = 1) {
    hit(pin, t, rand(.95, 1.23), .15 * strength, p)
    hit(wood, t + .019, rand(.82, 1.16), .28 * strength, p)
    hit(steel, t + .024, rand(.8, 1.08), .16 * strength, p)
    hit(pin, t + .048, .77, .053 * strength, p)
  }

  function wind(t, p, reverse = false) {
    const dir = reverse ? -1 : 1
    airSound(t, .38, .27, .61, p)
    for (let i = 0; i < 6; i++) {
      const u = i / 5
      const when = t + .24 * (reverse ? u * u : 2 * u - u * u)
      hit(steel, when, .82 + dir * .28 * (u - .5), rand(.09, .155), p + dir * (u - .5) * .46)
      hit(wood, when + .005, 1.6 - .4 * u, .089, p)
    }
    latch(t + .268, p, .79)
  }

  function play(name, index = 0) {
    if (muted || !ctx || document.hidden) return
    const t = ctx.currentTime + .004
    const p = rand(-.22, .22)
    switch (name) {
      case 'hover':
        if (t - lastHover < .09) return
        lastHover = t
        hit(pin, t, rand(.87, 1.14), .051, p)
        hit(wood, t, 1.66, .047, p)
        break
      case 'click': latch(t, p, .71); break
      case 'orbit': {
        const gap = t - lastOrbit
        if (gap < .16) return
        lastOrbit = Math.max(t, lastOrbit + 1 / 6)
        const speed = rand(.89, 1.01) + .024 / gap
        const pan = .23 * Math.sign(index) + .53 * p
        airSound(t, .25, .18, .41 * speed, pan)
        hit(steel, t + .011, .69 * speed, rand(.043, .059), pan)
        hit(wood, t + .024, .83 * speed, rand(.066, .088), pan)
        break
      }
      case 'focus':
      case 'back': {
        const incoming = name === 'focus'
        latch(t, p, .62)
        airSound(t, .68, .235, .43, -p)
        hit(wood, t + .085, incoming ? .54 : .68, .23, -p)
        note(t + .08, incoming ? 76 : 71, .085, -p)
        break
      }
      case 'turn': wind(t, p); break
      case 'reset':
        wind(t, p, true)
        note(t + .17, 71, .076, p)
        note(t + .29, 64, .081, -p)
        break
      case 'light':
        latch(t, p, .69)
        hit(glass, t + .027, ratio(index % 2 ? 8 : 5), .105, p, hall)
        break
      case 'bell': {
        const n = Math.max(0, Math.min(4, index | 0))
        const pan = (n - 2) * .14
        duck(t, 1.8, .18)
        hit(wood, t, 1.31, .091, pan)
        hit(glass, t + .006, ratio([64, 67, 71, 74, 79][n] - 71), .34 + .012 * n, pan, hall)
        break
      }
      case 'error':
        hit(wood, t, .94, .33, p)
        hit(steel, t + .04, .47, .19, -p)
        hit(wood, t + .14, .64, .39, -p)
        note(t + .03, 64, .127, p)
        note(t + .15, 59, .16, -p)
        break
      case 'solve':
        duck(t, 1.75, .28)
        airSound(t, .54, .29, .32, -.2)
        latch(t + .16, .19, 1.17)
        hit(wood, t + .19, .54, .4, .21)
        seals[index & 3].forEach((key, i) => note(t + .22 + i * .106, key, .25 - i * .027, -.29 + i * .21))
        break
      case 'open':
        duck(t, 8.9, .05)
        wind(t, -.2, true)
        latch(t + .39, .24, 1.31)
        hit(wood, t + .421, .48, .54, .19)
        airSound(t + .25, 2.18, .32, .24, -.2, hall)
        chord(t + .4, [40, 47, 55, 62], 4.4, .048, hall)
        chord(t + 2.74, [36, 43, 59, 64], 4.1, .046, hall)
        chord(t + 4.8, [43, 50, 59, 69], 6, .044, hall)
        ;[64, 71, 76, 79, 83, 86, 90, 91].forEach((key, i) => note(t + .64 + i * .133, key, .218 - .012 * i, -.57 + i * .15))
        ;[88, 83, 79, 81, 86, 83, 91].forEach((key, i) => note(t + 2.76 + i * .51, key, i === 6 ? .095 : .165, .43 - .13 * i))
        for (let i = 0; i < 9; i++) airSound(t + 1.61 + .21 * i, .2, .124 - .008 * i, 1.13, Math.sin(i) * .42, hall)
        break
    }
  }
  return {start, mute, play}
}
