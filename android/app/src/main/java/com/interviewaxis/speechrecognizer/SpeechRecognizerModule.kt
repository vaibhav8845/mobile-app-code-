package com.interviewaxis.speechrecognizer

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener

class SpeechRecognizerModule(reactContext: ReactApplicationContext) : 
    ReactContextBaseJavaModule(reactContext), PermissionListener {

    private var speechRecognizer: SpeechRecognizer? = null
    private var isListening = false
    private var permissionPromise: Promise? = null
    private val mainHandler = Handler(Looper.getMainLooper())

    companion object {
        const val NAME = "SpeechRecognizerModule"
        private const val PERMISSION_REQUEST_CODE = 1001
        
        // Event names
        const val EVENT_SPEECH_START = "onSpeechStart"
        const val EVENT_SPEECH_END = "onSpeechEnd"
        const val EVENT_SPEECH_RESULTS = "onSpeechResults"
        const val EVENT_SPEECH_PARTIAL_RESULTS = "onSpeechPartialResults"
        const val EVENT_SPEECH_ERROR = "onSpeechError"
        const val EVENT_SPEECH_VOLUME_CHANGED = "onSpeechVolumeChanged"
        const val EVENT_SPEECH_READY = "onSpeechReady"
    }

    override fun getName(): String = NAME

    private fun sendEvent(eventName: String, params: WritableMap?) {
        reactApplicationContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(eventName, params)
    }

    @ReactMethod
    fun isAvailable(promise: Promise) {
        val context = reactApplicationContext
        val available = SpeechRecognizer.isRecognitionAvailable(context)
        promise.resolve(available)
    }

    @ReactMethod
    fun requestPermissions(promise: Promise) {
        val context = reactApplicationContext
        val activity = getCurrentActivity()
        
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Activity is null")
            return
        }

        val hasPermission = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED

        if (hasPermission) {
            promise.resolve(true)
            return
        }

        permissionPromise = promise
        
        if (activity is PermissionAwareActivity) {
            activity.requestPermissions(
                arrayOf(Manifest.permission.RECORD_AUDIO),
                PERMISSION_REQUEST_CODE,
                this
            )
        } else {
            promise.reject("PERMISSION_ERROR", "Activity does not support permission requests")
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<String>,
        grantResults: IntArray
    ): Boolean {
        if (requestCode == PERMISSION_REQUEST_CODE) {
            val granted = grantResults.isNotEmpty() && 
                         grantResults[0] == PackageManager.PERMISSION_GRANTED
            permissionPromise?.resolve(granted)
            permissionPromise = null
            return true
        }
        return false
    }

    @ReactMethod
    fun startListening(locale: String, promise: Promise) {
        val context = reactApplicationContext
        val activity = getCurrentActivity()
        
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Activity is null")
            return
        }

        // Check if speech recognition is available
        if (!SpeechRecognizer.isRecognitionAvailable(context)) {
            promise.reject("NOT_AVAILABLE", "Speech recognition is not available on this device")
            return
        }

        // Check permission
        val hasPermission = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasPermission) {
            promise.reject("NO_PERMISSION", "Microphone permission not granted")
            return
        }

        if (isListening) {
            promise.reject("ALREADY_LISTENING", "Speech recognizer is already listening")
            return
        }

        try {
            mainHandler.post {
                try {
                    // Create speech recognizer on UI thread
                    speechRecognizer?.destroy()
                    speechRecognizer = SpeechRecognizer.createSpeechRecognizer(context)
                    
                    speechRecognizer?.setRecognitionListener(object : RecognitionListener {
                        override fun onReadyForSpeech(params: Bundle?) {
                            isListening = true
                            val event = Arguments.createMap()
                            event.putBoolean("ready", true)
                            sendEvent(EVENT_SPEECH_READY, event)
                        }

                        override fun onBeginningOfSpeech() {
                            val event = Arguments.createMap()
                            event.putBoolean("started", true)
                            sendEvent(EVENT_SPEECH_START, event)
                        }

                        override fun onRmsChanged(rmsdB: Float) {
                            val event = Arguments.createMap()
                            event.putDouble("value", rmsdB.toDouble())
                            sendEvent(EVENT_SPEECH_VOLUME_CHANGED, event)
                        }

                        override fun onBufferReceived(buffer: ByteArray?) {
                            // Not used
                        }

                        override fun onEndOfSpeech() {
                            isListening = false
                            val event = Arguments.createMap()
                            event.putBoolean("ended", true)
                            sendEvent(EVENT_SPEECH_END, event)
                        }

                        override fun onError(error: Int) {
                            isListening = false
                            val errorMessage = getErrorMessage(error)
                            val event = Arguments.createMap()
                            event.putInt("code", error)
                            event.putString("message", errorMessage)
                            sendEvent(EVENT_SPEECH_ERROR, event)
                        }

                        override fun onResults(results: Bundle?) {
                            isListening = false
                            val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            val confidence = results?.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES)
                            
                            val event = Arguments.createMap()
                            val resultsArray = Arguments.createArray()
                            
                            matches?.forEach { match ->
                                resultsArray.pushString(match)
                            }
                            
                            event.putArray("results", resultsArray)
                            event.putBoolean("isFinal", true)
                            
                            if (confidence != null && confidence.isNotEmpty()) {
                                event.putDouble("confidence", confidence[0].toDouble())
                            }
                            
                            sendEvent(EVENT_SPEECH_RESULTS, event)
                        }

                        override fun onPartialResults(partialResults: Bundle?) {
                            val matches = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            
                            val event = Arguments.createMap()
                            val resultsArray = Arguments.createArray()
                            
                            matches?.forEach { match ->
                                resultsArray.pushString(match)
                            }
                            
                            event.putArray("results", resultsArray)
                            event.putBoolean("isFinal", false)
                            sendEvent(EVENT_SPEECH_PARTIAL_RESULTS, event)
                        }

                        override fun onEvent(eventType: Int, params: Bundle?) {
                            // Not used
                        }
                    })

                    // Create recognition intent
                    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                        putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
                        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                        putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
                        // Extended silence detection for continuous listening (2 minutes interview)
                        // Increase silence thresholds to keep mic open for full 2 minutes
                        putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 120000L)
                        putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 100000L)
                        putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 120000L)
                    }

                    speechRecognizer?.startListening(intent)
                    promise.resolve(true)
                    
                } catch (e: Exception) {
                    promise.reject("START_ERROR", "Failed to start speech recognition: ${e.message}")
                }
            }
        } catch (e: Exception) {
            promise.reject("START_ERROR", "Failed to start speech recognition: ${e.message}")
        }
    }

    @ReactMethod
    fun stopListening(promise: Promise) {
        try {
            mainHandler.post {
                speechRecognizer?.stopListening()
                isListening = false
                promise.resolve(true)
            }
        } catch (e: Exception) {
            promise.reject("STOP_ERROR", "Failed to stop speech recognition: ${e.message}")
        }
    }

    @ReactMethod
    fun cancel(promise: Promise) {
        try {
            mainHandler.post {
                speechRecognizer?.cancel()
                isListening = false
                promise.resolve(true)
            }
        } catch (e: Exception) {
            promise.reject("CANCEL_ERROR", "Failed to cancel speech recognition: ${e.message}")
        }
    }

    @ReactMethod
    fun restartListening(locale: String, promise: Promise) {
        // Restart listening without destroying the recognizer (avoids mic on/off sound)
        val context = reactApplicationContext
        
        try {
            mainHandler.post {
                try {
                    // Cancel current session without destroying
                    speechRecognizer?.cancel()
                    
                    // Small delay before restarting
                    mainHandler.postDelayed({
                        try {
                            if (speechRecognizer != null) {
                                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
                                    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                                    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
                                    // Increase silence thresholds to keep mic open for full 2 minutes
                                    putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 120000L)
                                    putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 100000L)
                                    putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 120000L)
                                }
                                speechRecognizer?.startListening(intent)
                            }
                        } catch (e: Exception) {
                            // Silently fail restart
                        }
                    }, 100)
                    
                    promise.resolve(true)
                } catch (e: Exception) {
                    promise.reject("RESTART_ERROR", "Failed to restart: ${e.message}")
                }
            }
        } catch (e: Exception) {
            promise.reject("RESTART_ERROR", "Failed to restart speech recognition: ${e.message}")
        }
    }

    @ReactMethod
    fun destroy(promise: Promise) {
        try {
            mainHandler.post {
                speechRecognizer?.destroy()
                speechRecognizer = null
                isListening = false
                promise.resolve(true)
            }
        } catch (e: Exception) {
            promise.reject("DESTROY_ERROR", "Failed to destroy speech recognizer: ${e.message}")
        }
    }

    @ReactMethod
    fun isListening(promise: Promise) {
        promise.resolve(isListening)
    }

    private fun getErrorMessage(errorCode: Int): String {
        return when (errorCode) {
            SpeechRecognizer.ERROR_AUDIO -> "Audio recording error"
            SpeechRecognizer.ERROR_CLIENT -> "Client side error"
            SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Insufficient permissions"
            SpeechRecognizer.ERROR_NETWORK -> "Network error"
            SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Network timeout"
            SpeechRecognizer.ERROR_NO_MATCH -> "No speech match found"
            SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "Recognition service busy"
            SpeechRecognizer.ERROR_SERVER -> "Server error"
            SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "No speech input"
            else -> "Unknown error: $errorCode"
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Required for RN event emitter
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for RN event emitter
    }

    override fun invalidate() {
        super.invalidate()
        mainHandler.post {
            speechRecognizer?.destroy()
            speechRecognizer = null
        }
    }
}
