// Go for a walk: a full screen with your route drawn on top and steps, distance, pace and time below.
// Start walking asks for location and activity permission, then draws your path from GPS
// (distance and pace) and counts steps with the phone's own step sensor. Finish adds the steps to today.
import Geolocation from '@react-native-community/geolocation';
import { Footprints, Zap } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, DeviceEventEmitter, NativeModules, PermissionsAndroid, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Pattern, Polyline, Rect } from 'react-native-svg';
import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { content } from '../../constants/content';
import { colors } from '../../constants/theme';
import { fmtK, today } from '../../helpers/dates';
import { useStore } from '../../store';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { Obsidian } from '../Obsidian';
import { Portal } from '../Portal';
import { Press } from '../Press';
import { Txt } from '../Txt';
import { useBack } from '../useBack';

const K = content.walk;
// Walk is a calm sea green, Run is ember; each tracks what matters for it.
const KINDS = {
  walk: { accent: '#5CC8B4', soft: '#A6E6DA', stops: ['#A6E6DA', '#5CC8B4', '#2D9583'] as const, kcalPerKgKm: 0.5 },
  run: { accent: '#FF5B2E', soft: '#FF9A7A', stops: ['#FF9A7A', '#FF5B2E', '#C93A14'] as const, kcalPerKgKm: 1.0 },
};
type Kind = keyof typeof KINDS;
const Steps = NativeModules.StepCounter as undefined | { isAvailable: () => Promise<boolean>; isScreenOn?: () => Promise<boolean>; start: () => void; stop: () => void; trackStart?: (title: string, text: string) => void; trackStop?: () => void };
type Pt = { latitude: number; longitude: number };

