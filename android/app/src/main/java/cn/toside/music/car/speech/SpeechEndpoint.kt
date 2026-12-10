package cn.toside.music.car.speech

import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Lightweight energy gate, not a neural VAD. Count audio samples, not inference/wall time.
 *
 * Energy is measured after a 200 Hz high-pass filter, so engine/road rumble (mostly below 200 Hz) does not
 * look like speech; speech keeps its harmonics and formants above the cut-off.
 *
 * The noise floor is the minimum of the smoothed frame level over the last ~2 s (minimum statistics).
 * It is updated on every frame, so stationary noise of any level (road, engine, A/C) is tracked even
 * when it is louder than the absolute floor; speech pauses between syllables keep it from following speech.
 *
 * Once speech has been heard, a frame must also be within SPEECH_RATIO of the running speech level. Cabin noise
 * bursts (bumps, wind, indicator, passing cars) are usually well above the noise floor but far below close-talk
 * speech; without this they keep restarting the trailing-silence countdown after the user stopped talking.
 */
internal class SpeechEndpoint {
    private companion object {
        const val SAMPLE_RATE = OfflineSttEngine.SAMPLE_RATE
        const val FRAME = 320 // 20 ms; independent of AudioRecord read sizes.
        const val MIN_SPEECH = 1920 // Consecutive voiced audio; rejects clicks and road bumps (<120 ms).
        const val END_SILENCE = 19200 // 1.2 s after the last sustained speech.
        const val NO_SPEECH = 96000 // 6 s without any speech.
        const val MAX_SAMPLES = OfflineSttEngine.MAX_SAMPLES
        const val ABSOLUTE_FLOOR = 0.004
        const val SNR = 3.0 // ~9.5 dB above the noise floor.
        const val SPEECH_RATIO = 0.25 // ~12 dB below the average voiced speech level.
        const val SPEECH_LEVEL_ALPHA = 0.05 // Average over ~20 voiced frames (0.4 s).
        const val SUB_WINDOW = 25 // Frames (0.5 s) per minimum-tracking sub-window.
        const val SUB_WINDOWS = 4 // Noise floor window: 2 s.
        const val HIGH_PASS_HZ = 200.0

        // RBJ biquad high-pass, Butterworth Q, normalized by a0.
        val HP: DoubleArray = run {
            val w0 = 2 * PI * HIGH_PASS_HZ / SAMPLE_RATE
            val c = cos(w0)
            val alpha = sin(w0) / (2 * sqrt(0.5))
            val a0 = 1 + alpha
            doubleArrayOf((1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - alpha) / a0)
        }
    }

    private var samples = 0
    private var lastVoice = 0
    private var voiced = 0
    private var frameEnergy = 0.0
    private var frameSamples = 0
    private var level = -1.0
    private var speechLevel = 0.0
    private val windowMin = DoubleArray(SUB_WINDOWS) { Double.MAX_VALUE }
    private var currentMin = Double.MAX_VALUE
    private var subWindowFrames = 0
    private var subWindowIndex = 0
    private var x1 = 0.0
    private var x2 = 0.0
    private var y1 = 0.0
    private var y2 = 0.0
    var heardSpeech = false
        private set

    fun accept(pcm: ShortArray, count: Int) {
        require(count in 0..pcm.size)
        for (i in 0 until count) {
            val x = pcm[i] / 32768.0
            val value = HP[0] * x + HP[1] * x1 + HP[2] * x2 - HP[3] * y1 - HP[4] * y2
            x2 = x1; x1 = x; y2 = y1; y1 = value
            frameEnergy += value * value
            samples++
            if (++frameSamples < FRAME) continue
            val rms = sqrt(frameEnergy / frameSamples)
            // Light smoothing (~40 ms) lowers frame-to-frame variance of noise before taking minima.
            level = if (level < 0) rms else level * 0.6 + rms * 0.4
            currentMin = minOf(currentMin, level)
            val noise = minOf(currentMin, windowMin.min())
            val threshold = maxOf(ABSOLUTE_FLOOR, noise * SNR, speechLevel * SPEECH_RATIO)
            if (rms > threshold) {
                voiced += frameSamples
                if (voiced >= MIN_SPEECH) {
                    heardSpeech = true
                    lastVoice = samples // Only sustained speech extends the utterance.
                    speechLevel = if (speechLevel == 0.0) rms else speechLevel + (rms - speechLevel) * SPEECH_LEVEL_ALPHA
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
