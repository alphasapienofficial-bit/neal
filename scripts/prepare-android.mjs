// Applies Revybe's icon, splash, permissions, fonts, signing and version to the generated android/ project.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const main = 'android/app/src/main', res = `${main}/res`;
cpSync('resources/android/res', res, { recursive: true });
copyFileSync('keystore/debug.keystore', 'android/app/debug.keystore');

const patch = (file, fn) => {
  const before = readFileSync(file, 'utf8'), after = fn(before);
  if (after === before) throw new Error(`Nothing changed in ${file}`);
  writeFileSync(file, after);
};

// Reminders and the focus timer alert need these.
patch(`${main}/AndroidManifest.xml`, (x) => x.replace('<application', `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.VIBRATE" />

    <application`));

// The purple flame, as a vector, for the notification icon.
const FLAME = 'M12 3c.6 3.3 5.7 5.8 5.7 11.1A5.7 5.7 0 0 1 6.3 14c0-2.4 1.2-3.9 2.4-5.1.2 1.8 1 3 2.2 3.4C10.5 9 11 5.4 12 3z';
mkdirSync(`${res}/drawable`, { recursive: true });
writeFileSync(`${res}/drawable/splash_icon.xml`, `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="24" android:viewportHeight="24">
    <group android:pivotX="12" android:pivotY="12" android:scaleX=".5" android:scaleY=".5">
        <path android:pathData="${FLAME}" android:fillColor="#A855F7" />
    </group>
</vector>
`);
writeFileSync(`${res}/drawable/ic_stat_revybe.xml`, `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:pathData="${FLAME}" android:fillColor="#FFFFFF" />
</vector>
`);
writeFileSync(`${res}/drawable/launch.xml`, `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item><color android:color="#000000" /></item>
</layer-list>
`);
// Android's own launch screen stays plain black with no icon, so the app's animated splash is the only one seen.
writeFileSync(`${res}/drawable/splash_blank.xml`, `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="#00000000" /><size android:width="1dp" android:height="1dp" /></shape>
`);
const theme = (extra) => `<resources>
    <style name="AppTheme" parent="Theme.EdgeToEdge">
        <item name="android:editTextBackground">@drawable/rn_edit_text_material</item>
        <item name="android:windowBackground">@drawable/launch</item>
        <item name="android:forceDarkAllowed">false</item>
        <item name="enforceNavigationBarContrast">false</item>${extra}
    </style>
</resources>
`;
writeFileSync(`${res}/values/styles.xml`, theme(''));
mkdirSync(`${res}/values-v31`, { recursive: true });
writeFileSync(`${res}/values-v31/styles.xml`, theme(`
        <item name="android:windowSplashScreenBackground">#000000</item>
        <item name="android:windowSplashScreenAnimatedIcon">@drawable/splash_blank</item>
        <item name="android:windowSplashScreenAnimationDuration">0</item>`));