// metres between two points
const metres = (a: Pt, b: Pt) => {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * r, dLon = (b.longitude - a.longitude) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const clock = (s: number) => { const m = Math.floor(s / 60), x = Math.floor(s % 60); return `${m}:${String(x).padStart(2, '0')}`; };

async function askPermissions() {
  if (Platform.OS !== 'android') return true;
  const want = [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION, PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION];
  if (Number(Platform.Version) >= 29) want.push(PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION);
  const got = await PermissionsAndroid.requestMultiple(want);
  return got[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === 'granted' || got[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === 'granted';
}

export function WalkScreen({ onClose, initial = 'walk' }: { onClose: () => void; initial?: 'walk' | 'run' }) {
  const insets = useSafeAreaInsets();
  const { setGym, toast, success, profile } = useStore();
  const [phase, setPhase] = useState<'idle' | 'run' | 'pause'>('idle');
  const [kind, setKind] = useState<Kind>(initial);
  const KD = KINDS[kind];
  const [route, setRoute] = useState<Pt[]>([]);
  const [dist, setDist] = useState(0); // metres
  const [steps, setSteps] = useState(0);
  const [secs, setSecs] = useState(0);
  const [here, setHere] = useState<Pt | null>(null);
  const routeRef = useRef<Pt[]>([]), firstGood = useRef(false), distRef = useRef(0), sensor = useRef(false), stepBase = useRef(0), stepNow = useRef(0), watch = useRef<number | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  // the street map (OpenFreeMap's dark style, free and keyless); if it can't load we fall back to the drawn route
  const [mapFailed, setMapFailed] = useState(false);
  const cam = useRef<any>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  // the clock counts from timestamps, so time keeps adding up while the screen is off
  const runFrom = useRef(0), runBase = useRef(0), secsRef = useRef(0);

  // step sensor events: steps since this stretch began, added to what came before a pause
  useEffect(() => {
    // ask through the app's own permission step, and use Google Play location when the phone has it
    Geolocation.setRNConfiguration({ skipPermissionRequests: true, authorizationLevel: 'whenInUse', locationProvider: 'auto' });
    const sub = DeviceEventEmitter.addListener('steps', (n: number) => { stepNow.current = n; setSteps(stepBase.current + n); });
    Steps?.isAvailable().then((ok) => { sensor.current = ok; }).catch(() => {});
    return () => { sub.remove(); stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = () => {
    if (watch.current !== null) Geolocation.clearWatch(watch.current);
    watch.current = null;
    Steps?.stop();
    Steps?.trackStop?.();
    if (tick.current) clearInterval(tick.current);
    tick.current = null;
  };

  const go = async () => {
    if (!(await askPermissions())) { toast(K.noLocation); return; }
    stepBase.current = steps; stepNow.current = 0;
    Steps?.start();
    Steps?.trackStart?.(kind === 'run' ? K.notifRun : K.notifWalk, K.notifText);
    runFrom.current = Date.now(); runBase.current = secsRef.current;
    const upd = () => { const v = runBase.current + Math.floor((Date.now() - runFrom.current) / 1000); secsRef.current = v; setSecs(v); };
    tick.current = setInterval(upd, 1000);
    // Show where you are straight away from a quick, rough fix (network or last known),
    // then follow precise GPS updates. Rough readings move the dot but don't add distance.
    const onFix = ({ coords }: { coords: { latitude: number; longitude: number; accuracy: number } }) => {
      const p = { latitude: coords.latitude, longitude: coords.longitude };
      const good = !coords.accuracy || coords.accuracy <= 35;
      setHere(p);
      cam.current?.easeTo?.({ center: [p.longitude, p.latitude], zoom: 16.5, duration: 800 });
      const r = routeRef.current, last = r[r.length - 1];
      if (!last) { routeRef.current = [p]; firstGood.current = good; } // the first fix starts the route, however rough
      else if (good) {
        if (!firstGood.current) { routeRef.current = [p]; firstGood.current = true; } // swap a rough start for the first precise one
        else {
          const m = metres(last, p);
          if (m < 3) return; // standing still
          distRef.current += m;
          setDist(distRef.current);
          if (!sensor.current) setSteps(Math.round(distRef.current / 0.76)); // no step sensor: estimate from distance
          routeRef.current = [...r, p];
        }
      } else return; // rough reading: move the dot only
      setRoute(routeRef.current);
    };
    Geolocation.getCurrentPosition(onFix, () => {}, { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 });
    watch.current = Geolocation.watchPosition(
      onFix,
      (e) => { if (e.code === 1) toast(K.noLocation); else if (e.code === 2) toast(K.noFix); },
      { enableHighAccuracy: true, distanceFilter: 0, interval: 3000, fastestInterval: 1000, maximumAge: 5000, timeout: 30000 },
    );
    setPhase('run');
  };
  const pause = () => {
    if (runFrom.current) { secsRef.current = runBase.current + Math.floor((Date.now() - runFrom.current) / 1000); setSecs(secsRef.current); runFrom.current = 0; }
    stop(); stepBase.current += stepNow.current; stepNow.current = 0; setPhase('pause');
  };
  // Leaving the app pauses the walk; turning the screen off doesn't. When the app goes to the background we
  // ask Android whether the screen is still on: on means you switched apps, off means the phone is in your pocket.
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const pauseRef = useRef(pause);
  pauseRef.current = pause;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active' && runFrom.current) { const v = runBase.current + Math.floor((Date.now() - runFrom.current) / 1000); secsRef.current = v; setSecs(v); }
      if (st !== 'background' || phaseRef.current !== 'run') return;
      setTimeout(() => {
        const check = Steps?.isScreenOn ? Steps.isScreenOn() : Promise.resolve(true);
        check.then((on) => { if (on && phaseRef.current === 'run') { pauseRef.current(); toast(K.pausedLeft); } }).catch(() => {});
      }, 1500); // give the screen time to finish turning off
    });
    return () => sub?.remove?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const finish = () => {
    stop();
    const n = steps, km = dist / 1000;
    if (n > 0) setGym((g) => { g.steps = { ...(g.steps || {}) }; g.steps[today()] = Math.min(100000, (g.steps[today()] || 0) + n); });
    // keep the walk so Calories can offer its burn (about 0.5 kcal per kg per km walked)
    if (km > 0.05 || n > 0) setGym((g) => { g.walks = [{ t: Date.now(), d: today(), km: Math.round(km * 100) / 100, sec: secs, steps: n, kcal: Math.round(KD.kcalPerKgKm * (profile.weightKg || 70) * km), kind }, ...(g.walks || [])].slice(0, 60); });
    onClose();
    if (n > 0 || km > 0.05) setTimeout(() => success(kind === 'run'
      ? { title: K.savedRunTitle, text: K.savedRunText(km.toFixed(2), clock(secs), km >= 0.05 ? clock(secs / km) : '–'), dismiss: true }
      : { title: K.savedTitle, text: K.savedText(fmtK(n), km.toFixed(2), clock(secs)), dismiss: true }), 300);
  };
  const leave = () => { if (phase === 'idle') { onClose(); return; } pause(); finish(); };
  useBack(leave);

  const km = dist / 1000;
  const pace = km >= 0.05 ? clock(secs / km) : '–';
  const kcal = Math.round(KD.kcalPerKgKm * (profile.weightKg || 70) * km);
  // Walk: steps big, then distance, time, calories. Run: distance big, then pace, time, calories.
  const big = kind === 'run' ? { label: K.distance, value: km.toFixed(2), unit: 'km' } : { label: K.steps, value: fmtK(steps), unit: '' };
  const small: [string, string, string][] = kind === 'run' ? [[K.pace, pace, '/km'], [K.time, clock(secs), ''], [K.kcal, String(kcal), 'kcal']] : [[K.distance, km.toFixed(2), 'km'], [K.time, clock(secs), ''], [K.kcal, String(kcal), 'kcal']];

  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, styles.wrap]}>
        {/* your path so far, drawn as a glowing green line on a dotted grid, scaled to fit */}
        <View style={styles.routeBox} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {mapFailed ? (
            <RouteArt pts={route} w={box.w} h={box.h} top={insets.top + 64} live={phase === 'run'} />
          ) : (
            <Map style={StyleSheet.absoluteFill} mapStyle={MAP_STYLE} onDidFailLoadingMap={() => setMapFailed(true)}
              logo={false} compass={false} attribution attributionPosition={{ bottom: 10, left: 12 }} tintColor="#A1A1AA" touchPitch={false}>
              <Camera ref={cam} initialViewState={{ center: here ? [here.longitude, here.latitude] : [78.96, 20.59], zoom: here ? 16.5 : 3.5 }} />
              {route.length > 1 ? (
                <GeoJSONSource id="walkRoute" data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route.map((p) => [p.longitude, p.latitude]) } }}>
                  <Layer id="walkGlow" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': KD.accent, 'line-width': 14, 'line-opacity': 0.22, 'line-blur': 4 }} />
                  <Layer id="walkLine" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': KD.soft, 'line-width': 4.5 }} />
                </GeoJSONSource>
              ) : null}
              {here ? (
                <GeoJSONSource id="walkHere" data={{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [here.longitude, here.latitude] } }}>
                  <Layer id="hereHalo" type="circle" paint={{ 'circle-radius': 16, 'circle-color': KD.accent, 'circle-opacity': phase === 'run' ? 0.22 : 0.12 }} />
                  <Layer id="hereDot" type="circle" paint={{ 'circle-radius': 7, 'circle-color': KD.accent, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2.5 }} />
                </GeoJSONSource>
              ) : null}
            </Map>
          )}
          {route.length < 2 && (mapFailed || !here) ? (
            <View pointerEvents="none" style={styles.routeHint}>
              <Footprints size={34} color={KD.accent + '88'} strokeWidth={1.8} />
              <Txt size={13.5} font="semibold" color="rgba(255,255,255,0.7)" center>{phase === 'idle' ? (kind === 'run' ? K.mapIdleRun : K.mapIdle) : here ? K.mapMove : K.mapFinding}</Txt>
            </View>
          ) : null}
          <Press onPress={leave} style={[styles.close, { top: insets.top + 10 }]} accessibilityLabel={K.close}><Icon name="close" size={20} width={2.4} /></Press>
        </View>

        {/* Walk / Run tabs (chosen before you start), the big number, then three stats */}
        <View style={[styles.panel, { paddingBottom: insets.bottom + 18 }]}>
          <View style={styles.kinds}>
            {(['walk', 'run'] as Kind[]).map((k) => {
              const on = kind === k, locked = phase !== 'idle' && !on;
              return (
                <Press key={k} disabled={phase !== 'idle'} onPress={() => setKind(k)} style={[styles.kind, on && { backgroundColor: KINDS[k].accent }, locked && { opacity: 0.35 }]} accessibilityRole="tab" accessibilityState={{ selected: on, disabled: phase !== 'idle' }} accessibilityLabel={k === 'run' ? K.tabRun : K.tabWalk}>
                  {k === 'run' ? <Zap size={16} color={on ? '#000000' : colors.fg} strokeWidth={2.2} /> : <Footprints size={16} color={on ? '#000000' : colors.fg} strokeWidth={2.2} />}
                  <Txt size={14} font="semibold" color={on ? '#000000' : colors.fg}>{k === 'run' ? K.tabRun : K.tabWalk}</Txt>
                </Press>
              );
            })}
          </View>
          <View style={styles.stepsRow}>
            <View style={[styles.stepsIc, { backgroundColor: KD.accent + '22', borderColor: KD.accent + '66' }]}>{kind === 'run' ? <Zap size={22} color={KD.accent} strokeWidth={2.2} /> : <Footprints size={22} color={KD.accent} strokeWidth={2.2} />}</View>
            <View style={{ flex: 1 }}>
              <Txt size={12} font="bold" color={colors.muted} style={{ letterSpacing: 1.2 }}>{big.label.toUpperCase()}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <Txt size={40} font="light" lh={1.1}>{big.value}</Txt>
                {big.unit ? <Txt size={15} color={colors.muted}>{big.unit}</Txt> : null}
              </View>
            </View>
            {phase === 'run' ? <View style={[styles.live, { backgroundColor: KD.accent + '22' }]}><View style={[styles.liveDot, { backgroundColor: KD.accent }]} /><Txt size={11} font="bold" color={KD.accent}>{K.live}</Txt></View> : null}
          </View>
          <View style={styles.stats}>
            {small.map(([l, v, u]) => (
              <View key={l} style={styles.stat}>
                <Obsidian />
                <Txt size={11} font="bold" color={colors.muted} style={{ letterSpacing: 1 }}>{l.toUpperCase()}</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                  <Txt size={20} font="head">{v}</Txt>
                  {u ? <Txt size={11.5} color={colors.muted}>{u}</Txt> : null}
                </View>
              </View>
            ))}
          </View>
          {phase === 'idle' ? (
            <Button label={kind === 'run' ? K.startRun : K.start} icon="play" size="lg" stops={KD.stops} ink="#000000" onPress={go} />
          ) : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label={phase === 'run' ? K.pause : K.resume} variant="secondary" size="lg" style={{ flex: 1 }} onPress={phase === 'run' ? pause : go} />
              <Button label={K.finish} size="lg" stops={KD.stops} ink="#000000" style={{ flex: 1.3 }} onPress={finish} />
            </View>
          )}
        </View>
      </View>
    </Portal>
  );
}

