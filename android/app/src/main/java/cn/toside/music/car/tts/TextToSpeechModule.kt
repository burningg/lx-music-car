package cn.toside.music.car.tts

import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Log
import com.facebook.react.bridge.Arguments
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
    /** Recent diagnostics, drained by JS into the in-app log so they can be read on the head unit without adb. */
    private val diagLines = ArrayDeque<String>()

    private fun diag(warn: Boolean, msg: String) {
        if (warn) Log.w(TAG, msg) else Log.d(TAG, msg)
        synchronized(diagLines) {
            diagLines.addLast(msg)
            while (diagLines.size > MAX_DIAG) diagLines.removeFirst()
        }
    }

    @ReactMethod
    fun drainLogs(promise: Promise) {
        val lines = Arguments.createArray()
        synchronized(diagLines) {
            for (line in diagLines) lines.pushString(line)
            diagLines.clear()
        }
        promise.resolve(lines)
    }

    override fun getName() = "TextToSpeechModule"

    companion object {
        private const val TAG = "LxTts"
        private const val MAX_DIAG = 60
    }

    private val focusListener = AudioManager.OnAudioFocusChangeListener { change ->
        diag(false, "audio focus change: $change")
        // A transient loss is typically a phone call or navigation prompt: stop instead of overlapping it.
        // A permanent loss is usually our own player starting the song the user just asked for;
        // replies are short, so let them finish instead of cutting them off at the first word.
        if (change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) main.post { stopInternal() }
    }

    private val progressListener = object : UtteranceProgressListener() {
        override fun onStart(utteranceId: String?) { diag(false, "onStart $utteranceId") }
        override fun onDone(utteranceId: String?) { diag(false, "onDone $utteranceId"); settle(utteranceId, true) }
        @Deprecated("Deprecated in Java")
        override fun onError(utteranceId: String?) { diag(true, "onError $utteranceId"); settle(utteranceId, false) }
        override fun onError(utteranceId: String?, errorCode: Int) { diag(true, "onError $utteranceId code=$errorCode"); settle(utteranceId, false) }
        override fun onStop(utteranceId: String?, interrupted: Boolean) { diag(false, "onStop $utteranceId interrupted=$interrupted"); settle(utteranceId, false) }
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
                    diag(true, "engine unavailable, not speaking")
                    promise.resolve(false)
                    return@ensureEngine
                }
                val locale = Locale.forLanguageTag(language)
                // A new reply replaces whatever is still being spoken.
                stopInternal()
                // Don't give up when the engine reports missing voice data: engines such as Google TTS
                // can often still speak (network voice or a close variant). Log it so failures are visible.
                val langResult = tts.setLanguage(locale)
                if (langResult < TextToSpeech.LANG_AVAILABLE) diag(true, "language $language not fully available ($langResult), speaking anyway")
                val id = "assistant-" + (++utteranceCounter)
                pendingUtterances[id] = promise
                requestFocus()
                val result = tts.speak(text, TextToSpeech.QUEUE_FLUSH, Bundle(), id)
                diag(result != TextToSpeech.SUCCESS, "speak($id, $language, voice=${tts.voice?.name}) -> $result")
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
        val engines = installedEngines()
        val defaultSynth = try {
            Settings.Secure.getString(context.contentResolver, "tts_default_synth")
        } catch (e: Exception) {
            "error: $e"
        }
        diag(false, "sdk=${Build.VERSION.SDK_INT} abis=${Build.SUPPORTED_ABIS.joinToString()} tts_default_synth=$defaultSynth engines=$engines")
        // Try the system default first, then every installed engine by package name: some head-unit ROMs
        // point the default at a removed vendor engine, so the plain constructor fails even with one installed.
        initEngine(listOf<String?>(null) + engines)
    }

    /** Packages that declare a TTS_SERVICE, i.e. the engines the framework could bind to. */
    private fun installedEngines(): List<String> = try {
        context.packageManager
            .queryIntentServices(Intent(TextToSpeech.Engine.INTENT_ACTION_TTS_SERVICE), 0)
            .mapNotNull { it.serviceInfo?.packageName }
            .distinct()
    } catch (e: Exception) {
        diag(true, "query TTS engines failed: $e")
        emptyList()
    }

    private fun initEngine(candidates: List<String?>) {
        val pkg = candidates.first()
        val rest = candidates.drop(1)
        var created: TextToSpeech? = null
        val listener = TextToSpeech.OnInitListener { status ->
            main.post {
                val tts = created
                diag(status != TextToSpeech.SUCCESS, "engine init (${pkg ?: "default"}) status=$status engine=${tts?.defaultEngine}")
                if (status == TextToSpeech.SUCCESS && tts != null && !invalidated) {
                    tts.setAudioAttributes(speechAttributes)
                    tts.setOnUtteranceProgressListener(progressListener)
                    engine = tts
                    ready = true
                } else {
                    // Leave state clean so the next call can retry (e.g. the engine was still installing).
                    tts?.shutdown()
                    if (!invalidated && rest.isNotEmpty()) {
                        initEngine(rest)
                        return@post
                    }
                }
                initializing = false
                val waiters = ArrayList(engineWaiters)
                engineWaiters.clear()
                for (waiter in waiters) waiter(if (ready) engine else null)
            }
        }
        created = if (pkg == null) {
            TextToSpeech(context.applicationContext, listener)
        } else {
            TextToSpeech(context.applicationContext, listener, pkg)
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
            val granted = audioManager.requestAudioFocus(focusRequest!!)
            diag(false, "request audio focus -> $granted")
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
