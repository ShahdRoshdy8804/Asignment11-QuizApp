class SoundManager {
    constructor() {
        this.audioContext = null;
    }

    getContext() {
        if (!this.audioContext) {
            const AudioContext =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContext) return null;

            this.audioContext = new AudioContext();
        }

        if (this.audioContext.state === "suspended") {
            this.audioContext.resume();
        }

        return this.audioContext;
    }

    playTone(frequency, duration, type = "sine") {
        const context = this.getContext();

        if (!context) return;

        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.15, context.currentTime);

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            context.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.start();
        oscillator.stop(context.currentTime + duration);
    }

    playCorrect() {
        this.playTone(660, 0.15);

        setTimeout(() => {
            this.playTone(880, 0.2);
        }, 120);
    }

    playWrong() {
        this.playTone(220, 0.3, "triangle");
    }

    playTimeUp() {
        this.playTone(330, 0.2);

        setTimeout(() => {
            this.playTone(220, 0.3);
        }, 200);
    }
}

const soundManager = new SoundManager();

export default soundManager;