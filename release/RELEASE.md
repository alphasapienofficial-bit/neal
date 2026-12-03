# Releasing Revybe (React Native) on Google Play

Everything below is in the order you do it. Items marked **You** need your accounts; the rest is already set up in this branch.

## 0. Package name

The app is **`com.alphasapien.revybe`**. It takes over the package of the earlier Revybe habits app, which is being retired, so it uses that app's Play listing, RevenueCat app and Google Play key as they are.

- On a phone that still has the old habits app installed, uninstall it first. Android won't install an app over one with the same package that was signed with a different key.
- On Play, upload this app as the next release of the existing Revybe listing. Its `versionCode` is time-based, so it is always higher than the old builds. Sign it with the **same upload key** as the old app (step 2).

## 1. RevenueCat (same project as Revybe Habits) — **You**

The app already uses this project's keys and setup (`src/constants/purchases.ts`):

| Setting | Value |
| --- | --- |
| Test Store key (debug builds) | `test_SbAtKkmYmPlLbMnmhGLCYcFhsRv` |
| Google Play key (release builds) | `goog_SItXyNuvcfFufpxlmHwkBOnCrvt` |
| Entitlement | `alpha_sapien_pro` |
| Offering | `default`, with packages `$rc_monthly` and `$rc_annual` |

The Test Store key works for every app in the project, so debug builds can open the paywall and make test purchases today.

The `goog_` key is the one for `com.alphasapien.revybe`, so release builds need no key change. In RevenueCat check that:

1. The Play products are attached to the `alpha_sapien_pro` entitlement and to the `$rc_monthly` / `$rc_annual` packages of the `default` offering.
2. A paywall exists for the `default` offering (Paywalls). The app opens it with RevenueCatUI.

## 2. Upload key — **You (once)**

Release builds are signed with an upload key that never goes into git.

**Reuse the same upload key as the old Revybe app** (this is an update to that Play app), the one (`Desktop\revybe\keys`). In this repo (`neal`) go to **Settings → Secrets and variables → Actions** and add:

- `REVYBE_KEYSTORE_BASE64`: the `revybe-release.jks` file, base64 encoded. On Windows: `certutil -encode revybe-release.jks out.txt`, then paste the lines between the BEGIN and END markers. On a Mac: `base64 -i revybe-release.jks | pbcopy`.
- `REVYBE_KEYSTORE_PROPERTIES`: the whole text of `keystore.properties`.

Or build on your computer: `npm install`, then `npm run android:aab`. The first run creates a new key in `keys/`. Back that folder up somewhere safe, because every future update must be signed with it. Turn on **Play App Signing** when you upload, which Play now requires anyway.

## 3. Play Console — **You**

1. **Use the existing Revybe app** in Play Console (same package). Update its listing.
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
