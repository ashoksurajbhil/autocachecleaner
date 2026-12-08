package com.ashok.autocachecleaner

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import java.io.File

class CacheMonitorService : Service() {

    companion object {
        const val ACTION_CYCLE_UPDATE = "com.ashok.autocachecleaner.CYCLE_UPDATE"
        private const val NOTIFICATION_ID = 101
        private const val CHANNEL_ID = "cache_monitor_channel"

        @Volatile
        var isRunning: Boolean = false
    }

    private val handler = Handler(Looper.getMainLooper())
    private val intervalMs = 60_000L

    private val cycleRunnable = object : Runnable {
        override fun run() {
            runOneMinuteCycle()
            handler.postDelayed(this, intervalMs)
        }
    }

    override fun onCreate() {
        super.onCreate()
        isRunning = true
        createNotificationChannel()
        val fgsType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
        } else {
            0
        }
        ServiceCompat.startForeground(
            this,
            NOTIFICATION_ID,
            buildNotification("Monitoring every 1 minute..."),
            fgsType
        )
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        isRunning = true
        handler.removeCallbacks(cycleRunnable)
        handler.post(cycleRunnable)
        return START_STICKY
    }

    private fun runOneMinuteCycle() {
        val currentApp = getForegroundPackageName() ?: "Unknown"
        val freedBytes = clearOwnCache()
        val freedKb = freedBytes / 1024L

        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(
            NOTIFICATION_ID,
            buildNotification("Active: $currentApp | Freed: $freedKb KB")
        )

        val updateIntent = Intent(ACTION_CYCLE_UPDATE).apply {
            setPackage(packageName)
            putExtra("foreground_app", currentApp)
            putExtra("freed_kb", freedKb)
            putExtra("timestamp", System.currentTimeMillis())
        }
        sendBroadcast(updateIntent)
    }

    private fun getForegroundPackageName(): String? {
        return try {
            val usm = getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
            val endTime = System.currentTimeMillis()
            val beginTime = endTime - 15_000L
            val usageEvents = usm.queryEvents(beginTime, endTime)
            val event = UsageEvents.Event()
            var lastApp: String? = null
            while (usageEvents.hasNextEvent()) {
                usageEvents.getNextEvent(event)
                if (event.eventType == UsageEvents.Event.ACTIVITY_RESUMED) {
                    lastApp = event.packageName
                }
            }
            lastApp
        } catch (_: SecurityException) {
            null
        } catch (_: Exception) {
            null
        }
    }

    private fun clearOwnCache(): Long {
        var deletedBytes = 0L
        deletedBytes += deleteDirContents(cacheDir)
        externalCacheDir?.let { deletedBytes += deleteDirContents(it) }
        return deletedBytes
    }

    private fun deleteDirContents(dir: File?): Long {
        if (dir == null || !dir.isDirectory) return 0L
        var bytes = 0L
        dir.listFiles()?.forEach { file ->
            bytes += if (file.isDirectory) {
                val sub = deleteDirContents(file)
                file.delete()
                sub
            } else {
                val len = file.length()
                if (file.delete()) len else 0L
            }
        }
        return bytes
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "1-Minute Cache Monitor",
                NotificationManager.IMPORTANCE_LOW
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(text: String): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(getString(R.string.app_name))
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_menu_delete)
            .setOngoing(true)
            .build()
    }

    override fun onDestroy() {
        isRunning = false
        handler.removeCallbacks(cycleRunnable)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
