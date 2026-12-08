plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.ashok.autocachecleaner"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.ashok.autocachecleaner"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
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
