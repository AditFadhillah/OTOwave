package com.aditfadhillah.otowave

import android.net.Uri
import android.provider.DocumentsContract
import android.webkit.MimeTypeMap
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.IOException
import java.io.ByteArrayOutputStream
import java.security.MessageDigest
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean
import org.json.JSONObject

class AudioExportModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {
  private val exporting = AtomicBoolean(false)
  private val resolver = context.contentResolver

  override fun getName() = "AudioExport"

  @ReactMethod
  fun exportDuvet(treeUrl: String, sourceUrl: String, metadata: String, promise: Promise) {
    if (!exporting.compareAndSet(false, true)) {
      promise.reject("EXPORT_BUSY", "An export is already in progress.")
      return
    }

    Thread {
      try {
        promise.resolve(export(treeUrl, sourceUrl, metadata))
      } catch (error: Exception) {
        promise.reject("EXPORT_FAILED", error.message ?: "Could not export the audio file.", error)
      } finally {
        exporting.set(false)
      }
    }.start()
  }

  @ReactMethod
  fun readDuvetBackup(treeUrl: String, promise: Promise) {
    if (!exporting.compareAndSet(false, true)) {
      promise.reject("EXPORT_BUSY", "A backup operation is already in progress.")
      return
    }
    Thread {
      try {
        promise.resolve(readBackup(treeUrl))
      } catch (error: Exception) {
        promise.reject("IMPORT_FAILED", error.message ?: "Could not read the backup.", error)
      } finally {
        exporting.set(false)
      }
    }.start()
  }

  @ReactMethod
  fun verifyDuvetAudio(sourceUrl: String, expectedHash: String, promise: Promise) {
    Thread {
      try {
        val source = Uri.parse(sourceUrl)
        if (source.scheme != "file" || !expectedHash.matches(Regex("[a-f0-9]{64}")) ||
          checksum(source) != expectedHash) {
          throw IOException("The restored audio does not match the backup.")
        }
        promise.resolve(null)
      } catch (error: Exception) {
        promise.reject("IMPORT_FAILED", error.message ?: "Could not verify the restored audio.", error)
      }
    }.start()
  }

  private data class Child(val uri: Uri, val mimeType: String)

  private fun findChild(tree: Uri, parent: Uri, name: String): Child? {
    val children = DocumentsContract.buildChildDocumentsUriUsingTree(
      tree, DocumentsContract.getDocumentId(parent),
    )
    val projection = arrayOf(
      DocumentsContract.Document.COLUMN_DOCUMENT_ID,
      DocumentsContract.Document.COLUMN_DISPLAY_NAME,
      DocumentsContract.Document.COLUMN_MIME_TYPE,
    )
    val cursor = resolver.query(children, projection, null, null, null)
      ?: throw IOException("Could not read the selected folder.")
    var match: Child? = null
    cursor.use {
      while (it.moveToNext()) {
        if (it.getString(1) == name) {
          if (match != null) {
            throw IOException("Multiple items named $name exist in the selected folder.")
          }
          match = Child(
            DocumentsContract.buildDocumentUriUsingTree(tree, it.getString(0)),
            it.getString(2),
          )
        }
      }
    }
    return match
  }

  private fun directory(tree: Uri, parent: Uri, name: String): Uri {
    val existing = findChild(tree, parent, name)
    if (existing != null) {
      if (existing.mimeType != DocumentsContract.Document.MIME_TYPE_DIR) {
        throw IOException("$name already exists but is not a folder.")
      }
      return existing.uri
    }
    val created = DocumentsContract.createDocument(
      resolver, parent, DocumentsContract.Document.MIME_TYPE_DIR, name,
    ) ?: throw IOException("Could not create the $name folder.")
    try {
      if (findChild(tree, parent, name)?.uri != created) {
        throw IOException("The storage provider could not create the requested $name folder.")
      }
    } catch (error: Exception) {
      throw IOException("Could not verify the $name folder; a newly created folder may remain.", error)
    }
    return created
  }

  private fun removeIncomplete(uri: Uri, error: Exception) {
    try {
      if (!DocumentsContract.deleteDocument(resolver, uri)) {
        throw IOException("The incomplete export could not be removed.")
      }
    } catch (cleanupError: Exception) {
      throw IOException("Export failed and the incomplete item could not be removed: ${cleanupError.message}", error)
    }
  }

