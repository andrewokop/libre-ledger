export type OperationConfirmation = 'purchase' | 'sale'

const notes = {
  purchase: [440, 587.33],
  sale: [659.25, 880]
}

let context: AudioContext | undefined

export async function playOperationSound(operation: OperationConfirmation) {
  try {
    if (!window.AudioContext) return
    const audio = (context ??= new AudioContext())
    if (audio.state !== 'running') await audio.resume()

    for (const [index, frequency] of notes[operation].entries()) {
      const start = audio.currentTime + 0.01 + index * 0.09
      const end = start + 0.16
      const tone = audio.createOscillator()
      const volume = audio.createGain()
      tone.frequency.value = frequency
      volume.gain.setValueAtTime(0, start)
      volume.gain.linearRampToValueAtTime(0.08, start + 0.012)
      volume.gain.exponentialRampToValueAtTime(0.001, end)
      tone.connect(volume)
      volume.connect(audio.destination)
      tone.onended = () => {
        tone.disconnect()
        volume.disconnect()
      }
      tone.start(start)
      tone.stop(end)
    }
  } catch {
    // The visual confirmation is still available when audio playback is blocked.
  }
}
