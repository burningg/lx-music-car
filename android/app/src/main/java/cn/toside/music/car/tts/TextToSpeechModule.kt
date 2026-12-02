package cn.toside.music.car.tts

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.Locale

/**
 * Speaks assistant replies with the system TextToSpeech engine, so replies are audible without TalkBack.
 * Every promise resolves with a boolean (spoken or not) and never rejects: callers fall back to other feedback.
 * All state is touched on the main thread only; engine callbacks are re-posted to it.
 */
class TextToSpeechModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private val main = Handler(Looper.getMainLooper())
    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val speechAttributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANT)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build()

    private var engine: TextToSpeech? = null
    private var ready = false
    private var initializing = false
    private var invalidated = false
    private val engineWaiters = ArrayList<(TextToSpeech?) -> Unit>()
    private val pendingUtterances = HashMap<String, Promise>()
    private var utteranceCounter = 0
    private var focusRequest: AudioFocusRequest? = null

    override fun getName() = "TextToSpeechModule"

    private val focusListener = AudioManager.OnAudioFocusChangeListener { change ->
        // Another app took focus for good (e.g. a phone call): stop talking instead of overlapping it.
        if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) main.post { stopInternal() }
    }

    private val progressListener = object : UtteranceProgressListener() {
        override fun onStart(utteranceId: String?) {}
        override fun onDone(utteranceId: String?) { settle(utteranceId, true) }
        @Deprecated("Deprecated in Java")
        override fun onError(utteranceId: String?) { settle(utteranceId, false) }
        override fun onError(utteranceId: String?, errorCode: Int) { settle(utteranceId, false) }
        override fun onStop(utteranceId: String?, interrupted: Boolean) { settle(utteranceId, false) }
    }

    @ReactMethod
    fun isAvailable(promise: Promise) {
        main.post {
            if (invalidated) {
                promise.resolve(false)
            } else {
                ensureEngine { promise.resolve(it != null) }
            }
        }
    }

    @ReactMethod
    fun speak(text: String, language: String, promise: Promise) {
        main.post {
            if (invalidated || text.isBlank()) {
                promise.resolve(false)
                return@post
            }
            ensureEngine { tts ->
                if (tts == null || invalidated) {
                    promise.resolve(false)
                    return@ensureEngine
                }
                val locale = Locale.forLanguageTag(language)
                if (tts.isLanguageAvailable(locale) < TextToSpeech.LANG_AVAILABLE) {
                    promise.resolve(false)
                    return@ensureEngine
                }
                // A new reply replaces whatever is still being spoken.
                stopInternal()
                tts.language = locale
                val id = "assistant-" + (++utteranceCounter)
                pendingUtterances[id] = promise
                requestFocus()
                val result = tts.speak(text, TextToSpeech.QUEUE_FLUSH, Bundle(), id)
                if (result != TextToSpeech.SUCCESS) settle(id, false)
            }
        }
    }

    @ReactMethod
    fun stop() {
        main.post { stopInternal() }
    }

    private fun stopInternal() {
        engine?.stop()
        val ids = pendingUtterances.keys.toList()
        for (id in ids) settle(id, false)
    }

    private fun settle(utteranceId: String?, spoken: Boolean) {
        main.post {
            val promise = pendingUtterances.remove(utteranceId) ?: return@post
            promise.resolve(spoken)
            if (pendingUtterances.isEmpty()) abandonFocus()
        }
    }

    private fun ensureEngine(callback: (TextToSpeech?) -> Unit) {
        if (ready) {
            callback(engine)
            return
        }
        engineWaiters.add(callback)
        if (initializing) return
        initializing = true
        var created: TextToSpeech? = null
        created = TextToSpeech(context.applicationContext) { status ->
            main.post {
                initializing = false
                val tts = created
                if (status == TextToSpeech.SUCCESS && tts != null && !invalidated) {
                    tts.setAudioAttributes(speechAttributes)
                    tts.setOnUtteranceProgressListener(progressListener)
                    engine = tts
                    ready = true
                } else {
                    // Leave state clean so the next call can retry (e.g. the engine was still installing).
                    tts?.shutdown()
                }
                val waiters = ArrayList(engineWaiters)
                engineWaiters.clear()
                for (waiter in waiters) waiter(if (ready) engine else null)
            }
        }
    }

    private fun requestFocus() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (focusRequest == null) {
                focusRequest = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(speechAttributes)
                    .setOnAudioFocusChangeListener(focusListener, main)
                    .build()
            }
            audioManager.requestAudioFocus(focusRequest!!)
        } else {
            @Suppress("DEPRECATION")
            audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
        }
    }

    private fun abandonFocus() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
        } else {
            @Suppress("DEPRECATION")
            audioManager.abandonAudioFocus(focusListener)
        }
    }

    override fun invalidate() {
        main.post {
            invalidated = true
            stopInternal()
            val waiters = ArrayList(engineWaiters)
            engineWaiters.clear()
            for (waiter in waiters) waiter(null)
            engine?.shutdown()
            engine = null
            ready = false
        }
        super.invalidate()
    }
}
