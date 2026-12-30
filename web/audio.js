const key = 'mistvale:sound'
let context,
  noise,
  on = true
try {
  on = localStorage.getItem(key) !== 'off'
} catch {}
export const soundEnabled = () => on
export function enableAudio() {
  if (!on || !window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume().catch(() => {})
  } catch {}
}
export function toggleSound() {
  on = !on
  try {
    localStorage.setItem(key, on ? 'on' : 'off')
  } catch {}
  enableAudio()
}
function play(freq, end, duration, volume, type = 'sine', delay = 0) {
  const t = context.currentTime + delay
  const gain = context.createGain()
  let source
  if (type === 'noise') {
    if (!noise) {
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    source = context.createBufferSource()
    source.buffer = noise
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(freq, t)
    filter.frequency.exponentialRampToValueAtTime(end, t + duration)
    source.connect(filter).connect(gain)
  } else {
    source = context.createOscillator()
    source.type = type
    source.frequency.setValueAtTime(freq, t)
    source.frequency.exponentialRampToValueAtTime(end, t + duration)
    source.connect(gain)
  }
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.009)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  gain.connect(context.destination)
  source.start(t)
  source.stop(t + duration + 0.015)
}
const prev = {}
export function fx(kind) {
  if (!on || !context || context.state !== 'running') return
  if (performance.now() - (prev[kind] || 0) < 145) return
  prev[kind] = performance.now()
  switch (kind) {
    case 'click':
      play(640, 369, 0.085, 0.067, 'triangle')
      play(1379, 1026, 0.057, 0.035)
      break
    case 'deploy':
      play(180, 43, 0.584, 0.12)
      play(412, 2200, 0.42, 0.108, 'noise')
      break
    case 'cut':
    case 'sweep':
    case 'dash':
      play(6200, 220, 0.226, 0.087, 'noise')
      break
    case 'hit':
    case 'burst':
      play(183, 58, 0.116, 0.064)
      play(1050, 340, 0.093, 0.053, 'noise')
      break
    case 'ranger':
    case 'rain':
      play(2000, 6400, 0.158, 0.036, 'noise')
      break
    case 'gunner':
    case 'beam':
      play(2850, 123, 0.201, 0.139, 'noise')
      play(174, 49, 0.179, 0.081)
      break
    case 'quake':
    case 'fall':
      play(990, 105, 0.414, 0.104, 'noise')
      play(92, 33, 0.326, 0.115)
      break
    case 'bloom':
    case 'star':
    case 'capture':
    case 'upgrade':
      play(340, 1245, 0.482, 0.038, 'sine')
      play(860, 2556, 0.412, 0.063, 'noise')
      break
    case 'oracle':
      play(913, 310, 0.232, 0.024)
      break
  }
}
