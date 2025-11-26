export class AudioManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)()

        this.masterGain = this.ctx.createGain()
        this.masterGain.gain.value = 1.0
        this.masterGain.connect(this.ctx.destination)

        this.musicGain = this.ctx.createGain()
        this.musicGain.gain.value = 0.5
        this.musicGain.connect(this.masterGain)

        this.sfxGain = this.ctx.createGain()
        this.sfxGain.gain.value = 0.5
        this.sfxGain.connect(this.masterGain)

        this.isMuted = false
    }

    setMusicVolume(volume) {
        this.musicGain.gain.value = volume
    }

    setSFXVolume(volume) {
        this.sfxGain.gain.value = volume
    }

    playJump() {
        if (this.isMuted) return
        this.resumeContext()

        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()

        osc.connect(gain)
        gain.connect(this.sfxGain)

        osc.type = 'square'
        osc.frequency.setValueAtTime(150, this.ctx.currentTime)
        osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.1)

        gain.gain.setValueAtTime(0.5, this.ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1)

        osc.start()
        osc.stop(this.ctx.currentTime + 0.1)
    }

    playCollect() {
        if (this.isMuted) return
        this.resumeContext()

        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()

        osc.connect(gain)
        gain.connect(this.sfxGain)

        osc.type = 'sine'
        osc.frequency.setValueAtTime(1200, this.ctx.currentTime)
        osc.frequency.exponentialRampToValueAtTime(2000, this.ctx.currentTime + 0.1)

        gain.gain.setValueAtTime(0.5, this.ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1)

        osc.start()
        osc.stop(this.ctx.currentTime + 0.1)
    }

    playCrash() {
        if (this.isMuted) return
        this.resumeContext()

        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()

        osc.connect(gain)
        gain.connect(this.sfxGain)

        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(100, this.ctx.currentTime)
        osc.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + 0.3)

        gain.gain.setValueAtTime(0.8, this.ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3)

        osc.start()
        osc.stop(this.ctx.currentTime + 0.3)
    }

    resumeContext() {
        if (this.ctx.state === 'suspended') {
            this.ctx.resume()
        }
    }

    startMusic() {
        if (this.isMuted) return
        this.resumeContext()

        // Simple Bassline
        const bassOsc = this.ctx.createOscillator()
        const bassGain = this.ctx.createGain()

        bassOsc.connect(bassGain)
        bassGain.connect(this.musicGain)

        bassOsc.type = 'sawtooth'
        bassOsc.frequency.value = 110 // A2

        // LFO for filter effect
        const lfo = this.ctx.createOscillator()
        lfo.type = 'sine'
        lfo.frequency.value = 2 // 2Hz modulation
        const lfoGain = this.ctx.createGain()
        lfoGain.gain.value = 500

        const filter = this.ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = 1000

        bassOsc.disconnect()
        bassOsc.connect(filter)
        filter.connect(bassGain)

        lfo.connect(lfoGain)
        lfoGain.connect(filter.frequency)
        lfo.start()

        bassGain.gain.value = 0.1 // Low volume background

        bassOsc.start()

        // Loop notes
        const notes = [110, 110, 130.81, 98] // A, A, C, G
        let noteIndex = 0

        setInterval(() => {
            bassOsc.frequency.setValueAtTime(notes[noteIndex], this.ctx.currentTime)
            noteIndex = (noteIndex + 1) % notes.length
        }, 500) // Change every 500ms
    }
}
