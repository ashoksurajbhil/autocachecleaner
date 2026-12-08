import { AndroidProjectConfig, EngineeringFix, ProjectFile, SimulatedApp } from '../types/project';

export const DEFAULT_PROJECT_CONFIG: AndroidProjectConfig = {
  appName: 'Auto Cache Cleaner',
  applicationId: 'com.ashok.autocachecleaner',
  rootProjectName: 'AutoCacheCleaner',
  minSdk: 26,
  targetSdk: 35,
  compileSdk: 35,
  versionCode: 1,
  versionName: '1.0',
  intervalSeconds: 60,
  clearCacheLabels: ['Clear cache', 'कैश साफ़ करें', 'कैश मिटाएं'],
  storageLabels: ['Storage & cache', 'Storage', 'स्टोरेज', 'स्टोरेज और कैश'],
  targetSettingsPackages: [
    'com.android.settings',
    'com.miui.securitycenter',
    'com.coloros.safecenter',
    'com.samsung.android.lool',
  ],
  includeQueriesManifestFix: true,
  includeGithubActionsWorkflow: true,
};

export const INITIAL_SIMULATED_APPS: SimulatedApp[] = [
  { name: 'YouTube', packageName: 'com.google.android.youtube', category: 'Video', cacheKb: 248320, appSizeMb: 184, userDataMb: 42 },
  { name: 'Chrome', packageName: 'com.android.chrome', category: 'Browser', cacheKb: 312640, appSizeMb: 210, userDataMb: 96 },
  { name: 'Instagram', packageName: 'com.instagram.android', category: 'Social', cacheKb: 189440, appSizeMb: 142, userDataMb: 68 },
  { name: 'WhatsApp', packageName: 'com.whatsapp', category: 'Messaging', cacheKb: 94208, appSizeMb: 128, userDataMb: 340 },
  { name: 'Spotify', packageName: 'com.spotify.music', category: 'Audio', cacheKb: 412160, appSizeMb: 98, userDataMb: 180 },
  { name: 'Google Maps', packageName: 'com.google.android.apps.maps', category: 'Navigation', cacheKb: 156672, appSizeMb: 175, userDataMb: 54 },
  { name: 'Telegram', packageName: 'org.telegram.messenger', category: 'Messaging', cacheKb: 274944, appSizeMb: 86, userDataMb: 215 },
];

export const ENGINEERING_FIXES: EngineeringFix[] = [
  {
    id: 'fix-main-activity',
    file: 'app/src/main/java/.../MainActivity.kt',
    title: 'Completed MainActivity.kt with safe Switch guard & ContextCompat receiver',
    detail:
      'Implemented createCardLayout(), createSectionHeader(), createActionButton(), loadInstalledApps(), refreshPermissionStatus(), hasUsageStatsPermission(), hasNotificationPermission(), isAccessibilityEnabled(), clearOwnCacheNow(), deleteDirContents(), triggerAppCacheScreen(), addLog(), and ContextCompat.registerReceiver() for API 26–35.',
    severity: 'Critical',
  },
  {
    id: 'fix-fgs-special-use',
    file: 'app/src/main/java/.../CacheMonitorService.kt',
    title: 'Added Android 14/15 FOREGROUND_SERVICE_TYPE_SPECIAL_USE',
    detail:
      'Uses ServiceCompat.startForeground() with ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE on Android 14+ (API 34–35) and catches SecurityException if Usage Access is revoked at runtime.',
    severity: 'Compatibility',
  },
  {
    id: 'fix-queries-manifest',
    file: 'app/src/main/AndroidManifest.xml',
    title: 'Added Android 11+ <queries> launcher visibility',
    detail:
      'Declares ACTION_MAIN + CATEGORY_LAUNCHER inside <queries> so PackageManager.queryIntentActivities() lists installed user apps on Android 11–15 (targetSdk 35).',
    severity: 'Compatibility',
  },
  {
    id: 'fix-signed-release',
    file: 'app/build.gradle.kts',
    title: 'Configured Signed Release buildTypes & Gradle 8.7 properties',
    detail:
      'Added signingConfigs.create("release") with V1+V2 signing, environment variable overrides, safe keystore existence check, and gradle.properties with android.useAndroidX=true and android.nonTransitiveRClass=true.',
    severity: 'Build',
  },
  {
    id: 'fix-github-actions',
    file: '.github/workflows/build_apk.yml',
    title: 'Added Signed Release APK GitHub Actions workflow',
    detail:
      'Automatically generates a PKCS12 release keystore (or decodes your GitHub secret), runs gradle assembleRelease with JDK 17 + Gradle 8.7, verifies the signature with apksigner, and uploads app-release.apk.',
    severity: 'Build',
  },
];

