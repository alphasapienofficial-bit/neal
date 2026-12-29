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
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-feature android:name="android.hardware.sensor.stepcounter" android:required="false" />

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

// Theme fonts: Google Sans for text, Unbounded for headings and numbers (below); the others are kept as fallbacks.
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

// Fixed-weight fonts cut from Google Fonts' variable fonts (SIL Open Font License) with fontTools, because
// Android draws a variable font at its default weight. Unbounded SemiBold is used for headings and numbers.
function cutFont(out, url, weight, fallback) {
  const dest = `${main}/assets/fonts/${out}`;
  try {
    const v = `android/${out}.vf.ttf`;
    execSync(`curl -sSfL -o "${v}" "${url}"`, { stdio: 'inherit' });
    const sh = (c) => execSync(c, { stdio: 'inherit' });
    try { sh('python3 -c "import fontTools"'); } catch (e) { sh('python3 -m pip install --quiet --user fonttools || python3 -m pip install --quiet --break-system-packages fonttools'); }
    sh(`python3 -m fontTools.varLib.instancer "${v}" wght=${weight} -o "${dest}"`);
    console.log(`font ${out} cut at ${weight}`);
  } catch (e) {
    console.log(`font ${out} failed, using ${fallback}`, e.message);
    cpSync(fallback, dest);
  }
}
cutFont('Unbounded600.ttf', 'https://raw.githubusercontent.com/google/fonts/main/ofl/unbounded/Unbounded%5Bwght%5D.ttf', 600, 'resources/fonts/Unbounded500.ttf');
// Light and Regular Unbounded, for big numbers (timers, calories) and segmented buttons, as in the Rounds design.
cutFont('Unbounded300.ttf', 'https://raw.githubusercontent.com/google/fonts/main/ofl/unbounded/Unbounded%5Bwght%5D.ttf', 300, 'resources/fonts/Unbounded500.ttf');
cutFont('Unbounded400.ttf', 'https://raw.githubusercontent.com/google/fonts/main/ofl/unbounded/Unbounded%5Bwght%5D.ttf', 400, 'resources/fonts/Unbounded500.ttf');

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

