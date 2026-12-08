package com.ashok.autocachecleaner

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

class AutoCacheAccessibilityService : AccessibilityService() {

    companion object {
        private const val ARM_TIMEOUT_MS = 20_000L

        @Volatile
        var isCleanupArmed: Boolean = false

        @Volatile
        var armedAtMs: Long = 0L

        fun armCleanup() {
            armedAtMs = System.currentTimeMillis()
            isCleanupArmed = true
        }

        fun disarmCleanup() {
            isCleanupArmed = false
            armedAtMs = 0L
        }
    }

    private val clearCacheLabels = listOf(
        "Clear cache",
        "कैश साफ़ करें",
        "कैश मिटाएं"
    )

    private val storageLabels = listOf(
        "Storage & cache",
        "Storage",
        "स्टोरेज",
        "स्टोरेज और कैश"
    )

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (!isCleanupArmed) return

        if (armedAtMs > 0L && System.currentTimeMillis() - armedAtMs > ARM_TIMEOUT_MS) {
            disarmCleanup()
            return
        }

        val rootNode = rootInActiveWindow ?: return

        try {
            val clearCacheClicked = clickNodeByText(rootNode, clearCacheLabels)
            if (clearCacheClicked) {
                disarmCleanup()
                performGlobalAction(GLOBAL_ACTION_BACK)
                return
            }

            clickNodeByText(rootNode, storageLabels)
        } catch (_: Exception) {
            // Safely ignore transient window hierarchy errors from OEM Settings screens
        }
    }

    private fun clickNodeByText(root: AccessibilityNodeInfo, labels: List<String>): Boolean {
        for (label in labels) {
            val nodes = root.findAccessibilityNodeInfosByText(label) ?: continue
            for (node in nodes) {
                if (node == null) continue
                var clickableNode: AccessibilityNodeInfo? = node
                while (clickableNode != null && !clickableNode.isClickable) {
                    clickableNode = clickableNode.parent
                }
                if (clickableNode != null && clickableNode.isEnabled) {
                    val clicked = clickableNode.performAction(AccessibilityNodeInfo.ACTION_CLICK)
                    if (clicked) {
                        return true
                    }
                }
            }
        }
        return false
    }

    override fun onInterrupt() {
        disarmCleanup()
    }
}
