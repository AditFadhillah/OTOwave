package com.aditfadhillah.otowave

import android.content.ContentUris
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicBoolean

class MediaLibraryModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {
  private val scanning = AtomicBoolean(false)
  override fun getName() = "MediaLibrary"

  private fun sha256(uri: Uri): String {
    val digest = MessageDigest.getInstance("SHA-256")
    val stream = context.contentResolver.openInputStream(uri)
      ?: throw IOException("Could not open an audio file.")
    stream.use { input ->
      val buffer = ByteArray(64 * 1024)
      while (true) {
        val count = input.read(buffer)
        if (count < 0) break
        digest.update(buffer, 0, count)
      }
    }
    return digest.digest().joinToString("") { "%02x".format(it.toInt() and 0xff) }
  }

  @ReactMethod
  fun scan(privateFiles: ReadableArray, promise: Promise) {
    if (!scanning.compareAndSet(false, true)) {
      promise.reject("SCAN_BUSY", "A library scan is already running.")
      return
    }
    val files = (0 until privateFiles.size()).mapNotNull { privateFiles.getString(it) }
    Thread {
      try {
        val resolver = context.contentResolver
        val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
        } else {
          MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        }
        val columns = mutableListOf(
          MediaStore.Audio.Media._ID,
          MediaStore.Audio.Media.TITLE,
          MediaStore.Audio.Media.ARTIST,
          MediaStore.Audio.Media.ALBUM,
          MediaStore.Audio.Media.DURATION,
          MediaStore.Audio.Media.SIZE,
          MediaStore.Audio.Media.DATE_MODIFIED,
          MediaStore.Audio.Media.IS_MUSIC,
          MediaStore.Audio.Media.IS_PODCAST,
          MediaStore.Audio.Media.IS_RINGTONE,
          MediaStore.Audio.Media.IS_ALARM,
          MediaStore.Audio.Media.IS_NOTIFICATION,
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          columns.add(MediaStore.Audio.Media.VOLUME_NAME)
          columns.add(MediaStore.Audio.Media.RELATIVE_PATH)
        }
        val tracks = Arguments.createArray()
        val failed = Arguments.createArray()
        val cursor = resolver.query(collection, columns.toTypedArray(), null, null, null)
          ?: throw IOException("Android could not read the audio library.")
        cursor.use {
          while (it.moveToNext()) {
            val volume = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) it.getString(12) else "external"
            val base = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && volume != null) {
              MediaStore.Audio.Media.getContentUri(volume)
            } else collection
            val uri = ContentUris.withAppendedId(base, it.getLong(0))
            val path = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) it.getString(13) ?: "" else ""
            val label = when {
              it.getInt(9) != 0 -> "ringtone"
              it.getInt(10) != 0 -> "alarm"
              it.getInt(11) != 0 -> "notification"
              it.getInt(8) != 0 || path.contains("podcast", ignoreCase = true) -> "podcast"
              path.contains("audiobook", ignoreCase = true) -> "audiobook"
              path.contains("record", ignoreCase = true) -> "recording"
              it.getInt(7) != 0 -> "music"
              else -> "other"
            }
            try {
              val hash = sha256(uri)
              tracks.pushMap(Arguments.createMap().apply {
                putString("uri", uri.toString())
                putString("fingerprint", hash)
                putString("title", it.getString(1) ?: "")
                putString("artist", it.getString(2)?.takeUnless { value -> value == "<unknown>" } ?: "")
                putString("album", it.getString(3)?.takeUnless { value -> value == "<unknown>" } ?: "")
                putDouble("duration", it.getLong(4) / 1000.0)
                putDouble("size", it.getLong(5).toDouble())
                putDouble("modified", it.getLong(6).toDouble())
                putString("volume", volume ?: "")
                putString("label", label)
              })
            } catch (error: SecurityException) {
              throw error
            } catch (error: IOException) {
              failed.pushString(uri.toString())
            }
          }
        }
        val privateHashes = Arguments.createMap()
        files.forEach { url ->
          try {
            val uri = Uri.parse(url)
            if (uri.scheme == "file") privateHashes.putString(url, sha256(uri))
          } catch (error: IOException) {
            failed.pushString(url)
          } catch (error: SecurityException) {
            failed.pushString(url)
          }
        }
        val volumes = Arguments.createArray()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          MediaStore.getExternalVolumeNames(context).forEach { volumes.pushString(it) }
        } else {
          volumes.pushString("external")
        }
        promise.resolve(Arguments.createMap().apply {
          putArray("tracks", tracks)
          putMap("privateHashes", privateHashes)
          putArray("failed", failed)
          putArray("volumes", volumes)
        })
      } catch (error: Exception) {
        promise.reject("SCAN_FAILED", error.message ?: "Could not scan the audio library.", error)
      } finally {
        scanning.set(false)
      }
    }.start()
  }

  @ReactMethod
  fun artwork(url: String, modified: Double, promise: Promise) {
    Thread {
      val retriever = MediaMetadataRetriever()
      try {
        val digest = MessageDigest.getInstance("SHA-256")
          .digest("$url:$modified".toByteArray(Charsets.UTF_8))
          .joinToString("") { "%02x".format(it.toInt() and 0xff) }
        val file = File(context.cacheDir, "artwork-$digest")
        if (!file.exists()) {
          retriever.setDataSource(context, Uri.parse(url))
          val picture = retriever.embeddedPicture
          if (picture == null) {
            promise.resolve(null)
            return@Thread
          }
          file.writeBytes(picture)
        }
        promise.resolve(Uri.fromFile(file).toString())
      } catch (error: Exception) {
        promise.reject("ARTWORK_FAILED", error.message ?: "Could not read embedded artwork.", error)
      } finally {
        retriever.release()
      }
    }.start()
  }
}
