# Android builds and cost review

Keep Expo + React Native. Expo is MIT licensed; EAS cloud services are optional. Rewriting in Kotlin or bare React Native is unnecessary for a standalone APK.

## Manual testing without Expo Go

The repository already supplies a bundled debug APK builder:

```sh
npm ci
npm run apk:debug
```

Install android/app/build/outputs/apk/debug/app-debug.apk on your phone. This includes JavaScript and needs neither Expo Go nor Metro. Bible requests still need internet. See README.md for JDK 17 / Android SDK setup. Rebuild after code changes.

For a production-mode local test, run `npx expo run:android --variant release`. Expo's generated release signing may use a debug key: this is for testing until you configure your own signing credentials.

## Google Play

Generate Android with `npm run android:prebuild`, open android/ in Android Studio, and use Generate Signed Bundle / APK to create an Android App Bundle with your own upload key. Configure release signing, securely back up that key, and never commit passwords or keystores. An AAB is the Play upload artifact; an APK is the directly installable testing artifact. Check current Play target SDK, testing, privacy policy and Data safety requirements in Play Console before submission. Do not upload the debug APK.

## Cost and license findings

- No paid AI or backend is required by the documented architecture. Emotion matching is curated locally. Bookmarks and preferences stay on the device.
- bible-api.com is a third-party hosted service with a published limit of 15 requests per 30 seconds per IP. Free access is not an availability guarantee. A bundled, properly sourced public-domain Bible dataset would remove this dependency; the present app does not contain a complete offline Bible.
- Malayalam text comes from bible.helloao.org, also a third-party service without an availability guarantee. It is licensed CC BY-SA 4.0 (© 2015 The Free Bible Foundation); the app must keep the attribution shown in Settings > About.
- Expo's MIT license does not certify every dependency, font, image, icon or Bible translation. Preserve third-party license notices and verify asset provenance before publication. A complete transitive license audit has not been performed.
- The app defaults to the public-domain World English Bible and also offers the KJV. Check the World English Bible's source notice, and verify redistribution rights for the KJV in the UK, before a global release.
- Local builds avoid hosted build charges and quotas. No subscription is necessary for this workflow. Hardware, electricity and internet remain your responsibility; permanent zero-cost hosting cannot be guaranteed.

Sources: https://github.com/expo/expo (license), https://docs.expo.dev/guides/local-app-production/ (local release builds), https://docs.expo.dev/build-reference/apk/ (APK versus AAB), https://bible-api.com/ (service limits).

## Verification limitations

This review found an existing standalone debug build script. The IDE shell failed to start with `Couldn't create PTY`, so dependency checks, compilation and APK installation were not verified during this review. This document is not a certification that the app is ready for Play publication.
