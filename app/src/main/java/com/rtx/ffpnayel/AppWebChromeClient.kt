// app/src/main/java/com/rtx/ffpnayel/AppWebChromeClient.kt — progress, file chooser, web permissions
package com.rtx.ffpnayel

import android.content.Intent
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView

/**
 * WebChromeClient bridging the web app to native Android capabilities:
 * - loading progress (for the top progress bar)
 * - file chooser (image/video upload used by the Vision Lab)
 * - getUserMedia camera/microphone permission requests (runtime permissions)
 */
class AppWebChromeClient(
    private val onProgress: (Int) -> Unit,
    private val onShowFileChooser: (ValueCallback<Array<Uri>>, Intent) -> Unit,
    private val onPermissionRequest: (PermissionRequest) -> Unit,
) : WebChromeClient() {

    override fun onProgressChanged(view: WebView?, newProgress: Int) {
        onProgress(newProgress)
    }

    override fun onShowFileChooser(
        webView: WebView,
        filePathCallback: ValueCallback<Array<Uri>>,
        fileChooserParams: FileChooserParams,
    ): Boolean {
        onShowFileChooser(filePathCallback, fileChooserParams.createIntent())
        return true
    }

    override fun onPermissionRequest(request: PermissionRequest) {
        onPermissionRequest(request)
    }
}
