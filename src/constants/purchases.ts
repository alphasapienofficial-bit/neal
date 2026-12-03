// RevenueCat settings: the same RevenueCat project as Revybe Habits. Public SDK keys, safe to ship.
// The Test Store key works for every app in the project, in debug builds only.
// The Google Play key belongs to one Play app; see release/RELEASE.md if this app gets its own.
import { RELEASE_BUILD } from './buildType';

const TEST_STORE_KEY = 'test_SbAtKkmYmPlLbMnmhGLCYcFhsRv';
const GOOGLE_PLAY_KEY = 'goog_SItXyNuvcfFufpxlmHwkBOnCrvt';

export const REVENUECAT_KEY = RELEASE_BUILD ? GOOGLE_PLAY_KEY : TEST_STORE_KEY;
export const PRO_ENTITLEMENT = 'alpha_sapien_pro';
export const OFFERING_ID = 'default'; // packages $rc_monthly and $rc_annual
