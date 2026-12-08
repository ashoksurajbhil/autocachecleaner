package com.ashok.autocachecleaner

import android.Manifest
import android.app.AppOpsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.provider.Settings
import android.text.TextUtils
import android.view.Gravity
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Spinner
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var tvUsageStatus: TextView
    private lateinit var tvAccessStatus: TextView
    private lateinit var tvNotifStatus: TextView
    private lateinit var tvActiveApp: TextView
    private lateinit var tvLastRun: TextView
    private lateinit var switchMonitor: Switch
    private lateinit var tvLogs: TextView
    private lateinit var spinnerApps: Spinner

    private val logLines = mutableListOf<String>()
    private var installedPackages = listOf<Pair<String, String>>()
    private var suppressSwitchChange = false

    private val cycleReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val appPkg = intent?.getStringExtra("foreground_app") ?: "Unknown"
            val freedKb = intent?.getLongExtra("freed_kb", 0L) ?: 0L
            val timeStr = SimpleDateFormat("hh:mm:ss a", Locale.getDefault()).format(Date())
            tvActiveApp.text = "Active App: $appPkg"
            tvLastRun.text = "Last Check: $timeStr (Self Freed: $freedKb KB)"
            addLog("[$timeStr] Active: $appPkg | Self Cache Freed: $freedKb KB")
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setupUI()
        loadInstalledApps()
        refreshPermissionStatus()
    }

    override fun onResume() {
        super.onResume()
        refreshPermissionStatus()
        loadInstalledApps()
        setSwitchCheckedSafely(CacheMonitorService.isRunning)

        val filter = IntentFilter(CacheMonitorService.ACTION_CYCLE_UPDATE)
        ContextCompat.registerReceiver(
            this,
            cycleReceiver,
            filter,
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
    }

    override fun onPause() {
        super.onPause()
        try {
            unregisterReceiver(cycleReceiver)
        } catch (_: Exception) {
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 201) {
            refreshPermissionStatus()
            val granted = grantResults.isNotEmpty() &&
                grantResults[0] == PackageManager.PERMISSION_GRANTED
            addLog(
                if (granted) "Notification permission granted"
                else "Notification permission denied"
            )
        }
    }

    private fun setupUI() {
        val scroll = ScrollView(this).apply {
            setBackgroundColor(Color.parseColor("#F4F6FA"))
        }

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(40, 48, 40, 48)
        }

        val title = TextView(this).apply {
            text = getString(R.string.app_name)
            textSize = 24f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#1A237E"))
        }

        val subtitle = TextView(this).apply {
            text = "1-Minute Foreground App Monitor & Cache Assistant"
            textSize = 13f
            setTextColor(Color.parseColor("#546E7A"))
            setPadding(0, 4, 0, 28)
        }

        root.addView(title)
        root.addView(subtitle)

        // Step 1: Required Permissions
        val permCard = createCardLayout()
        permCard.addView(createSectionHeader("Step 1: Required Permissions"))

        tvUsageStatus = TextView(this).apply { setPadding(0, 12, 0, 6) }
        val btnUsage = createActionButton("Grant Usage Access") {
            startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
        }

        tvNotifStatus = TextView(this).apply { setPadding(0, 16, 0, 6) }
        val btnNotif = createActionButton("Grant Notification Permission") {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                    201
                )
            } else {
                Toast.makeText(
                    this,
                    "Notifications are enabled automatically on this Android version.",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }

        tvAccessStatus = TextView(this).apply { setPadding(0, 16, 0, 6) }
        val btnAccess = createActionButton("Enable Accessibility Auto-Click") {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        }

        permCard.addView(tvUsageStatus)
        permCard.addView(btnUsage)
        permCard.addView(tvNotifStatus)
        permCard.addView(btnNotif)
        permCard.addView(tvAccessStatus)
        permCard.addView(btnAccess)
        root.addView(permCard)

        // Step 2: 1-Minute Auto Monitor
        val monitorCard = createCardLayout()
        monitorCard.addView(createSectionHeader("Step 2: 1-Minute Auto Monitor"))

        switchMonitor = Switch(this).apply {
            text = "Run 1-Minute Monitor Service"
            textSize = 16f
            setPadding(0, 16, 0, 16)
            setOnCheckedChangeListener { _, isChecked ->
                if (suppressSwitchChange) return@setOnCheckedChangeListener
                val serviceIntent = Intent(this@MainActivity, CacheMonitorService::class.java)
                if (isChecked) {
                    if (!hasUsageStatsPermission()) {
                        setSwitchCheckedSafely(false)
                        Toast.makeText(
                            this@MainActivity,
                            "Please grant Usage Access first!",
                            Toast.LENGTH_SHORT
                        ).show()
                        return@setOnCheckedChangeListener
                    }
                    ContextCompat.startForegroundService(this@MainActivity, serviceIntent)
                    addLog("1-Minute Monitor Service Started")
                } else {
                    stopService(serviceIntent)
                    addLog("1-Minute Monitor Service Stopped")
                }
            }
        }

        tvActiveApp = TextView(this).apply {
            text = "Active App: Waiting for cycle..."
            textSize = 14f
            setTextColor(Color.parseColor("#263238"))
            setPadding(0, 6, 0, 6)
        }

        tvLastRun = TextView(this).apply {
            text = "Last Check: Not started"
            textSize = 13f
            setTextColor(Color.parseColor("#607D8B"))
            setPadding(0, 0, 0, 16)
        }

        val btnCleanOwnNow = createActionButton("Clean This App Cache Now") {
            val freed = clearOwnCacheNow()
            val freedKb = freed / 1024L
            val timeStr = SimpleDateFormat("hh:mm:ss a", Locale.getDefault()).format(Date())
            Toast.makeText(this, "Freed $freedKb KB", Toast.LENGTH_SHORT).show()
            addLog("[$timeStr] Manual Self-Clean: $freedKb KB freed")
        }

        monitorCard.addView(switchMonitor)
        monitorCard.addView(tvActiveApp)
        monitorCard.addView(tvLastRun)
        monitorCard.addView(btnCleanOwnNow)
        root.addView(monitorCard)

        // Step 3: Assisted App Cache Clear
        val assistCard = createCardLayout()
        assistCard.addView(createSectionHeader("Step 3: Assisted App Cache Clear"))

        spinnerApps = Spinner(this).apply {
            setPadding(0, 16, 0, 16)
        }

        val btnClearTarget = createActionButton("Clear Selected App Cache") {
            if (!isAccessibilityEnabled()) {
                Toast.makeText(
                    this,
                    "Please enable Accessibility Service first!",
                    Toast.LENGTH_SHORT
                ).show()
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                return@createActionButton
            }
            val pos = spinnerApps.selectedItemPosition
            if (pos in installedPackages.indices) {
                val (appName, pkgName) = installedPackages[pos]
                val timeStr = SimpleDateFormat("hh:mm:ss a", Locale.getDefault()).format(Date())
                addLog("[$timeStr] Triggered Assisted Clear for $appName ($pkgName)")
                triggerAppCacheScreen(this, pkgName)
            } else {
                Toast.makeText(this, "No launchable apps found.", Toast.LENGTH_SHORT).show()
            }
        }

        assistCard.addView(spinnerApps)
        assistCard.addView(btnClearTarget)
        root.addView(assistCard)

        // Recent Activity Logs
        val logCard = createCardLayout()
        logCard.addView(createSectionHeader("Recent Activity Logs"))
        tvLogs = TextView(this).apply {
            text = "No logs yet."
            textSize = 12f
            setTextColor(Color.parseColor("#37474F"))
            setPadding(0, 12, 0, 0)
        }
        logCard.addView(tvLogs)
        root.addView(logCard)

        scroll.addView(root)
        setContentView(scroll)
    }

    private fun setSwitchCheckedSafely(value: Boolean) {
        suppressSwitchChange = true
        switchMonitor.isChecked = value
        suppressSwitchChange = false
    }

    private fun createCardLayout(): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(36, 32, 36, 32)
            background = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = 28f
                setStroke(2, Color.parseColor("#E0E6F0"))
            }
            val params = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            params.setMargins(0, 0, 0, 28)
            layoutParams = params
        }
    }

    private fun createSectionHeader(label: String): TextView {
        return TextView(this).apply {
            text = label
            textSize = 16f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#1A237E"))
            setPadding(0, 0, 0, 8)
        }
    }

    private fun createActionButton(label: String, onClick: () -> Unit): Button {
        return Button(this).apply {
            text = label
            isAllCaps = false
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            textSize = 14f
            setTypeface(null, Typeface.BOLD)
            setPadding(32, 24, 32, 24)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#283593"))
                cornerRadius = 20f
            }
            val params = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            params.setMargins(0, 8, 0, 8)
            layoutParams = params
            setOnClickListener { onClick() }
        }
    }

    private fun loadInstalledApps() {
        val previousPkg = spinnerApps.selectedItemPosition
            .takeIf { it in installedPackages.indices }
            ?.let { installedPackages[it].second }

        val pm = packageManager
        val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }
        val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.queryIntentActivities(mainIntent, PackageManager.ResolveInfoFlags.of(0L))
        } else {
            @Suppress("DEPRECATION")
            pm.queryIntentActivities(mainIntent, 0)
        }

        installedPackages = resolved
            .mapNotNull { info ->
                val pkg = info.activityInfo?.packageName ?: return@mapNotNull null
                if (pkg == packageName) return@mapNotNull null
                val label = info.loadLabel(pm)?.toString() ?: pkg
                label to pkg
            }
            .distinctBy { it.second }
            .sortedBy { it.first.lowercase(Locale.getDefault()) }

        val displayNames = if (installedPackages.isEmpty()) {
            listOf("No launchable apps detected")
        } else {
            installedPackages.map { "${it.first} (${it.second})" }
        }

        val adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            displayNames
        )
        spinnerApps.adapter = adapter

        if (previousPkg != null) {
            val restoredIndex = installedPackages.indexOfFirst { it.second == previousPkg }
            if (restoredIndex >= 0) {
                spinnerApps.setSelection(restoredIndex)
            }
        }
    }

    private fun refreshPermissionStatus() {
        val usageOk = hasUsageStatsPermission()
        val notifOk = hasNotificationPermission()
        val accessOk = isAccessibilityEnabled()

        tvUsageStatus.text = if (usageOk) "Usage Access: Granted" else "Usage Access: Not Granted"
        tvUsageStatus.setTextColor(Color.parseColor(if (usageOk) "#2E7D32" else "#C62828"))

        tvNotifStatus.text = if (notifOk) "Notifications: Granted" else "Notifications: Not Granted"
        tvNotifStatus.setTextColor(Color.parseColor(if (notifOk) "#2E7D32" else "#C62828"))

        tvAccessStatus.text = if (accessOk) {
            "Accessibility Auto-Click: Enabled"
        } else {
            "Accessibility Auto-Click: Disabled"
        }
        tvAccessStatus.setTextColor(Color.parseColor(if (accessOk) "#2E7D32" else "#C62828"))
    }

    private fun hasUsageStatsPermission(): Boolean {
        val appOps = getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    private fun hasNotificationPermission(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    private fun isAccessibilityEnabled(): Boolean {
        val expectedService = "$packageName/${AutoCacheAccessibilityService::class.java.canonicalName}"
        val enabledServices = Settings.Secure.getString(
            contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ) ?: return false

        val splitter = TextUtils.SimpleStringSplitter(':')
        splitter.setString(enabledServices)
        while (splitter.hasNext()) {
            val component = splitter.next()
            if (component.equals(expectedService, ignoreCase = true) ||
                component.endsWith("/.AutoCacheAccessibilityService", ignoreCase = true)
            ) {
                return true
            }
        }
        return false
    }

    private fun clearOwnCacheNow(): Long {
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

    private fun triggerAppCacheScreen(context: Context, targetPackage: String) {
        AutoCacheAccessibilityService.armCleanup()
        val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
            data = Uri.fromParts("package", targetPackage, null)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }

    private fun addLog(entry: String) {
        logLines.add(0, entry)
        if (logLines.size > 30) {
            logLines.removeAt(logLines.lastIndex)
        }
        tvLogs.text = logLines.joinToString("\n")
    }
}
