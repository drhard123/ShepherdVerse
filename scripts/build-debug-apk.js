/* global __dirname */
// Builds a debug-signed APK with JavaScript bundled for phone testing.
// --release     builds the release variant, without Expo's developer launcher: share this one with testers.
// --arch=<abis> overrides the CPU types, e.g. --arch=x86_64 for an emulator on a PC.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const variant = process.argv.includes('--release') ? 'release' : 'debug';
const archArg = process.argv.find(arg => arg.startsWith('--arch='));
const architectures = archArg ? archArg.slice('--arch='.length) : 'arm64-v8a,armeabi-v7a';
if (!/^[a-z0-9_,-]+$/.test(architectures)) throw new Error('Invalid --arch value.');
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
if (!sdk || !fs.existsSync(sdk)) {
  console.error('Install the Android SDK and set ANDROID_HOME first. See README.md.');
  process.exit(1);
}
function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: process.env, shell: process.platform === 'win32' });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exit(result.status || 1);
}
run('npx', ['expo', 'prebuild', '--platform', 'android', '--no-install']);
const gradleFile = path.join(root, 'android/app/build.gradle');
const original = fs.readFileSync(gradleFile, 'utf8');
if (!/^react\s*\{/m.test(original)) throw new Error('Missing React Native Gradle configuration.');
// React Native normally skips JS bundling in debug. Override only during this build.
const bundled = original.replace(/^react\s*\{/m, 'react {\n    debuggableVariants = []');
fs.writeFileSync(gradleFile, bundled);
try {
  const wrapper = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
  const result = spawnSync(wrapper, [`:app:assemble${variant === 'release' ? 'Release' : 'Debug'}`, `-PreactNativeArchitectures=${architectures}`, '--build-cache'], {
    cwd: path.join(root, 'android'), stdio: 'inherit',
    // The generated project's 512 MB metaspace limit is tight for release builds.
    env: { GRADLE_OPTS: '"-Dorg.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1g"', ...process.env },
    shell: process.platform === 'win32',
  });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exitCode = result.status || 1;
  else console.log(`\nAPK: android/app/build/outputs/apk/${variant}/app-${variant}.apk`);
} finally {
  fs.writeFileSync(gradleFile, original);
}
