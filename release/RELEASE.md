# Releasing Revybe (React Native) on Google Play

Everything below is in the order you do it. Items marked **You** need your accounts; the rest is already set up in this branch.

## 0. Decide the package name (before the first upload)

The app is built as **`com.alphasapien.revybefit`** so it does not collide with the Revybe habits app, which already uses `com.alphasapien.revybe`.

- **Keep it separate (default):** nothing to change.
- **Make this the Revybe app on Play instead:** change the package in three places, `react-native.config.js`, `APP.pkg` in `scripts/build.mjs`, and the Play Store app in RevenueCat. Google never lets you change it after the first upload.

## 1. RevenueCat (same project as Revybe Habits) — **You**

The app already uses this project's keys and setup (`src/constants/purchases.ts`):

| Setting | Value |
| --- | --- |
| Test Store key (debug builds) | `test_SbAtKkmYmPlLbMnmhGLCYcFhsRv` |
| Google Play key (release builds) | `goog_SItXyNuvcfFufpxlmHwkBOnCrvt` |
| Entitlement | `alpha_sapien_pro` |
| Offering | `default`, with packages `$rc_monthly` and `$rc_annual` |

The Test Store key works for every app in the project, so debug builds can open the paywall and make test purchases today.

The `goog_` key belongs to one Play app. If you keep `com.alphasapien.revybefit`:

1. In RevenueCat, open the project and choose **Apps → + New → Google Play Store**.
2. App name: `Revybe`. Package name: `com.alphasapien.revybefit`.
3. Upload the same service account JSON you used for Revybe Habits. One service account can serve both apps; in Play Console add the new app under that user's **App permissions**.
4. Copy the new public key (`goog_…`) into `GOOGLE_PLAY_KEY` in `src/constants/purchases.ts`.
5. Attach the new app's Play products (step 3) to the `alpha_sapien_pro` entitlement and to the `$rc_monthly` / `$rc_annual` packages of the `default` offering.
6. Build the paywall in **Paywalls** for the `default` offering if it isn't there yet. The app opens it with RevenueCatUI.

## 2. Upload key — **You (once)**

Release builds are signed with an upload key that never goes into git.

**Easiest:** reuse the key you already made for Revybe Habits (`Desktop\revybe\keys`). In this repo (`neal`) go to **Settings → Secrets and variables → Actions** and add:

- `REVYBE_KEYSTORE_BASE64`: the `revybe-release.jks` file, base64 encoded. On Windows: `certutil -encode revybe-release.jks out.txt`, then paste the lines between the BEGIN and END markers. On a Mac: `base64 -i revybe-release.jks | pbcopy`.
- `REVYBE_KEYSTORE_PROPERTIES`: the whole text of `keystore.properties`.

Or build on your computer: `npm install`, then `npm run android:aab`. The first run creates a new key in `keys/`. Back that folder up somewhere safe, because every future update must be signed with it. Turn on **Play App Signing** when you upload, which Play now requires anyway.

## 3. Play Console — **You**

1. **Create app**. Name: Revybe. Default language: English (India) or English (US). App, Free, accept the declarations.
2. **Store listing**: paste from `store-listing.md`. Upload `graphics/play-icon-512.png` and `graphics/feature-graphic-1024x500.png`, plus 4–8 phone screenshots (take them from the debug APK).
3. **Privacy policy URL**: host `privacy-policy.html` (for example as `alphasapienlabs.dev/revybe/privacy-policy`, which the app's menu already links to) and paste the URL.
4. **App content**:
   - Data safety: answers in `data-safety.md`.
   - Ads: No ads.
   - Content rating: run the questionnaire. It's a Health & Fitness / Productivity app with no violence, user content or gambling, so it should come out as Everyone or 3+.
   - Target audience: 18+ (or 13+). Not designed for children.
   - Health apps declaration: choose fitness / habit tracking. It is not a medical device.
   - Financial features: none. Government: no. News: no.
5. **Monetize → Subscriptions**: create `revybe_pro_monthly` and `revybe_pro_annual`, each with a base plan at your price. Activate them, then link them in RevenueCat (step 1.5).
6. **Testing → Internal testing**: create a release and upload `Revybe-release.aab`. Add yourself as a tester and as a **License tester** (Settings → License testing), then open the opt-in link on your phone.

## 4. Build the release

- **On GitHub:** Actions → **Revybe RN release (AAB)** → Run workflow. Or push to `react-native` with `[release]` in the commit message. The `.aab` and a signed `.apk` appear as a run artifact and on the `release-rn` branch.
- **Debug APK for testing:** every push to `react-native` builds `Revybe.apk`. Find it on the `apk-rn` branch and as a pre-release under Releases.

`versionCode` goes up automatically, based on build time, and `versionName` is `4.0.<versionCode>`.

## 5. Before you promote to production

- [ ] Install the internal-testing build from Play, buy monthly with a license tester, and check Pro unlocks: habits and to-dos past 2, every focus length, plans, calories and adding recipes.
- [ ] Restore purchases on a second phone or after a reinstall.
- [ ] Reminders: add a habit with a time 2 minutes ahead, close the app, and confirm the notification arrives with Done and Snooze buttons.
- [ ] Focus: start 1 min, lock the phone, and confirm the "Focus done" alert. Open the app and pick a break.
- [ ] Workout: Quick workout, log sets, finish, and check the summary and calories.
- [ ] Back button closes sheets before leaving the app.
- [ ] RevenueCat dashboard shows the test purchase. Credentials can take up to 36 hours to validate after setup.
- [ ] Personal Play accounts made after Nov 2023 must run a closed test with 12+ testers for 14 days before production. Plan for this.

## Folder map

```
src/
  App.tsx            screens, bottom nav and the centre button
  screens/           Home, Focus, Workout, Food, Menu, Pro
  components/        UI kit (ui.tsx), Sheet, Hero, Splash, workout/, food/
  store/             one store, saved with AsyncStorage
  api/               RevenueCat (purchases.ts) and Notifee (notifications.ts)
  helpers/           dates, habits, focus, gym and food logic
  constants/         theme, content (all text), recipes, exercises, foods, keys
scripts/             build.mjs and prepare-android.mjs (android/ is generated)
resources/           launcher icons and fonts
release/             this guide, the store text, data safety, legal pages, graphics
```
