// `scripts/build.mjs` sets this to true while it builds for Google Play, and back to false after.
// __DEV__ cannot tell us this, because debug APKs carry a production JavaScript bundle.
export const RELEASE_BUILD = false;
