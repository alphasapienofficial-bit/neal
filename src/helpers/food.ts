// Calorie maths: what was eaten, what was burnt, and your maintenance.
import { FOOD_NAMES, FOODDB, UNIT_WORDS } from '../constants/foods';
import { FoodData, FoodEntry, GymData, Meal, Profile } from '../constants/types';
import { manualOn } from './gym';

export const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner'];
const NAMES: Record<string, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', pre: 'Pre-workout', post: 'Post-workout' };
export const mealName = (food: FoodData, m: Meal) => NAMES[m] || food.extra.find((x) => x.id === m)?.n || 'Meal';
// The meals shown for a day: the three main ones, any you added, and any others that have food logged.
export const mealsOn = (food: FoodData, k: string): Meal[] => {
  const out = [...MEALS, ...food.extra.map((x) => x.id)];
  Object.keys(food.log[k] || {}).forEach((m) => { if (!out.includes(m) && (food.log[k][m] || []).length) out.push(m); });
  return out;
};
export const FD = Object.fromEntries(FOODDB.map(([id, k, u, c]) => [id, { id, k, u, c }]));
export const emptyFood = (): FoodData => ({ log: {}, mine: [], extra: [], quick: {} });
export function readFood(o: any): FoodData {
  if (!o || typeof o !== 'object') return emptyFood();
  return { log: o.log && typeof o.log === 'object' ? o.log : {}, mine: Array.isArray(o.mine) ? o.mine : [], extra: Array.isArray(o.extra) ? o.extra : [], diet: o.diet, quick: o.quick && typeof o.quick === 'object' ? o.quick : {} };
}

export function entryInfo(food: FoodData, e: FoodEntry) {
  if (e.f) {
    const f = FD[e.f];
    return f ? { name: FOOD_NAMES[e.f] || e.f, k: f.k, u: f.u } : null;
  }
  const m = food.mine.find((x) => x.id === e.m);
  return m ? { name: m.n, k: m.k, u: 'srv' } : null;
}
export function unitTxt(u: string, q: number) {
  const w = (q === 1 && UNIT_WORDS[u + '1']) || UNIT_WORDS[u] || '{n}';
  return w.replace('{n}', String(+q.toFixed(1)));
}
export const mealKcal = (food: FoodData, k: string, m: Meal) => (food.log[k]?.[m] || []).reduce((a, e) => {
  const i = entryInfo(food, e);
  return a + (i ? i.k * e.q : 0);
}, 0);
// Calories typed straight into a meal (the simple tracker) plus anything logged food by food.
export const quickOn = (food: FoodData, k: string) => Object.values(food.quick?.[k] || {}).reduce((a, n) => a + (n || 0), 0);
export const eatenOn = (food: FoodData, k: string) => quickOn(food, k) + Object.keys(food.log[k] || {}).reduce((a, m) => a + mealKcal(food, k, m), 0);
export const loggedOn = (food: FoodData, k: string) => quickOn(food, k) > 0 || Object.values(food.log[k] || {}).some((l) => (l || []).length);

// Mifflin-St Jeor, times how active the day is.
const ACTS = { desk: 1.2, feet: 1.375, physical: 1.55 };
export function maintFor(P: Profile) {
  const w = P.weightKg || 70, h = P.heightCm || 165, a = P.age || 30;
  const s = P.sex === 'male' ? 5 : P.sex === 'female' ? -161 : -78, f = ACTS[P.activity || 'desk'] || 1.2;
  const bmr = 10 * w + 6.25 * h - 5 * a + s;
  return { kcal: Math.round((bmr * f) / 10) * 10, personal: !!(P.weightKg && P.heightCm && P.age) };
}
export const bodyBurn = (P: Profile) => (P.own && P.own >= 1000 ? { kcal: Math.round(P.own), personal: true, own: true } : { ...maintFor(P), own: false });

export function balance(food: FoodData, gym: GymData, P: Profile, k: string) {
  // only calories burnt that you've added count; workouts and walks are offered as suggestions to add
  const eaten = eatenOn(food, k), burned = manualOn(gym, k), body = bodyBurn(P).kcal, out = body + burned;
  return { eaten, burned, body, out, net: eaten - out, logged: loggedOn(food, k) };
}

// Default meal for the time of day.
export const mealNow = (): Meal => {
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : 'dinner';
};
