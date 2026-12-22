let audio: AudioContext | null = null

/** Phones only allow sound that a tap has unlocked, so call this from the tap that starts the timer. */
export function unlockSound() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
  } catch {
    // No sound available: the timer still shows on screen.
  }
}

export function chime() {
  navigator.vibrate?.([150, 80, 150])
  if (audio?.state !== 'running') return
  for (const [delay, pitch] of [[0, 660], [0.18, 880]]) {
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    const start = audio.currentTime + delay
    tone.frequency.value = pitch
    gain.gain.setValueAtTime(0.25, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35)
    tone.connect(gain).connect(audio.destination)
    tone.start(start)
    tone.stop(start + 0.35)
  }
}