// OpenFreeMap's dark style: OpenStreetMap data, free, no key. Its credit (© OpenStreetMap) shows bottom left.
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/dark';

// Fits the GPS points into the box (north up, same scale both ways) and draws them.
function RouteArt({ pts, w, h, top, live }: { pts: Pt[]; w: number; h: number; top: number; live: boolean }) {
  if (!w || !h) return null;
  const pad = 36, lat0 = pts[0]?.latitude || 0, k = Math.cos((lat0 * Math.PI) / 180);
  const xy = pts.map((p) => [p.longitude * k * 111320, -p.latitude * 110540]);
  const xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const aw = w - pad * 2, ah = h - top - pad; // room for the route below the close button
  const span = Math.max(maxX - minX, maxY - minY, 60); // at least 60 m across, so a short walk isn't blown up
  const sc = Math.min(aw, ah) / span;
  const ox = pad + (aw - (maxX - minX) * sc) / 2, oy = top + (ah - (maxY - minY) * sc) / 2;
  const line = xy.map(([x, y]) => `${(ox + (x - minX) * sc).toFixed(1)},${(oy + (y - minY) * sc).toFixed(1)}`).join(' ');
  const first = line.split(' ')[0]?.split(',').map(Number), last = line.split(' ').pop()?.split(',').map(Number);
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <Pattern id="dots" width={22} height={22} patternUnits="userSpaceOnUse">
          <Circle cx={11} cy={11} r={1.1} fill="rgba(255,255,255,0.09)" />
        </Pattern>
      </Defs>
      <Rect width={w} height={h} fill="url(#dots)" />
      {pts.length > 1 ? (
        <>
          <Polyline points={line} fill="none" stroke="rgba(52,211,153,0.16)" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
          <Polyline points={line} fill="none" stroke="rgba(52,211,153,0.35)" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
          <Polyline points={line} fill="none" stroke="#6EE7B7" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          {first ? <Circle cx={first[0]} cy={first[1]} r={6} fill="#000" stroke="#6EE7B7" strokeWidth={2.5} /> : null}
        </>
      ) : null}
      {last && pts.length ? (
        <>
          {live ? <Circle cx={last[0]} cy={last[1]} r={14} fill="rgba(52,211,153,0.22)" /> : null}
          <Circle cx={last[0]} cy={last[1]} r={7} fill="#34D399" stroke="#FFFFFF" strokeWidth={2.5} />
        </>
      ) : null}
    </Svg>
  );
}

const styles = StyleSheet.create({
  kinds: { flexDirection: 'row', gap: 8, padding: 4, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.06)' },
  kind: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 42, borderRadius: 20 },
  wrap: { zIndex: 60, elevation: 60, backgroundColor: '#000000' },
  routeBox: { flex: 1, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28, backgroundColor: '#0A0A0C', borderWidth: 1, borderTopWidth: 0, borderColor: 'rgba(255,255,255,0.06)' },
  routeHint: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 40 },
  close: { position: 'absolute', left: 16, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.7)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  panel: { gap: 16, paddingTop: 20, paddingHorizontal: 20 },
  stepsRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepsIc: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(52,211,153,0.14)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.4)' },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 26, paddingHorizontal: 10, borderRadius: 99, backgroundColor: 'rgba(52,211,153,0.12)' },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#34D399' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, gap: 4, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 18, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
});