patch('android/gradle.properties', (x) => x.replace(/reactNativeArchitectures=.*/, 'reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86_64'));
// Room for saved data: AsyncStorage's database is capped at 6 MB by default.
patch('android/gradle.properties', (x) => (x.includes('AsyncStorage_db_size_in_MB') ? x : x + '\nAsyncStorage_db_size_in_MB=64\n'));
const run = Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 60000); // always higher than the last build
patch('android/app/build.gradle', (x) => x.replace(/versionCode \d+/, `versionCode ${run}`).replace(/versionName "[^"]*"/, `versionName "4.0.${run}"`));
const strings = `${res}/values/strings.xml`;
writeFileSync(strings, readFileSync(strings, 'utf8').replace(/(name="app_name">)[^<]*/, '$1Revybe'));

// Puts the JavaScript inside the debug APK, so it runs without a computer attached.
patch('android/app/build.gradle', (x) => x.replace(/react \{/, 'react {\n    debuggableVariants = []'));
// Compresses the native libraries, which keeps the debug APK small.
patch('android/app/build.gradle', (x) => x.replace(/\nandroid \{/, '\nandroid {\n    packaging { jniLibs { useLegacyPackaging = true } }'));
// RevenueCat asks for this, so a purchase survives leaving the app to approve a payment.
patch(`${main}/AndroidManifest.xml`, (x) => x.replace('android:launchMode="singleTask"', 'android:launchMode="singleTop"'));
// Google Play's current target level.
const levels = readFileSync('android/build.gradle', 'utf8');
writeFileSync('android/build.gradle', levels.replace(/compileSdkVersion = \d+/, 'compileSdkVersion = 36').replace(/targetSdkVersion = \d+/, 'targetSdkVersion = 36'));
// Gives a slow connection time to download Gradle.
patch('android/gradle/wrapper/gradle-wrapper.properties', (x) => x.replace(/networkTimeout=\d+/, 'networkTimeout=180000').replace('-all.zip', '-bin.zip'));
// Android backs up the app's data to the person's Google account and restores it on a new phone.
patch(`${main}/AndroidManifest.xml`, (x) => x.replace('android:allowBackup="false"', 'android:allowBackup="true"'));

// Theme fonts: Google Sans for text, Playfair Display for headings (below); the others are kept as fallbacks.
cpSync('resources/fonts', `${main}/assets/fonts`, { recursive: true });
// Space Mono (SIL Open Font License) is fetched from Google Fonts' repository at build time. If that fails,
// the build still works: Unbounded stands in under the same names.
// Each font lists sources to try in order; the first that downloads wins.
for (const [file, srcs, fallback] of [
  ['SpaceMono400.ttf', ['spacemono/SpaceMono-Regular.ttf'], 'Unbounded500.ttf'],
  ['SpaceMono700.ttf', ['spacemono/SpaceMono-Bold.ttf'], 'Unbounded500.ttf'],
  ['SerifHead.ttf', ['librebaskerville/LibreBaskerville-Bold.ttf', 'dmserifdisplay/DMSerifDisplay-Regular.ttf'], 'GoogleSans700.ttf'],
]) {
  const out = `${main}/assets/fonts/${file}`;
  if (existsSync(out)) continue;
  let ok = false;
  for (const src of srcs) {
    try {
      const r = await fetch(`https://raw.githubusercontent.com/google/fonts/main/ofl/${src}`);
      if (!r.ok) throw new Error(String(r.status));
      writeFileSync(out, Buffer.from(await r.arrayBuffer()));
      console.log('font', file, 'fetched from', src);
      ok = true;
      break;
    } catch (e) {
      console.log('font', file, src, 'failed', e.message);
    }
  }
  if (!ok) { cpSync(`resources/fonts/${fallback}`, out); console.log('font', file, 'fallback'); }
}

// Playfair Display SemiBold for headings (SIL Open Font License). Google Fonts ships it as a variable font,
// which Android would draw at its default weight, so a fixed 600 copy is cut from it with fontTools.
{
  const out = `${main}/assets/fonts/PlayfairDisplay600.ttf`;
  let ok = false;
  try {
    const r = await fetch('https://raw.githubusercontent.com/google/fonts/main/ofl/playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf');
    if (!r.ok) throw new Error(String(r.status));
    const v = 'android/PlayfairDisplay-VF.ttf';
    writeFileSync(v, Buffer.from(await r.arrayBuffer()));
    const sh = (c) => execSync(c, { stdio: 'inherit' });
    try { sh('python3 -c "import fontTools"'); } catch (e) { sh('python3 -m pip install --quiet --user fonttools || python3 -m pip install --quiet --break-system-packages fonttools'); }
    sh(`python3 -m fontTools.varLib.instancer "${v}" wght=600 -o "${out}"`);
    ok = existsSync(out);
    console.log('font PlayfairDisplay600 cut at 600');
  } catch (e) {
    console.log('font PlayfairDisplay600 failed', e.message);
  }
  if (!ok) { cpSync(existsSync(`${main}/assets/fonts/SerifHead.ttf`) ? `${main}/assets/fonts/SerifHead.ttf` : 'resources/fonts/GoogleSans600.ttf', out); console.log('font PlayfairDisplay600 fallback'); }
}

// Signs release builds with the private upload key, which stays out of git.
const keys = process.env.REVYBE_KEYS;
if (keys) {
  const k = Object.fromEntries(readFileSync(`${keys}/keystore.properties`, 'utf8').trim().split(/\r?\n/).map((l) => l.split('=')));
  const store = `${keys}/revybe-release.jks`.replace(/\\/g, '/');
  patch('android/app/build.gradle', (x) => x
    .replace('signingConfigs {', `signingConfigs {
        release {
            storeFile file('${store}')
            storePassword '${k.storePassword}'
            keyAlias '${k.keyAlias}'
            keyPassword '${k.keyPassword}'
        }`)
    .replace(/(buildTypes[\s\S]*release \{[\s\S]*?)signingConfig signingConfigs\.debug/, '$1signingConfig signingConfigs.release'));
}

console.log('android prepared');
