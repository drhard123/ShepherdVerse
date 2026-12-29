# ShepherdVerse

An emotion-based Bible Android app built with Expo SDK 54 and React Native. Emotion matching uses curated Bible references, not paid AI. Features include book/chapter reading, a daily verse, emotion suggestions, persistent bookmarks/highlights/font size, text sharing, and verse image cards.

## Free tools and current limits

Local builds use Node.js, Java, the Android SDK, Expo CLI, and Gradle. No Expo account, EAS subscription, Play Store payment, or API key is needed for local testing. Internet is needed for the first dependency/build downloads and for fetching Bible passages.

English Scripture comes from [bible-api.com](https://bible-api.com/). The app uses the translation selected in Settings (World English Bible by default, with the King James Version and a Malayalam Bible as the other options); API callers that omit a translation use the public-domain World English Bible (`web`). Its published limit is 15 requests per 30 seconds per IP; cached successful responses reduce repeated requests during a session and are kept separate for each translation. Emotion lists fetch five passages, so frequent selections can still hit the limit. A failed request has a timeout and retry UI. Bookmarks save the verse text locally; the full Bible is not yet available offline. For a future offline version, import a licensed/public-domain dataset from its source rather than scraping the API.

Malayalam Scripture is the Sathyavedapusthakam: *Malayalam Bible 1910, revised and in contemporary orthography*, © 2015 The Free Bible Foundation, [from eBible.org](https://ebible.org/Scriptures/details.php?id=mal2015), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). It is fetched a chapter at a time from the [Free Use Bible API](https://bible.helloao.org/) (`mal_fbf`), which needs no key. The credit in Settings > About is a licence condition, so keep it. Only the Bible text and book names change language; the app itself is in English. Saved verses and highlights are stored under their English reference so they mark the same place in every translation; `services/references.ts` turns it into Malayalam for display.

Onboarding, translation and font preferences, daily notification settings, and verse card customization are included from the `dev` branch. Dark mode is a switch in Settings and applies to every screen. Verse cards use original artwork in `assets/cards`, drawn by `node scripts/generate-card-backgrounds.js`, which also draws the header and onboarding artwork in `assets/divine`. Reading plans are not implemented yet. Image sharing uses the phone's share sheet; no media-library permission is needed for sharing.

## 1. Set up the computer

- Install **Node.js 22 LTS** (the project needs at least 20.19.4). The `.nvmrc` selects 22 if you already use nvm: `nvm install && nvm use`.
- Install **JDK 17** and set `JAVA_HOME` to its installation directory. Android Studio's compatible bundled JDK is another option.
- Install [Android Studio](https://developer.android.com/studio), open **SDK Manager**, and install Android SDK Platform **36**, Build Tools **36.0.0**, Platform Tools, and Android SDK Command-line Tools. Enable “Show Package Details” under SDK Tools and install NDK **27.1.12297006**. Install CMake **3.22.1** if Gradle requests it.
- Set `ANDROID_HOME` to the SDK directory shown by SDK Manager. Accept the SDK licenses using `sdkmanager --licenses`.

On Linux, typical settings are below; use your actual paths:

```bash
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
node --version
java -version
adb version
```

On Windows, set `JAVA_HOME`, `ANDROID_HOME` (usually `%LOCALAPPDATA%\Android\Sdk`), and add the JDK `bin` and SDK `platform-tools` directories to Path in Environment Variables. Open a new terminal afterward. Build commands below work from the project root on either platform.

## 2. Install and check the app

```bash
npm ci
npm run typecheck
npm run lint
npm test
npx expo install --check
```

## 3. Build an APK to copy to your phone

```bash
npm run apk:debug
```

This generates the native Android project, temporarily enables JavaScript bundling for the debug build, and runs Gradle `:app:assembleDebug`. It restores the Gradle file afterward. The result is debug-signed and debuggable, with a bundled app for testing without Metro. It targets ARM Android phones (64-bit and 32-bit), Android 7.0/API 24 or later. The first build downloads Gradle and native dependencies and can take several minutes.

Output:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

To share the app with testers (directly or through Firebase App Distribution), build the release variant instead. It leaves out Expo's developer launcher, so it opens straight into the app:

```bash
npm run apk:test
```

Output: `android/app/build/outputs/apk/release/app-release.apk`. It is still signed with the debug key, so it is not for Play Store publication. To test on a PC emulator, use `npm run apk:test -- --arch=x86_64`; this replaces the phone APK at the same path.

Copy that file to your phone, open it, allow “Install unknown apps” for the app opening the APK, and install. Alternatively, enable Developer options and USB debugging, connect your phone, accept the phone's authorization dialog, then run:

```bash
adb devices
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

If installation reports incompatible signatures from an earlier build, uninstall the earlier ShepherdVerse before retrying; this deletes its local bookmarks. This APK is for testing, not Play Store publication. Re-run `npm run apk:debug` after changes to refresh the bundled app.

## 4. Live debugging during development

For edits and JavaScript debugging, keep the phone connected with USB debugging enabled:

```bash
npm run android:debug -- --device
```

Expo builds/installs the normal debug variant and starts Metro. On later sessions:

```bash
adb reverse tcp:8081 tcp:8081
npm start
```

Keep Metro running when using this normal debug build. Press `j` in the Expo terminal to open React Native DevTools when the phone is connected. The APK built by `apk:debug` can use its bundled JavaScript when Metro is unavailable. See [Expo local development](https://docs.expo.dev/guides/local-app-development/) and [Android command-line builds](https://developer.android.com/build/building-cmdline).

## Phone test checklist

1. Home: daily verse loads; Share opens the share sheet; each quick-access tile opens its screen.
2. Bible: search with surrounding spaces; open Genesis, Psalms, John, and Jude. Previous is disabled at chapter 1; Next is disabled at the final chapter.
3. Reader: save/highlight verses, change font size, then navigate to another chapter. Marks must belong only to their specific verses. Restart the app and check that marks/preferences persist.
4. Emotions: select an emotion, return while loading, then select another. Old results must not replace the current selection. Save, share, and create a card from a result.
5. Cards: share an image and text, including a long verse, to an installed app.
6. Disable internet: chapter/emotion requests should finish with an error and retry UI, not an endless spinner. Saved bookmarks should remain readable. Reconnect and retry.
7. Check the reader header and bottom tabs on your phone with gesture navigation enabled.

## Troubleshooting

- **Unsupported engine / Metro syntax errors:** check `node --version`; Node 12 cannot run this project.
- **SDK location not found:** correct `ANDROID_HOME` and ensure SDK Platform 36 is installed.
- **Java/Gradle compatibility error:** use JDK 17 and make sure `JAVA_HOME/bin` is first on Path.
- **Unable to load script:** the normal debug APK needs Metro; use USB `adb reverse` and `npm start`, or rebuild with `npm run apk:debug` for a bundled APK.
- **Blank/error Bible results:** check connectivity; wait at least 30 seconds after hitting the Bible API's request limit, then retry.
- **Native module unavailable after a package change:** rebuild the native app rather than only restarting Metro.

The generated `android/` and `ios/` directories are ignored by Git. App configuration lives in `app.json`; reproducible build steps live in `scripts/build-debug-apk.js`.

## Validation in this checkout

The merged `dev` checkout passes TypeScript, ESLint, and 13 automated tests covering Bible API requests, translation isolation, sharing, bookmark migration, and settings persistence. Dependencies match Expo's bundled SDK compatibility list. Android prebuild, APK compilation, and phone testing were not run as part of this merge. Follow the setup above, then run `npm run apk:debug`.

The previous `main` validation reported 43 npm audit findings (18 moderate, 25 high), with no critical findings. The audit was not rerun during this merge. Some previously recommended fixes required changing Expo/React Native major versions.
