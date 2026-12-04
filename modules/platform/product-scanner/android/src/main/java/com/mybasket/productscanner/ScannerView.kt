package com.mybasket.productscanner

import android.Manifest
import android.content.pm.PackageManager
import android.widget.FrameLayout
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import com.facebook.react.uimanager.ThemedReactContext
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * Camera preview that reports barcodes. The camera runs only while the view is attached to a window
 * and [isActive] is true, so leaving the screen releases it.
 *
 * Android equivalent of an AVCaptureVideoPreviewLayer plus an AVCaptureMetadataOutput on iOS, with
 * the difference that CameraX ties the camera to a lifecycle instead of a session you start and stop.
 */
internal class ScannerView(private val reactContext: ThemedReactContext) : FrameLayout(reactContext) {

    var onBarcodeScanned: ((ScannedBarcode) -> Unit)? = null
    var onError: ((code: String, message: String) -> Unit)? = null

    var isActive: Boolean = false
        set(value) {
            field = value
            refreshCamera()
        }

    private val previewView = PreviewView(reactContext)
    private val analysisExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private var analyzer: BarcodeAnalyzer? = null
    private var cameraProvider: ProcessCameraProvider? = null
    private var isCameraBound = false

    init {
        addView(previewView, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        refreshCamera()
    }

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        refreshCamera()
    }

    fun release() {
        unbindCamera()
        analysisExecutor.shutdown()
    }

    // React Native lays out its views itself and ignores requestLayout() from native children, so the
    // PreviewView would keep its first size. Measuring again on the next frame is the usual workaround.
    override fun requestLayout() {
        super.requestLayout()
        post(::measureAndLayoutChildren)
    }

    private fun measureAndLayoutChildren() {
        measure(
            MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
            MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY),
        )
        layout(left, top, right, bottom)
    }

    private fun refreshCamera() {
        if (isActive && isAttachedToWindow) bindCamera() else unbindCamera()
    }

    private fun bindCamera() {
        if (isCameraBound) return
        if (!hasCameraPermission()) {
            onError?.invoke(ERROR_PERMISSION_DENIED, "The camera permission has not been granted")
            return
        }
        val lifecycleOwner = reactContext.currentActivity as? LifecycleOwner
        if (lifecycleOwner == null) {
            onError?.invoke(ERROR_NO_ACTIVITY, "There is no activity to attach the camera to")
            return
        }
        isCameraBound = true
        val providerFuture = ProcessCameraProvider.getInstance(reactContext)
        providerFuture.addListener({
            // The view may have been deactivated while the provider was loading.
            if (!isCameraBound) return@addListener
            try {
                bindUseCases(providerFuture.get(), lifecycleOwner)
            } catch (error: Exception) {
                isCameraBound = false
                onError?.invoke(ERROR_CAMERA_FAILED, error.message ?: "The camera could not be started")
            }
        }, ContextCompat.getMainExecutor(reactContext))
    }

    private fun bindUseCases(provider: ProcessCameraProvider, lifecycleOwner: LifecycleOwner) {
        val preview = Preview.Builder().build().also { it.surfaceProvider = previewView.surfaceProvider }
        val barcodeAnalyzer = BarcodeAnalyzer(
            onBarcode = { barcode -> onBarcodeScanned?.invoke(barcode) },
            onFailure = { error ->
                onError?.invoke(ERROR_ANALYSIS_FAILED, error.message ?: "The frame could not be analyzed")
            },
        )
        val analysis = ImageAnalysis.Builder()
            // While ML Kit is busy, frames in between are dropped instead of queued.
            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
            .build()
            .also { it.setAnalyzer(analysisExecutor, barcodeAnalyzer) }

        provider.unbindAll()
        provider.bindToLifecycle(lifecycleOwner, CameraSelector.DEFAULT_BACK_CAMERA, preview, analysis)
        cameraProvider = provider
        analyzer = barcodeAnalyzer
    }

    private fun unbindCamera() {
        isCameraBound = false
        cameraProvider?.unbindAll()
        cameraProvider = null
        analyzer?.close()
        analyzer = null
    }

    private fun hasCameraPermission() =
        ContextCompat.checkSelfPermission(reactContext, Manifest.permission.CAMERA) ==
            PackageManager.PERMISSION_GRANTED

    private companion object {
        const val ERROR_PERMISSION_DENIED = "permission-denied"
        const val ERROR_NO_ACTIVITY = "no-activity"
        const val ERROR_CAMERA_FAILED = "camera-failed"
        const val ERROR_ANALYSIS_FAILED = "analysis-failed"
    }
}
