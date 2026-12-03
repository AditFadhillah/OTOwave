package com.aditfadhillah.otowave

import android.media.MediaMetadataRetriever
import android.net.Uri
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class AudioMetadataModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {
  override fun getName() = "AudioMetadata"

  @ReactMethod
  fun getDuration(url: String, promise: Promise) {
    val retriever = MediaMetadataRetriever()
    try {
      retriever.setDataSource(context, Uri.parse(url))
      val milliseconds = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
        ?.toLongOrNull()
      if (milliseconds == null || milliseconds <= 0) {
        promise.reject("DURATION_UNAVAILABLE", "The audio duration is unavailable.")
      } else {
        promise.resolve(milliseconds / 1000.0)
      }
    } catch (error: Exception) {
      promise.reject("DURATION_ERROR", "Could not read the audio duration.", error)
    } finally {
      retriever.release()
    }
  }
}