// Rounds: spoken exercise names (Android text-to-speech), beeps (a short sine tone) and keeping the screen on.
const pkgDir = `${main}/java/com/alphasapien/revybe`;
mkdirSync(pkgDir, { recursive: true });
writeFileSync(`${pkgDir}/VoiceModule.kt`, `package com.alphasapien.revybe

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.speech.tts.TextToSpeech
import android.view.WindowManager
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager
import java.util.Locale

class VoiceModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  private var tts: TextToSpeech? = null
  private var ready = false

  override fun getName() = "Voice"

  private fun ensure() {
    if (tts != null) return
    tts = TextToSpeech(ctx) { status ->
      ready = status == TextToSpeech.SUCCESS
      if (ready) tts?.language = Locale.US
    }
  }

  @ReactMethod fun prepare() { ensure() }

  @ReactMethod fun say(text: String) {
    ensure()
    if (ready) tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "rounds")
  }

  @ReactMethod fun hush() { tts?.stop() }

  // a short sine tone that fades out
  @ReactMethod fun beep(freq: Double, ms: Double) {
    Thread {
      try {
        val rate = 44100
        val n = (rate * ms / 1000.0).toInt().coerceAtLeast(200)
        val buf = ShortArray(n)
        for (i in 0 until n) {
          val fade = 1.0 - i.toDouble() / n
          buf[i] = (Math.sin(2.0 * Math.PI * freq * i / rate) * 12000.0 * fade * fade).toInt().toShort()
        }
        val track = AudioTrack.Builder()
          .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
          .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(rate).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
          .setBufferSizeInBytes(n * 2)
          .setTransferMode(AudioTrack.MODE_STATIC)
          .build()
        track.write(buf, 0, n)
        track.play()
        Thread.sleep(ms.toLong() + 60)
        track.release()
      } catch (e: Exception) {}
    }.start()
  }

  // keeps the screen on while a round runs
  @ReactMethod fun keepAwake(on: Boolean) {
    val act = ctx.currentActivity ?: return
    act.runOnUiThread {
      if (on) act.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      else act.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }
  }

  override fun invalidate() { tts?.shutdown(); tts = null; super.invalidate() }
}

class VoicePackage : ReactPackage {
  override fun createNativeModules(ctx: ReactApplicationContext): List<NativeModule> = listOf(VoiceModule(ctx))
  override fun createViewManagers(ctx: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
`);
// Go for a walk: counts steps with the phone's own step sensor and sends them to the app as 'steps' events.
writeFileSync(`${pkgDir}/StepCounterModule.kt`, `package com.alphasapien.revybe

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.uimanager.ViewManager

class StepCounterModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx), SensorEventListener {
  private val sm = ctx.getSystemService(Context.SENSOR_SERVICE) as SensorManager
  private val sensor: Sensor? = sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
  private var base = -1f

  override fun getName() = "StepCounter"

  @ReactMethod fun isAvailable(p: Promise) { p.resolve(sensor != null) }

  @ReactMethod fun start() {
    if (sensor == null) return
    base = -1f
    sm.unregisterListener(this)
    sm.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI)
  }

  @ReactMethod fun stop() { sm.unregisterListener(this) }

  // whether you're looking at another app: the screen is on and unlocked. Off or locked means the phone is in
  // your pocket, and the walk keeps going.
  @ReactMethod fun isScreenOn(p: Promise) {
    val pm = ctx.getSystemService(Context.POWER_SERVICE) as android.os.PowerManager
    val km = ctx.getSystemService(Context.KEYGUARD_SERVICE) as android.app.KeyguardManager
    p.resolve(pm.isInteractive && !km.isKeyguardLocked)
  }

  // keeps the walk running with the screen off: a foreground service with an ongoing notification, so Android
  // keeps sending location and steps
  @ReactMethod fun trackStart(title: String, text: String) {
    val i = android.content.Intent(ctx, WalkService::class.java).putExtra("title", title).putExtra("text", text)
    try { androidx.core.content.ContextCompat.startForegroundService(ctx, i) } catch (e: Exception) {}
  }
  @ReactMethod fun trackStop() { try { ctx.stopService(android.content.Intent(ctx, WalkService::class.java)) } catch (e: Exception) {} }

  @ReactMethod fun addListener(name: String) {}
  @ReactMethod fun removeListeners(count: Double) {}

  override fun onSensorChanged(e: SensorEvent) {
    val total = e.values[0]
    if (base < 0f) base = total
    if (!ctx.hasActiveReactInstance()) return
    ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("steps", (total - base).toDouble())
  }

  override fun onAccuracyChanged(s: Sensor?, a: Int) {}

  override fun invalidate() { sm.unregisterListener(this); super.invalidate() }
}

class StepCounterPackage : ReactPackage {
  override fun createNativeModules(ctx: ReactApplicationContext): List<NativeModule> = listOf(StepCounterModule(ctx))
  override fun createViewManagers(ctx: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
`);
// The ongoing "walk in progress" notification that keeps a walk or run tracking with the screen off.
writeFileSync(`${pkgDir}/WalkService.kt`, `package com.alphasapien.revybe

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat

class WalkService : Service() {
  private var lock: PowerManager.WakeLock? = null
  override fun onBind(i: Intent?): IBinder? = null

  override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
    val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(NotificationChannel("walk", "Walks and runs", NotificationManager.IMPORTANCE_LOW))
    val open = packageManager.getLaunchIntentForPackage(packageName)
    val pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    val n: Notification = NotificationCompat.Builder(this, "walk")
      .setSmallIcon(android.R.drawable.ic_menu_mylocation)
      .setContentTitle(i?.getStringExtra("title") ?: "Walk in progress")
      .setContentText(i?.getStringExtra("text") ?: "Tracking with the screen off")
      .setOngoing(true).setContentIntent(pi).setCategory(NotificationCompat.CATEGORY_WORKOUT).build()
    try {
      if (Build.VERSION.SDK_INT >= 29) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION) else startForeground(7, n)
    } catch (e: Exception) { stopSelf(); return START_NOT_STICKY }
    if (lock == null) {
      lock = (getSystemService(POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "revybe:walk")
      lock?.acquire(4 * 60 * 60 * 1000L)
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() { try { lock?.release() } catch (e: Exception) {}; lock = null; super.onDestroy() }
}
`);
patch(`${main}/AndroidManifest.xml`, (x) => x.replace('</application>', '    <service android:name=".WalkService" android:exported="false" android:foregroundServiceType="location" />\n    </application>'));
// Android 11+ only lets the app reach the text-to-speech engine if it says so
patch(`${main}/AndroidManifest.xml`, (x) => x.replace('<application', '<queries>\n        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>\n    </queries>\n    <application'));
patch(`${pkgDir}/MainApplication.kt`, (x) => x.replace(/PackageList\(this\)\.packages\.apply \{/, 'PackageList(this).packages.apply {\n          add(VoicePackage())\n          add(StepCounterPackage())'));

console.log('android prepared');
