import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    id("com.facebook.react")
}

// The plugin defaults assume the React Native project root is one level above the Android project and
// node_modules sits next to it. Here the Android project is the root and node_modules is hoisted to the monorepo root.
react {
    root.set(rootDir)
    reactNativeDir.set(rootDir.resolve("../../node_modules/react-native"))
    codegenDir.set(rootDir.resolve("../../node_modules/@react-native/codegen"))
    cliFile.set(rootDir.resolve("../../node_modules/react-native/cli.js"))
    hermesCommand.set(rootDir.resolve("../../node_modules/react-native/sdks/hermesc/%OS-BIN%/hermesc").path)
    // The release bundle must use the monorepo Metro config, two levels above this project.
    bundleConfig.set(rootDir.resolve("../../metro.config.js"))
    autolinkLibrariesWithApp()
}

// Backend settings come from the git-ignored local.properties (see local.properties.example).
val localProperties = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}

fun buildConfigString(propertyName: String): String =
    "\"${localProperties.getProperty(propertyName, "")}\""

// Release signing comes from the git-ignored keystore.properties (see keystore.properties.example).
val keystoreProperties = Properties().apply {
    val file = rootProject.file("keystore.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}

val missingSigningKeys = listOf("storeFile", "storePassword", "keyAlias", "keyPassword")
    .filter { keystoreProperties.getProperty(it).isNullOrBlank() }

val keystoreFile = keystoreProperties.getProperty("storeFile")?.let { rootProject.file(it) }

// Null when a release build can be signed.
val signingProblem: String? = when {
    missingSigningKeys.isNotEmpty() ->
        "Release signing is not configured: keystore.properties lacks ${missingSigningKeys.joinToString()}. " +
            "See keystore.properties.example."
    keystoreFile?.isFile != true -> "Release signing: there is no keystore at $keystoreFile (storeFile)."
    else -> null
}

android {
    namespace = "io.github.daniel190392.mybasket"
    compileSdk = rootProject.extra["compileSdkVersion"] as Int
    ndkVersion = "27.1.12297006"

    defaultConfig {
        applicationId = "io.github.daniel190392.mybasket"
        minSdk = rootProject.extra["minSdkVersion"] as Int
        targetSdk = rootProject.extra["targetSdkVersion"] as Int
        versionCode = 1
        versionName = "1.0"

        buildConfigField("String", "AUTH_CLIENT_ID", buildConfigString("auth.clientId"))
        buildConfigField("String", "AUTH_ENDPOINT", buildConfigString("auth.endpoint"))
        buildConfigField("String", "API_BASE_URL", buildConfigString("api.baseUrl"))

        testInstrumentationRunner ="androidx.test.runner.AndroidJUnitRunner"
        ndk {
            abiFilters.addAll(providers.gradleProperty("reactNativeArchitectures").get().split(","))
        }
    }

    // Native build output at the repository root: under app/.cxx the release paths exceed the 260 characters
    // Windows allows, because CMake can no longer shorten the object file names.
    externalNativeBuild {
        cmake {
            buildStagingDirectory = rootDir.resolve("../../.cxx")
        }
    }
    signingConfigs {
        if (signingProblem == null) {
            create("release") {
                storeFile = keystoreFile
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
            }
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("release")
            isMinifyEnabled = false
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    // The app is in Spanish only. Library translations for other languages or regions would beat
    // the strings overridden in res/values and res/values-es, so they are not packaged.
    androidResources {
        localeFilters += "es"
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
}

// Without this check AGP would build an unsigned APK, which cannot be installed. Debug builds are not affected.
tasks.matching { it.name == "preReleaseBuild" }.configureEach {
    // Local copy: the configuration cache cannot serialize a reference to the script.
    val problem = signingProblem
    doFirst {
        if (problem != null) throw GradleException(problem)
    }
}

// The bundle task only watches the JavaScript inside this project, not the module libs it packages from
// modules/, so it would reuse an old bundle after a module change.
tasks.matching { it.name == "createBundleReleaseJsAndAssets" }.configureEach {
    outputs.upToDateWhen { false }
}

// React Native requires Java 17. AGP 8 does not align Kotlin with compileOptions (AGP 9 does), so the target must match Java's explicitly.
kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)

    // The React Native Gradle plugin sets both versions from node_modules/react-native/package.json
    implementation("com.facebook.react:react-android")
    implementation("com.facebook.react:hermes-android")

    testImplementation(libs.junit)
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    androidTestImplementation(libs.androidx.espresso.core)
    androidTestImplementation(libs.androidx.junit)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
    debugImplementation(libs.androidx.compose.ui.tooling)
}