function escapeKotlinString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function packageToPath(applicationId: string): string {
  return applicationId.replace(/\./g, '/');
}

export function generateAndroidProjectFiles(config: AndroidProjectConfig): ProjectFile[] {
  const pkgPath = packageToPath(config.applicationId);
  const intervalMs = Math.max(5, config.intervalSeconds) * 1000;
  const intervalLabel =
    config.intervalSeconds === 60
      ? '1-Minute'
      : config.intervalSeconds % 60 === 0
        ? `${config.intervalSeconds / 60}-Minute`
        : `${config.intervalSeconds}-Second`;

  const clearLabelsKotlin = config.clearCacheLabels
    .map((l) => `        "${escapeKotlinString(l)}"`)
    .join(',\n');
  const storageLabelsKotlin = config.storageLabels
    .map((l) => `        "${escapeKotlinString(l)}"`)
    .join(',\n');
  const settingsPackagesAttr = config.targetSettingsPackages.join(',');

  const settingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "${escapeKotlinString(config.rootProjectName)}"
include(":app")
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`;

  const gradleProperties = `# Project-wide Gradle settings for ${config.appName}
org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
`;

  const appBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${escapeKotlinString(config.applicationId)}"
    compileSdk = ${config.compileSdk}

    defaultConfig {
        applicationId = "${escapeKotlinString(config.applicationId)}"
        minSdk = ${config.minSdk}
        targetSdk = ${config.targetSdk}
        versionCode = ${config.versionCode}
        versionName = "${escapeKotlinString(config.versionName)}"
    }

    val releaseKeystorePath = System.getenv("RELEASE_STORE_FILE") ?: "app/release-keystore.jks"
    val releaseKeystoreFile = rootProject.file(releaseKeystorePath)

    signingConfigs {
        create("release") {
            storeFile = releaseKeystoreFile
            storePassword = System.getenv("RELEASE_STORE_PASSWORD") ?: "AutoCacheRelease2026!"
            keyAlias = System.getenv("RELEASE_KEY_ALIAS") ?: "autocache_release"
            keyPassword = System.getenv("RELEASE_KEY_PASSWORD") ?: "AutoCacheRelease2026!"
            enableV1Signing = true
            enableV2Signing = true
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            isShrinkResources = false
            if (releaseKeystoreFile.exists()) {
                signingConfig = signingConfigs.getByName("release")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
}
`;

  const proguardRules = `-keep class ${config.applicationId}.** { *; }
-dontwarn ${config.applicationId}.**
`;

  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXml(config.appName)}</string>
    <string name="accessibility_service_description">Assists with tapping Storage &amp; cache and Clear cache in Android Settings when explicitly triggered by the user.</string>
</resources>
`;

  const themesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.AutoCacheCleaner" parent="Theme.Material3.DayNight.NoActionBar" />
</resources>
`;

  const accessibilityConfigXml = `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagReportViewIds|flagRetrieveInteractiveWindows"
    android:canRetrieveWindowContent="true"
    android:description="@string/accessibility_service_description"
    android:notificationTimeout="150"
    android:packageNames="${escapeXml(settingsPackagesAttr)}" />
`;

  const queriesBlock = config.includeQueriesManifestFix
    ? `
    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
    </queries>
`
    : '';

  const androidManifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <uses-permission
        android:name="android.permission.PACKAGE_USAGE_STATS"
        tools:ignore="ProtectedPermissions" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
${queriesBlock}
    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.AutoCacheCleaner">

        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".CacheMonitorService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Periodic foreground app monitor and self-cache maintenance" />
        </service>

        <service
            android:name=".AutoCacheAccessibilityService"
            android:exported="false"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/accessibility_service_config" />
        </service>
    </application>
