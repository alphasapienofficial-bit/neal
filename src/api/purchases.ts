// Everything that talks to RevenueCat.
import { Linking } from 'react-native';
import Purchases, { CustomerInfo, LOG_LEVEL } from 'react-native-purchases';
import RevenueCatUI, { PAYWALL_RESULT } from 'react-native-purchases-ui';
import { RELEASE_BUILD } from '../constants/buildType';
import { OFFERING_ID, PRO_ENTITLEMENT, REVENUECAT_KEY } from '../constants/purchases';

// Pro is this app's only paid tier, so any active entitlement or subscription counts as Pro. Looking only
// for one entitlement name meant a purchase whose product was attached under another name (as can happen
// in the Test Store) unlocked Pro for a moment and then the next update from RevenueCat took it away.
const hasPro = (info: CustomerInfo) =>
  !!info.entitlements.active[PRO_ENTITLEMENT] || Object.keys(info.entitlements.active).length > 0 || info.activeSubscriptions.length > 0;
let started = false;

// Runs once at startup. `onChange` gets true or false each time Pro changes.
// On a new install, or when this phone had Pro before, Google Play is asked for past purchases
// once, so Pro comes back after a reinstall or on a new phone without a tap.
export function startPurchases(onChange: (pro: boolean) => void, lookAgain: boolean) {
  const listener = (info: CustomerInfo) => onChange(hasPro(info));
  try {
    if (!started) {
      if (!RELEASE_BUILD) Purchases.setLogLevel(LOG_LEVEL.WARN);
      Purchases.configure({ apiKey: REVENUECAT_KEY });
      started = true;
    }
    Purchases.addCustomerInfoUpdateListener(listener);
    Purchases.getCustomerInfo()
      .then(async (info) => {
        if (hasPro(info) || !lookAgain) return listener(info);
        await Purchases.syncPurchases();
        listener(await Purchases.getCustomerInfo());
      })
      .catch(() => {}); // offline: keep the saved state
  } catch (e) {
    console.warn('RevenueCat did not start', e);
  }
  return () => {
    try { Purchases.removeCustomerInfoUpdateListener(listener); } catch (e) {}
  };
}

// Shows RevenueCat's paywall for the default offering ($rc_monthly and $rc_annual).
// Returns true when Pro was bought or restored.
export async function showPaywall() {
  const offerings = await Purchases.getOfferings();
  const offering = offerings.all[OFFERING_ID] || offerings.current;
  if (!offering) throw new Error('No offering');
  const result = await RevenueCatUI.presentPaywall({ offering, displayCloseButton: true });
  if (result === PAYWALL_RESULT.ERROR) throw new Error('The paywall did not open');
  return result === PAYWALL_RESULT.PURCHASED || result === PAYWALL_RESULT.RESTORED;
}

export async function restorePurchases() {
  return hasPro(await Purchases.restorePurchases());
}

// Opens Google Play's subscription page.
export async function manageSubscription() {
  const { managementURL } = await Purchases.getCustomerInfo();
  await Linking.openURL(managementURL || 'https://play.google.com/store/account/subscriptions');
}
