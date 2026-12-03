// Builds Revybe for Android.
//   node scripts/build.mjs debug    a debug APK (RevenueCat Test Store key)
//   node scripts/build.mjs ci       what GitHub runs on every push: a fast debug APK for phones only
//   node scripts/build.mjs release  a signed APK and AAB for Google Play (RevenueCat Google Play key)
// Debug builds must stay debug: RevenueCat closes release builds that carry a Test Store key.
// The android/ folder is generated fresh each time from the React Native template, then
// scripts/prepare-android.mjs applies the icon, splash, permissions, fonts, signing and version.
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const APP = { name: 'Revybe', pkg: 'com.alphasapien.revybefit', rn: '0.81.6', cli: '20.0.0' };

const mode = ['release', 'ci'].includes(process.argv[2]) ? process.argv[2] : 'debug';
const home = process.env.REVYBE_SRC || process.cwd(); // where output/ and keys/ live
const windows = process.platform === 'win32';
const run = (cmd, cwd = '.') => execSync(cmd, { stdio: 'inherit', cwd, env: process.env });

function findTools() {
  const local = process.env.LOCALAPPDATA || '';
  const javas = [process.env.JAVA_HOME, 'C:/Program Files/Android/Android Studio/jbr', '/Applications/Android Studio.app/Contents/jbr/Contents/Home'];
  const sdks = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, join(local, 'Android', 'Sdk'), join(process.env.HOME || '', 'Library/Android/sdk'), join(process.env.HOME || '', 'Android/Sdk')];
  const java = javas.find((p) => p && existsSync(join(p, 'bin')));
  const sdk = sdks.find((p) => p && existsSync(join(p, 'platform-tools')));
  if (!sdk) throw new Error('Android SDK not found. Install Android Studio, open it once, then build again.');
  if (java) process.env.JAVA_HOME = java;
  process.env.ANDROID_HOME = sdk;
  console.log('Java:', java || 'from PATH', '| SDK:', sdk);
}

// The private upload key. On GitHub it comes from repository secrets; on a computer it is made once in keys/.
function makeKey() {
  const keys = join(home, 'keys');
  if (!existsSync(join(keys, 'keystore.properties'))) {
    if (process.env.CI) throw new Error('Release key missing: add the REVYBE_KEYSTORE_BASE64 and REVYBE_KEYSTORE_PROPERTIES secrets');
    mkdirSync(keys, { recursive: true });
    const password = randomBytes(18).toString('hex');
    const keytool = process.env.JAVA_HOME ? `"${join(process.env.JAVA_HOME, 'bin', 'keytool')}"` : 'keytool';
    run(`${keytool} -genkeypair -keystore "${join(keys, 'revybe-release.jks')}" -alias revybe -keyalg RSA -keysize 2048 -validity 10000 -storepass ${password} -keypass ${password} -dname "CN=Revybe, O=Alpha Sapien, C=IN"`);
    writeFileSync(join(keys, 'keystore.properties'), `storePassword=${password}\nkeyPassword=${password}\nkeyAlias=revybe\n`);
    console.log('New release key created in', keys, '- back this folder up, every Play update needs it.');
  }
  process.env.REVYBE_KEYS = keys;
}

function generateAndroid() {
  const template = join(mkdtempSync(join(tmpdir(), 'revybe-')), 'app');
  run(`npx --yes @react-native-community/cli@${APP.cli} init ${APP.name} --directory "${template}" --version ${APP.rn} --package-name ${APP.pkg} --skip-install --skip-git-init --install-pods false`);
  rmSync('android', { recursive: true, force: true });
  cpSync(join(template, 'android'), 'android', { recursive: true });
  run('node scripts/prepare-android.mjs');
  writeFileSync('android/local.properties', `sdk.dir=${process.env.ANDROID_HOME.replace(/\\/g, '/')}\n`);
}

function setReleaseFlag(on) {
  const file = 'src/constants/buildType.ts';
  const src = readFileSync(file, 'utf8');
  writeFileSync(file, src.replace(/RELEASE_BUILD = (true|false)/, `RELEASE_BUILD = ${on}`));
}

findTools();
if (mode === 'release') makeKey();
setReleaseFlag(mode === 'release');
generateAndroid();

const gradle = windows ? 'gradlew.bat' : './gradlew';
// Gradle's own site redirects to GitHub, which sometimes fails. Fall back to public mirrors.
function getGradle() {
  const file = 'android/gradle/wrapper/gradle-wrapper.properties';
  const dist = readFileSync(file, 'utf8').match(/distributionUrl=.*\/([^/\s]+)/)[1];
  const hosts = ['https\\://services.gradle.org/distributions', 'https\\://mirrors.cloud.tencent.com/gradle', 'https\\://mirrors.huaweicloud.com/gradle'];
  for (const host of hosts) {
    writeFileSync(file, readFileSync(file, 'utf8').replace(/distributionUrl=.*/, `distributionUrl=${host}/${dist}`));
    console.log('== Getting Gradle from', host);
    try {
      run(`${gradle} --version --no-daemon`, 'android');
      return;
    } catch (e) {}
  }
  throw new Error('Gradle could not be downloaded');
}
if (mode === 'ci' || process.env.CI) getGradle();

const tasks = { debug: 'assembleDebug', release: 'assembleRelease bundleRelease', ci: 'assembleDebug' }[mode];
// Phones only use the two ARM builds, so CI skips the emulator ones to save time.
const fast = mode === 'ci' ? ' -PreactNativeArchitectures=arm64-v8a,armeabi-v7a -Dorg.gradle.internal.http.connectionTimeout=120000 -Dorg.gradle.internal.http.socketTimeout=120000' : '';
try {
  run(`${gradle} ${tasks} --no-daemon${fast}`, 'android');
} finally {
  setReleaseFlag(false); // keep the Test Store key in the source tree
}

const out = join(home, 'output');
mkdirSync(out, { recursive: true });
const built = 'android/app/build/outputs';
if (mode === 'release') {
  copyFileSync(`${built}/apk/release/app-release.apk`, join(out, 'Revybe-release.apk'));
  copyFileSync(`${built}/bundle/release/app-release.aab`, join(out, 'Revybe-release.aab'));
} else copyFileSync(`${built}/apk/debug/app-debug.apk`, join(out, mode === 'ci' ? 'Revybe.apk' : 'Revybe-debug.apk'));
console.log('Done. Files are in', out);
