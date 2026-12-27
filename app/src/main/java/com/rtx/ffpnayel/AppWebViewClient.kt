// app/src/main/java/com/rtx/ffpnayel/AppWebViewClient.kt — navigation, external links, error handling
package com.rtx.ffpnayel

import android.content.Intent
import android.net.Uri
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient

/**
 * WebViewClient for the bundled RTX FF PNAYEL web app.
 * - Local assets (file:///android_asset/) load inside the WebView.
 * - External http(s)/mailto/tel/intent links open in the system browser/app.
 * - Main-frame errors while offline are reported through [onMainFrameError].
 */
class AppWebViewClient(
    private val onMainFrameError: () -> Unit,
) : WebViewClient() {

    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val url = request.url
        return when (url.scheme?.lowercase()) {
            "file" -> {
                // only bundled assets are allowed internally
                !url.toString().startsWith("file:///android_asset/")
            }
            "http", "https" -> {
                openExternally(view, url)
                true
            }
            "mailto", "tel", "sms", "intent" -> {
                openExternally(view, url)
                true
            }
            else -> true // block javascript:, data:, etc. from navigating
        }
    }

    private fun openExternally(view: WebView, url: Uri) {
        try {
            val intent = Intent(Intent.ACTION_VIEW, url).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            view.context.startActivity(intent)
        } catch (_: Exception) {
            // no handler installed — stay in the app
        }
    }

    override fun onReceivedError(
        view: WebView,
        request: WebResourceRequest,
        error: WebResourceError,
    ) {
        if (request.isForMainFrame) onMainFrameError()
    }

    @Suppress("DEPRECATION")
    override fun onReceivedError(
        view: WebView,
        errorCode: Int,
        description: String,
        failingUrl: String,
    ) {
        if (failingUrl.startsWith("file:///android_asset/")) onMainFrameError()
    }
}
