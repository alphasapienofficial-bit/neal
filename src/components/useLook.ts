// The app's look, chosen in Settings: Violet (default, deep purple light) or Obsidian (pure black with a
// glassy sheen, like the Workout screen). Icon and badge colours stay the same in both.

export const VIOLET_HEAD = ['#D8B4FE', '#A855F7', '#7C3AED'];
export const SILVER_HEAD = ['#FFFFFF', '#E4E4E7', '#A1A1AA'];

// Obsidian is the only look now; kept as a hook so the screens read it in one place.
export function useObsidian() {
  return true;
}
// the gradient used for the second word of headings
export function useHead() {
  return useObsidian() ? SILVER_HEAD : VIOLET_HEAD;
}
