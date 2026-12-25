# Talent Unbound — Official Android APK & Google Play Store (AAB) Guide

This project is pre-configured with **Capacitor Android** and an automated **GitHub Actions** build pipeline that compiles **real `.apk` and `.aab` files** automatically in the cloud—no Android Studio installation needed.

## App Identity
- **App Name:** Talent Unbound
- **Package ID (Application ID):** `org.grsei.talentunbound`
- **Theme Color / Splash:** `#06020A` (OLED Obsidian) with `#EC008C` accent
- **Launcher Icon Source:** `public/talent-unbound-icon.png` (automatically generated into all Android densities `mdpi` → `xxxhdpi`)
- **Permissions Included:** Internet, Network State, Camera, Microphone/Audio, Read Media Images & Video, Notifications

---

## Step 1: Build Your First APK & AAB on GitHub (5 Minutes)

1. **Push / upload** this project to your GitHub repository on branch `main`.
2. Open your repo on GitHub and click the **Actions** tab.
3. Click **"Build Talent Unbound APK & AAB"** on the left.
4. Click **Run workflow** (or wait — it also runs automatically whenever you push to `main`).
   - Choose **`live_url`** (default: `https://www.grseirefugeesports.org/talent-unbound`) so the app uses all `/api/*` backend routes and updates automatically without rebuilding.
   - Or choose **`bundled`** for an offline-first packaged build that starts directly inside `/talent-unbound`.
5. Wait ~3–5 minutes for the green checkmark.
6. Scroll to **Artifacts** and download:
   - **`Talent-Unbound-APK`** → install directly on any Android phone, share on **Xender**, or upload to **Aptoide / Amazon Appstore**.
   - **`Talent-Unbound-GooglePlay-AAB`** → upload to **Google Play Console**.

---

## Step 2: Sign Your Release APK/AAB for Google Play, Aptoide & Amazon

Google Play Store requires a **signed `.aab`** (and Aptoide/Amazon require a **signed `.apk`**).

### 2a. Create a Release Keystore (one time only)
Run this once on any computer with Java installed (or Cloud Shell):

```bash
keytool -genkey -v -keystore release-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias talentunbound
```

Save `release-keystore.jks` and your passwords **safely** (never commit `.jks` to GitHub!).

### 2b. Convert the Keystore to Base64
```bash
base64 -w 0 release-keystore.jks
```
(On macOS: `base64 -i release-keystore.jks | tr -d '\n'`)

### 2c. Add 4 Repository Secrets on GitHub
Go to **GitHub Repo → Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Base64 output from step 2b |
| `ANDROID_KEYSTORE_PASSWORD` | Your keystore password |
| `ANDROID_KEY_ALIAS` | `talentunbound` |
| `ANDROID_KEY_PASSWORD` | Your key password |

Once those 4 secrets exist, re-run **Build Talent Unbound APK & AAB** in GitHub Actions — it automatically produces:
- `Talent-Unbound-Store-Signed.apk` (Aptoide, Amazon Appstore, direct install)
- `Talent-Unbound-GooglePlay.aab` (Google Play Store)

---

## Step 3: Store Submission Checklist

- **Google Play Store:** Upload `Talent-Unbound-GooglePlay.aab`, add Privacy Policy URL `https://www.grseirefugeesports.org/privacy`, upload 512×512 icon (`public/talent-unbound-icon.png`), feature graphic (1024×500), and phone screenshots.
- **Aptoide / Amazon Appstore:** Upload `Talent-Unbound-Store-Signed.apk` with the same icon, screenshots, and Privacy Policy URL.
- **GitHub Releases:** Tag any commit with `v1.0.0` (`git tag v1.0.0 && git push origin v1.0.0`) and GitHub automatically attaches the built `.apk` and `.aab` files to a public Release page!

---

## Mwongozo Mfupi (Kiswahili)

1. Sukuma (push) project hii kwenye **GitHub** yako (`main` branch).
2. Fungua tab ya **Actions** → **Build Talent Unbound APK & AAB** → bonyeza **Run workflow**.
3. Baada ya dakika 3–5, pakua:
   - **`Talent-Unbound-APK`** (kwa simu, Xender, Aptoide, Amazon Appstore)
   - **`Talent-Unbound-GooglePlay-AAB`** (kwa Google Play Store)
4. Kwa APK/AAB iliyosainiwa rasmi ya maduka, tengeneza `release-keystore.jks` mara moja kisha weka siri 4 (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) kwenye **GitHub Settings → Secrets → Actions**.
