# Play Console: Data safety answers

Revybe stores everything on the phone (AsyncStorage). It has no account, no analytics and no ads. The only service it talks to is RevenueCat, through Google Play, for the Pro subscription.

## Data collection and security
- **Does your app collect or share any of the required user data types?** Yes. RevenueCat receives purchase history and an anonymous app user ID.
- **Is all of the user data collected by your app encrypted in transit?** Yes (HTTPS).
- **Do you provide a way for users to request that their data is deleted?** Yes. Menu → Delete all my data removes everything on the phone. For RevenueCat's purchase records, users can email alphasapienofficial@gmail.com.

## Data types

| Data type | Collected | Shared | Optional | Purpose | Notes |
| --- | --- | --- | --- | --- | --- |
| Financial info → Purchase history | Yes | No | No | App functionality (unlock Pro) | Processed by Google Play and RevenueCat |
| App info and performance → Crash logs / Diagnostics | No | No | | | No crash reporting SDK |
| Device or other IDs | Yes | No | No | App functionality | RevenueCat's anonymous app user ID, used to restore purchases |
| Health and fitness → Fitness info | No* | No | | | *Stays on the phone only; never sent anywhere |
| Personal info (name, email, etc.) | No | No | | | No account |
| Location, contacts, photos, messages | No | No | | | |

\* Google counts data as "collected" only when it leaves the device. Workouts, body weight, food logs and habits never leave the phone, so they are not declared, but the privacy policy describes them.

## Permissions in the manifest
- `POST_NOTIFICATIONS`: habit, to-do and focus reminders.
- `SCHEDULE_EXACT_ALARM`: reminders at the exact minute. Revybe is a reminder app, so this falls under Play's allowed alarm and reminder use. If Play asks, choose "Calendar or alarm clock / reminders".
- `VIBRATE`: reminder and timer buzz.
- `INTERNET` and `com.android.vending.BILLING` (added by RevenueCat): purchases.