  private fun checksum(uri: Uri): String {
    val digest = MessageDigest.getInstance("SHA-256")
    val stream = resolver.openInputStream(uri) ?: throw IOException("Could not read the audio file.")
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

  private fun writeBackup(tree: Uri, appFolder: Uri, metadata: String, filename: String, hash: String) {
    val json = JSONObject(metadata)
    json.put("audioFile", filename)
    json.put("sha256", hash)
    val bytes = json.toString(2).toByteArray(Charsets.UTF_8)
    if (bytes.size > 1_000_000) throw IOException("The backup data is too large.")
    val backupName = "Duvet-backup-${System.currentTimeMillis()}-${UUID.randomUUID()}.json"
    val output = DocumentsContract.createDocument(resolver, appFolder, "application/json", backupName)
      ?: throw IOException("Could not create the backup JSON.")
    try {
      if (findChild(tree, appFolder, backupName)?.uri != output) {
        throw IOException("The storage provider could not create the backup filename.")
      }
      val stream = resolver.openOutputStream(output, "w")
        ?: throw IOException("Could not write the backup JSON.")
      stream.use { it.write(bytes) }
    } catch (error: Exception) {
      removeIncomplete(output, error)
      throw error
    }
  }

  private fun export(treeUrl: String, sourceUrl: String, metadata: String): String {
    val tree = Uri.parse(treeUrl)
    val source = Uri.parse(sourceUrl)
    if (source.scheme != "file" && source.scheme != "content") {
      throw IOException("The track is not a local audio file.")
    }
    val extension = source.lastPathSegment?.substringAfterLast('.', "")
      ?.lowercase()
      ?.takeIf { it.matches(Regex("[a-z0-9]{1,10}")) }
      ?: throw IOException("The audio file has no usable file extension.")
    val filename = "Duvet - Boa.$extension"
    val mimeType = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension)
      ?: "application/octet-stream"
    val root = DocumentsContract.buildDocumentUriUsingTree(
      tree, DocumentsContract.getTreeDocumentId(tree),
    )
    val appFolder = directory(tree, root, "OTOwave")
    val audioFolder = directory(tree, appFolder, "Audio")
    val existing = findChild(tree, audioFolder, filename)
    if (existing != null) {
      if (existing.mimeType == DocumentsContract.Document.MIME_TYPE_DIR) {
        throw IOException("$filename already exists but is a folder.")
      }
      val sourceHash = checksum(source)
      if (checksum(existing.uri) != sourceHash) {
        throw IOException("The existing export differs from the library track. It was not replaced.")
      }
      writeBackup(tree, appFolder, metadata, filename, sourceHash)
      return "exists"
    }

    val output = DocumentsContract.createDocument(resolver, audioFolder, mimeType, filename)
      ?: throw IOException("Could not create the export file.")
    try {
      val created = findChild(tree, audioFolder, filename)
      if (created?.uri != output) {
        throw IOException("The storage provider could not create the requested filename.")
      }
      val inputStream = resolver.openInputStream(source)
        ?: throw IOException("Could not open the original audio file.")
      inputStream.use { input ->
        val outputStream = resolver.openOutputStream(output, "w")
          ?: throw IOException("Could not open the export file.")
        outputStream.use { input.copyTo(it) }
      }
      val sourceHash = checksum(source)
      if (checksum(output) != sourceHash) {
        throw IOException("The exported audio did not match the library track.")
      }
      writeBackup(tree, appFolder, metadata, filename, sourceHash)
    } catch (error: Exception) {
      removeIncomplete(output, error)
      throw error
    }
    return "exported"
  }

  private fun readBackup(treeUrl: String): com.facebook.react.bridge.WritableMap {
    val tree = Uri.parse(treeUrl)
    val root = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
    val appFolder = findChild(tree, root, "OTOwave")
      ?: throw IOException("The selected folder does not contain an OTOwave backup.")
    if (appFolder.mimeType != DocumentsContract.Document.MIME_TYPE_DIR) {
      throw IOException("OTOwave is not a folder.")
    }
    val children = DocumentsContract.buildChildDocumentsUriUsingTree(
      tree, DocumentsContract.getDocumentId(appFolder.uri),
    )
    val projection = arrayOf(
      DocumentsContract.Document.COLUMN_DOCUMENT_ID,
      DocumentsContract.Document.COLUMN_DISPLAY_NAME,
      DocumentsContract.Document.COLUMN_MIME_TYPE,
    )
    val cursor = resolver.query(children, projection, null, null, null)
      ?: throw IOException("Could not read the OTOwave folder.")
    var latestName = ""
    var latest: Uri? = null
    cursor.use {
      while (it.moveToNext()) {
        val name = it.getString(1) ?: continue
        if (name.matches(Regex("Duvet-backup-[0-9]{13}-[0-9a-f-]{36}\\.json")) &&
          it.getString(2) != DocumentsContract.Document.MIME_TYPE_DIR && name > latestName) {
          latestName = name
          latest = DocumentsContract.buildDocumentUriUsingTree(tree, it.getString(0))
        }
      }
    }
    val backup = latest ?: throw IOException("No Duvet backup JSON was found in the OTOwave folder.")
    val bytes = ByteArrayOutputStream()
    val stream = resolver.openInputStream(backup) ?: throw IOException("Could not open the backup JSON.")
    stream.use { input ->
      val buffer = ByteArray(8192)
      while (true) {
        val count = input.read(buffer)
        if (count < 0) break
        if (bytes.size() + count > 1_000_000) throw IOException("The backup JSON is too large.")
        bytes.write(buffer, 0, count)
      }
    }
    val text = bytes.toString("UTF-8")
    val json = JSONObject(text)
    val filename = json.optString("audioFile")
    val expectedHash = json.optString("sha256")
    if (!filename.matches(Regex("Duvet - Boa\\.[a-z0-9]{1,10}")) ||
      !expectedHash.matches(Regex("[a-f0-9]{64}"))) {
      throw IOException("The backup has an invalid audio reference.")
    }
    val audioFolder = findChild(tree, appFolder.uri, "Audio")
      ?: throw IOException("The backup Audio folder is missing.")
    if (audioFolder.mimeType != DocumentsContract.Document.MIME_TYPE_DIR) {
      throw IOException("Audio is not a folder.")
    }
    val audio = findChild(tree, audioFolder.uri, filename)
      ?: throw IOException("The audio file referenced by the backup is missing.")
    if (audio.mimeType == DocumentsContract.Document.MIME_TYPE_DIR || checksum(audio.uri) != expectedHash) {
      throw IOException("The backup audio does not match the JSON. Nothing was imported.")
    }
    return Arguments.createMap().apply {
      putString("json", text)
      putString("audioUri", audio.uri.toString())
    }
  }
}
