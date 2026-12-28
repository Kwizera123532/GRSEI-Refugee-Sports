import fs from 'node:fs';
import path from 'node:path';

const androidRoot = path.resolve(process.cwd(), 'android');
const appMain = path.join(androidRoot, 'app', 'src', 'main');
const manifestPath = path.join(appMain, 'AndroidManifest.xml');
const resValuesDir = path.join(appMain, 'res', 'values');
const colorsPath = path.join(resValuesDir, 'colors.xml');
const stylesPath = path.join(resValuesDir, 'styles.xml');
const stringsPath = path.join(resValuesDir, 'strings.xml');
const appGradlePath = path.join(androidRoot, 'app', 'build.gradle');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function patchManifest() {
  if (!fs.existsSync(manifestPath)) {
    console.warn('[configure-android] AndroidManifest.xml not found, skipping.');
    return;
  }
  let xml = fs.readFileSync(manifestPath, 'utf8');

  const permissions = [
    '<uses-permission android:name="android.permission.INTERNET" />',
    '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />',
    '<uses-permission android:name="android.permission.CAMERA" />',
    '<uses-permission android:name="android.permission.RECORD_AUDIO" />',
    '<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />',
    '<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />',
    '<uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />',
    '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
    '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
    '<uses-feature android:name="android.hardware.camera" android:required="false" />',
    '<uses-feature android:name="android.hardware.microphone" android:required="false" />',
  ];

  const missing = permissions.filter((perm) => {
    const match = perm.match(/android:name="([^"]+)"/);
    return match && !xml.includes(match[1]);
  });

  if (missing.length > 0) {
    xml = xml.replace(
      '</manifest>',
      `    ${missing.join('\n    ')}\n</manifest>`
    );
  }

  // Ensure app does not use cleartext HTTP traffic in store builds
  if (!xml.includes('android:usesCleartextTraffic')) {
    xml = xml.replace(
      '<application',
      '<application\n        android:usesCleartextTraffic="false"'
    );
  }

  // Prevent unencrypted Android Auto Backup of cached session/app data
  if (!xml.includes('android:allowBackup')) {
    xml = xml.replace(
      '<application',
      '<application\n        android:allowBackup="false"'
    );
  } else {
    xml = xml.replace(/android:allowBackup="true"/g, 'android:allowBackup="false"');
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log(`[configure-android] Patched AndroidManifest.xml (+${missing.length} permissions/features).`);
}

function patchColorsAndTheme() {
  ensureDir(resValuesDir);

  const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#06020A</color>
    <color name="colorPrimaryDark">#06020A</color>
    <color name="colorAccent">#EC008C</color>
    <color name="tu_bg">#06020A</color>
    <color name="tu_card">#150C21</color>
    <color name="tu_card_2">#1F1132</color>
    <color name="tu_surface">#150C21</color>
    <color name="tu_pink">#EC008C</color>
    <color name="tu_pink_light">#FF2E93</color>
    <color name="tu_purple">#7C3AED</color>
    <color name="tu_purple_mid">#A855F7</color>
    <color name="tu_purple_dark">#2B0E49</color>
    <color name="tu_muted">#C4B5D6</color>
    <color name="tu_success">#00E676</color>
    <color name="tu_verified">#1D9BF0</color>
    <color name="tu_splash_bg">#06020A</color>
</resources>
`;
  fs.writeFileSync(colorsPath, colorsXml, 'utf8');

  const stylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.NoActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/tu_pink</item>
        <item name="colorControlActivated">@color/tu_pink</item>
        <item name="colorControlHighlight">#33EC008C</item>
        <item name="android:colorEdgeEffect">@color/tu_purple</item>
        <item name="android:windowBackground">@color/tu_splash_bg</item>
        <item name="android:statusBarColor">@color/tu_splash_bg</item>
        <item name="android:navigationBarColor">@color/tu_splash_bg</item>
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLightNavigationBar">false</item>
        <item name="android:forceDarkAllowed">false</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
        <item name="colorControlActivated">@color/colorAccent</item>
        <item name="android:colorEdgeEffect">@color/colorAccent</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">@color/tu_splash_bg</item>
        <item name="android:statusBarColor">@color/tu_splash_bg</item>
        <item name="android:navigationBarColor">@color/tu_splash_bg</item>
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowLightNavigationBar">false</item>
        <item name="android:forceDarkAllowed">false</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/tu_splash_bg</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>
        <item name="windowSplashScreenIconBackgroundColor">@color/tu_splash_bg</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
`;
  fs.writeFileSync(stylesPath, stylesXml, 'utf8');

  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Talent Unbound</string>
    <string name="title_activity_main">Talent Unbound</string>
    <string name="package_name">org.grsei.talentunbound</string>
    <string name="custom_url_scheme">talentunbound</string>
</resources>
`;
  fs.writeFileSync(stringsPath, stringsXml, 'utf8');
  console.log('[configure-android] Updated colors.xml, styles.xml, and strings.xml for OLED dark theme matching PWA.');
}

function patchReleaseSigning() {
  if (!fs.existsSync(appGradlePath)) return;
  let gradle = fs.readFileSync(appGradlePath, 'utf8');

  const hasKeystore = Boolean(
    (process.env.KEYSTORE_FILE || process.env.ANDROID_KEYSTORE_PATH) &&
      (process.env.KEYSTORE_PASSWORD || process.env.ANDROID_KEYSTORE_PASSWORD) &&
      (process.env.KEY_ALIAS || process.env.ANDROID_KEY_ALIAS) &&
      (process.env.KEY_PASSWORD || process.env.ANDROID_KEY_PASSWORD)
  );

  if (hasKeystore && !gradle.includes('signingConfigs {')) {
    const signingBlock = `
    signingConfigs {
        release {
            def ksPath = System.getenv("KEYSTORE_FILE") ?: System.getenv("ANDROID_KEYSTORE_PATH")
            def ksPass = System.getenv("KEYSTORE_PASSWORD") ?: System.getenv("ANDROID_KEYSTORE_PASSWORD")
            def ksAlias = System.getenv("KEY_ALIAS") ?: System.getenv("ANDROID_KEY_ALIAS")
            def kPass = System.getenv("KEY_PASSWORD") ?: System.getenv("ANDROID_KEY_PASSWORD")
            storeFile file(ksPath)
            storePassword ksPass
            keyAlias ksAlias
            keyPassword kPass
        }
    }
`;
    gradle = gradle.replace(/buildTypes\s*\{/, `${signingBlock}\n    buildTypes {`);
    gradle = gradle.replace(
      /release\s*\{/,
      `release {\n            signingConfig signingConfigs.release`
    );
  }

  // Optional versionCode / versionName overrides from GitHub Actions
  const versionCode = process.env.APP_VERSION_CODE;
  const versionName = process.env.APP_VERSION_NAME;
  if (versionCode && /^\d+$/.test(versionCode)) {
    gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  }
  if (versionName && /^[0-9A-Za-z._-]+$/.test(versionName.trim())) {
    gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${versionName.trim()}"`);
  }

  fs.writeFileSync(appGradlePath, gradle, 'utf8');
  console.log(`[configure-android] Updated app/build.gradle (signed=${hasKeystore}).`);
}

patchManifest();
patchColorsAndTheme();
patchReleaseSigning();