</manifest>
`;

  const accessibilityServiceKt = `package ${config.applicationId}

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
${clearLabelsKotlin}
    )

    private val storageLabels = listOf(
${storageLabelsKotlin}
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
`;

  const cacheMonitorServiceKt = `package ${config.applicationId}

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
        const val ACTION_CYCLE_UPDATE = "${config.applicationId}.CYCLE_UPDATE"
        private const val NOTIFICATION_ID = 101
        private const val CHANNEL_ID = "cache_monitor_channel"

        @Volatile
        var isRunning: Boolean = false
    }

    private val handler = Handler(Looper.getMainLooper())
    private val intervalMs = ${intervalMs}L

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
            buildNotification("Monitoring every ${config.intervalSeconds === 60 ? '1 minute' : `${config.intervalSeconds} seconds`}..."),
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
                "${escapeKotlinString(intervalLabel)} Cache Monitor",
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
`;

  const mainActivityKt = `package ${config.applicationId}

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
            text = "${escapeKotlinString(intervalLabel)} Foreground App Monitor & Cache Assistant"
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

        // Step 2: Foreground Monitor
        val monitorCard = createCardLayout()
        monitorCard.addView(createSectionHeader("Step 2: ${escapeKotlinString(intervalLabel)} Auto Monitor"))

        switchMonitor = Switch(this).apply {
            text = "Run ${escapeKotlinString(intervalLabel)} Monitor Service"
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
                    addLog("${escapeKotlinString(intervalLabel)} Monitor Service Started")
                } else {
                    stopService(serviceIntent)
                    addLog("${escapeKotlinString(intervalLabel)} Monitor Service Stopped")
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
            installedPackages.map { "\${it.first} (\${it.second})" }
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
        val expectedService = "\$packageName/\${AutoCacheAccessibilityService::class.java.canonicalName}"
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
        tvLogs.text = logLines.joinToString("\\n")
    }
}
`;

  const githubWorkflowYml = `name: Build Signed Release Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-release:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Setup Gradle 8.7
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Prepare Release Keystore
        env:
          KEYSTORE_BASE64: \${{ secrets.RELEASE_KEYSTORE_BASE64 }}
          STORE_PASS: \${{ secrets.RELEASE_STORE_PASSWORD }}
          KEY_ALIAS_SECRET: \${{ secrets.RELEASE_KEY_ALIAS }}
          KEY_PASS: \${{ secrets.RELEASE_KEY_PASSWORD }}
        run: |
          STORE_FILE="app/release-keystore.jks"
          RESOLVED_STORE_PASS="\${STORE_PASS:-AutoCacheRelease2026!}"
          RESOLVED_KEY_ALIAS="\${KEY_ALIAS_SECRET:-autocache_release}"
          RESOLVED_KEY_PASS="\${KEY_PASS:-AutoCacheRelease2026!}"

          if [ -n "$KEYSTORE_BASE64" ]; then
            echo "$KEYSTORE_BASE64" | base64 --decode > "$STORE_FILE"
            echo "Decoded release keystore from repository secret."
          else
            rm -f "$STORE_FILE"
            keytool -genkeypair -v \\
              -storetype PKCS12 \\
              -keystore "$STORE_FILE" \\
              -alias "$RESOLVED_KEY_ALIAS" \\
              -keyalg RSA \\
              -keysize 2048 \\
              -validity 10000 \\
              -storepass "$RESOLVED_STORE_PASS" \\
              -keypass "$RESOLVED_KEY_PASS" \\
              -dname "CN=${escapeKotlinString(config.rootProjectName)}, OU=Mobile, O=Ashok, L=India, ST=IN, C=IN"
            echo "Generated fresh PKCS12 release keystore at $STORE_FILE."
          fi

          echo "RELEASE_STORE_FILE=$STORE_FILE" >> "$GITHUB_ENV"
          echo "RELEASE_STORE_PASSWORD=$RESOLVED_STORE_PASS" >> "$GITHUB_ENV"
          echo "RELEASE_KEY_ALIAS=$RESOLVED_KEY_ALIAS" >> "$GITHUB_ENV"
          echo "RELEASE_KEY_PASSWORD=$RESOLVED_KEY_PASS" >> "$GITHUB_ENV"

      - name: Build Signed Release APK
        run: gradle assembleRelease --stacktrace

      - name: Verify Signed Release APK
        run: |
          APK_PATH="app/build/outputs/apk/release/app-release.apk"
          if [ ! -f "$APK_PATH" ]; then
            echo "Expected signed APK not found at $APK_PATH"
            ls -la app/build/outputs/apk/release/ || true
            exit 1
          fi
          APKSIGNER=$(find "$ANDROID_HOME/build-tools" -name apksigner | sort -V | tail -n 1)
          if [ -n "$APKSIGNER" ]; then
            "$APKSIGNER" verify --verbose "$APK_PATH"
          fi
          ls -lh "$APK_PATH"

      - name: Upload Signed Release APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${config.rootProjectName}-signed-release-apk
          path: app/build/outputs/apk/release/app-release.apk
          if-no-files-found: error
