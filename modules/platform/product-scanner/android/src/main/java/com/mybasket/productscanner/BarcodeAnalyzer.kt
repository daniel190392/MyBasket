package com.mybasket.productscanner

import android.os.SystemClock
import androidx.annotation.OptIn
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import com.google.mlkit.vision.barcode.BarcodeScanner
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage

internal data class ScannedBarcode(val value: String, val format: String)

/**
 * Reads product barcodes from camera frames with ML Kit.
 *
 * Only the formats printed on retail products are enabled: fewer formats means faster analysis and
 * fewer false positives. A camera keeps seeing the same code frame after frame, so a repeat of the
 * last value inside [REPEAT_WINDOW_MS] is dropped before reaching JS.
 */
internal class BarcodeAnalyzer(
    private val onBarcode: (ScannedBarcode) -> Unit,
    private val onFailure: (Exception) -> Unit,
) : ImageAnalysis.Analyzer {

    private val scanner: BarcodeScanner = BarcodeScanning.getClient(
        BarcodeScannerOptions.Builder()
            .setBarcodeFormats(
                Barcode.FORMAT_EAN_13,
                Barcode.FORMAT_EAN_8,
                Barcode.FORMAT_UPC_A,
                Barcode.FORMAT_UPC_E,
            )
            .build()
    )

    private var lastValue: String? = null
    private var lastEmittedAtMillis = 0L

    @OptIn(ExperimentalGetImage::class)
    override fun analyze(imageProxy: ImageProxy) {
        val mediaImage = imageProxy.image
        if (mediaImage == null) {
            imageProxy.close()
            return
        }
        val image = InputImage.fromMediaImage(mediaImage, imageProxy.imageInfo.rotationDegrees)
        scanner.process(image)
            .addOnSuccessListener { barcodes -> barcodes.firstNotNullOfOrNull(::toScanned)?.let(::emit) }
            .addOnFailureListener(onFailure)
            // The frame must be closed only when ML Kit is done with it: CameraX hands over the next
            // one after that, which is what keeps the analysis from falling behind the camera.
            .addOnCompleteListener { imageProxy.close() }
    }

    fun close() = scanner.close()

    private fun toScanned(barcode: Barcode): ScannedBarcode? {
        val value = barcode.rawValue ?: return null
        return ScannedBarcode(value, formatName(barcode.format))
    }

    private fun emit(barcode: ScannedBarcode) {
        val now = SystemClock.elapsedRealtime()
        val isRepeat = barcode.value == lastValue && now - lastEmittedAtMillis < REPEAT_WINDOW_MS
        if (isRepeat) return
        lastValue = barcode.value
        lastEmittedAtMillis = now
        onBarcode(barcode)
    }

    private fun formatName(format: Int): String = when (format) {
        Barcode.FORMAT_EAN_13 -> "EAN_13"
        Barcode.FORMAT_EAN_8 -> "EAN_8"
        Barcode.FORMAT_UPC_A -> "UPC_A"
        Barcode.FORMAT_UPC_E -> "UPC_E"
        else -> "UNKNOWN"
    }

    private companion object {
        const val REPEAT_WINDOW_MS = 2_000L
    }
}
