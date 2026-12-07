package cn.toside.music.car.speech

import kotlin.math.sqrt

/**
 * Lightweight energy gate, not a neural VAD. Count audio samples, not inference/wall time.
 *
 * The noise floor is the minimum of the smoothed frame level over the last ~2 s (minimum statistics).
 * It is updated on every frame, so stationary noise of any level (road, engine, A/C) is tracked even
 * when it is louder than the absolute floor; speech pauses between syllables keep it from following speech.
 */
internal class SpeechEndpoint {
    private companion object {
        const val FRAME = 320 // 20 ms; independent of AudioRecord read sizes.
        const val MIN_SPEECH = 1920 // Consecutive voiced audio; rejects clicks and road bumps (<120 ms).
        const val END_SILENCE = 19200 // 1.2 s after the last sustained speech.
        const val NO_SPEECH = 96000 // 6 s without any speech.
        const val MAX_SAMPLES = 320000 // 20 s hard limit.
        const val ABSOLUTE_FLOOR = 0.004
        const val SNR = 3.0 // ~9.5 dB above the noise floor.
        const val SUB_WINDOW = 25 // Frames (0.5 s) per minimum-tracking sub-window.
        const val SUB_WINDOWS = 4 // Noise floor window: 2 s.
    }

    private var samples = 0
    private var lastVoice = 0
    private var voiced = 0
    private var frameEnergy = 0.0
    private var frameSamples = 0
    private var level = -1.0
    private val windowMin = DoubleArray(SUB_WINDOWS) { Double.MAX_VALUE }
    private var currentMin = Double.MAX_VALUE
    private var subWindowFrames = 0
    private var subWindowIndex = 0
    var heardSpeech = false
        private set

    fun accept(pcm: ShortArray, count: Int) {
        require(count in 0..pcm.size)
        for (i in 0 until count) {
            val value = pcm[i] / 32768.0
            frameEnergy += value * value
            samples++
            if (++frameSamples < FRAME) continue
            val rms = sqrt(frameEnergy / frameSamples)
            // Light smoothing (~40 ms) lowers frame-to-frame variance of noise before taking minima.
            level = if (level < 0) rms else level * 0.6 + rms * 0.4
            currentMin = minOf(currentMin, level)
            val noise = minOf(currentMin, windowMin.min())
            if (rms > maxOf(ABSOLUTE_FLOOR, noise * SNR)) {
                voiced += frameSamples
                if (voiced >= MIN_SPEECH) {
                    heardSpeech = true
                    lastVoice = samples // Only sustained speech extends the utterance.
                }
            } else {
                voiced = 0
            }
            if (++subWindowFrames >= SUB_WINDOW) {
                windowMin[subWindowIndex] = currentMin
                subWindowIndex = (subWindowIndex + 1) % SUB_WINDOWS
                currentMin = Double.MAX_VALUE
                subWindowFrames = 0
            }
            frameEnergy = 0.0
            frameSamples = 0
        }
    }

    fun isEndpoint(): Boolean = samples >= MAX_SAMPLES ||
        (heardSpeech && samples - lastVoice >= END_SILENCE) || (!heardSpeech && samples >= NO_SPEECH)
}