`;

  const readmeMd = `# ${config.appName}

Signed Release Android Kotlin project targeting SDK ${config.targetSdk} (minSdk ${config.minSdk}, Gradle 8.7, AGP 8.5.2, JDK 17).

## Project Files

- \`app/src/main/java/${pkgPath}/MainActivity.kt\` — Permissions dashboard, monitor service toggle, installed app selector, and activity log viewer.
- \`app/src/main/java/${pkgPath}/CacheMonitorService.kt\` — Foreground \`specialUse\` service polling active foreground apps every ${config.intervalSeconds} seconds and clearing self cache.
- \`app/src/main/java/${pkgPath}/AutoCacheAccessibilityService.kt\` — User-armed Accessibility service matching English & Hindi Storage and Clear cache buttons safely.
- \`.github/workflows/build_apk.yml\` — GitHub Actions pipeline that creates/loads a release keystore, builds \`app-release.apk\` via \`gradle assembleRelease\`, verifies the APK signature, and uploads the signed artifact.

## Building a Signed Release APK

### Option 1: GitHub Actions (Automatic Signed Release APK)
1. Push this project to a GitHub repository.
2. Open the **Actions** tab and run **Build Signed Release Android APK**.
3. Download \`${config.rootProjectName}-signed-release-apk\` (\`app-release.apk\`) from the completed run.

### Option 2: Local Signed Release Build
\`\`\`bash
keytool -genkeypair -v -storetype PKCS12 -keystore app/release-keystore.jks \\
  -alias autocache_release -keyalg RSA -keysize 2048 -validity 10000 \\
  -storepass AutoCacheRelease2026! -keypass AutoCacheRelease2026! \\
  -dname "CN=${config.rootProjectName}, OU=Mobile, O=Ashok, L=India, ST=IN, C=IN"

gradle assembleRelease --stacktrace
\`\`\`
Signed APK output: \`app/build/outputs/apk/release/app-release.apk\`.
`;

  const files: ProjectFile[] = [
    {
      path: `app/src/main/java/${pkgPath}/MainActivity.kt`,
      name: 'MainActivity.kt',
      language: 'kotlin',
      category: 'kotlin',
      description: 'Main Activity UI, permission checks, monitor switch, app picker, and logs.',
      statusNote: 'Complete',
      content: mainActivityKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/CacheMonitorService.kt`,
      name: 'CacheMonitorService.kt',
      language: 'kotlin',
      category: 'kotlin',
      description: 'Foreground specialUse service (API 34/35 safe) monitoring active apps and clearing self cache.',
      statusNote: 'Complete',
      content: cacheMonitorServiceKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/AutoCacheAccessibilityService.kt`,
      name: 'AutoCacheAccessibilityService.kt',
      language: 'kotlin',
      category: 'kotlin',
      description: 'Accessibility auto-click assistant supporting English and Hindi Settings labels with timeout safety.',
      statusNote: 'Complete',
      content: accessibilityServiceKt,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      name: 'AndroidManifest.xml',
      language: 'xml',
      category: 'resources',
      description: 'Permissions, Android 11+ <queries> visibility, Activity, Foreground Service, and Accessibility Service declarations.',
      statusNote: config.includeQueriesManifestFix ? 'Includes <queries>' : undefined,
      content: androidManifestXml,
    },
    {
      path: 'app/src/main/res/xml/accessibility_service_config.xml',
      name: 'accessibility_service_config.xml',
      language: 'xml',
      category: 'resources',
      description: 'Scoped AccessibilityService configuration targeting Settings & OEM security packages.',
      content: accessibilityConfigXml,
    },
    {
      path: 'app/src/main/res/values/strings.xml',
      name: 'strings.xml',
      language: 'xml',
      category: 'resources',
      description: 'App display name and Accessibility Service description string resources.',
      content: stringsXml,
    },
    {
      path: 'app/src/main/res/values/themes.xml',
      name: 'themes.xml',
      language: 'xml',
      category: 'resources',
      description: 'Material 3 DayNight NoActionBar theme declaration.',
      content: themesXml,
    },
    {
      path: 'settings.gradle.kts',
      name: 'settings.gradle.kts',
      language: 'gradle',
      category: 'gradle',
      description: 'Gradle repository management and root project module declaration.',
      content: settingsGradle,
    },
    {
      path: 'build.gradle.kts',
      name: 'build.gradle.kts',
      language: 'gradle',
      category: 'gradle',
      description: 'Top-level Android Gradle Plugin (8.5.2) and Kotlin Android (1.9.24) versions.',
      content: rootBuildGradle,
    },
    {
      path: 'app/build.gradle.kts',
      name: 'app/build.gradle.kts',
      language: 'gradle',
      category: 'gradle',
      description: 'App module SDK 35 config, JDK 17 targets, and Signed Release signingConfigs.',
      statusNote: 'Signed Release',
      content: appBuildGradle,
    },
    {
      path: 'gradle.properties',
      name: 'gradle.properties',
      language: 'properties',
      category: 'gradle',
      description: 'AndroidX, nonTransitiveRClass, and Gradle JVM memory configuration.',
      statusNote: 'AndroidX Ready',
      content: gradleProperties,
    },
    {
      path: 'app/proguard-rules.pro',
      name: 'proguard-rules.pro',
      language: 'proguard',
      category: 'gradle',
      description: 'ProGuard keep rules for package classes.',
      content: proguardRules,
    },
  ];

  if (config.includeGithubActionsWorkflow) {
    files.push({
      path: '.github/workflows/build_apk.yml',
      name: 'build_apk.yml',
      language: 'yaml',
      category: 'ci',
      description: 'GitHub Actions workflow generating keystore, building Signed Release APK, and verifying signature.',
      statusNote: 'Signed APK CI',
      content: githubWorkflowYml,
    });
  }

  files.push({
    path: 'README.md',
    name: 'README.md',
    language: 'markdown',
    category: 'scripts',
    description: 'Signed Release build guide for GitHub Actions and local Gradle.',
    content: readmeMd,
  });

  const bashScript = generateFixedSetupScript(config, files);
  files.push({
    path: 'setup-project.sh',
    name: 'setup-project.sh',
    language: 'bash',
    category: 'scripts',
    description: 'Synchronized one-shot bash generator creating all Signed Release Android project files.',
    statusNote: 'In Sync',
    content: bashScript,
  });

  return files;
}

export function generateFixedSetupScript(
  config: AndroidProjectConfig,
  projectFiles: ProjectFile[]
): string {
  const pkgPath = packageToPath(config.applicationId);
  const filesToWrite = projectFiles.filter(
    (f) => f.path !== 'setup-project.sh' && f.path !== 'README.md'
  );

  const lines: string[] = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    `echo "Scaffolding ${config.appName} (${config.applicationId})..."`,
    '',
    'mkdir -p .github/workflows',
    `mkdir -p app/src/main/java/${pkgPath}`,
    'mkdir -p app/src/main/res/xml',
    'mkdir -p app/src/main/res/values',
    '',
  ];

  for (const file of filesToWrite) {
    lines.push(`cat << 'EOF' > ${file.path}`);
    lines.push(file.content.replace(/\n$/, ''));
    lines.push('EOF');
    lines.push('');
  }

  lines.push(`echo "Done! All ${config.appName} Android project files generated successfully."`);
  lines.push('echo "Next: push to GitHub to run Build Signed Release Android APK, or build locally with Gradle 8.7 + JDK 17."');
  lines.push('');

  return lines.join('\n');
}
