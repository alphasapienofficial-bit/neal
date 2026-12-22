// Go for a walk: a full screen with the map on top and steps, distance, pace and time below.
// Start walking asks for location and activity permission, then follows you on the map with GPS
// (distance and pace) and counts steps with the phone's own step sensor. Finish adds the steps to today.
import Geolocation from '@react-native-community/geolocation';
import { Footprints } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { DeviceEventEmitter, NativeModules, PermissionsAndroid, Platform, StyleSheet, View } from 'react-native';
import MapView, { Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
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
const GREEN = ['#6EE7B7', '#10B981', '#047857'] as const;
const Steps = NativeModules.StepCounter as undefined | { isAvailable: () => Promise<boolean>; start: () => void; stop: () => void };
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

export function WalkScreen({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { setGym, toast, success } = useStore();
  const [phase, setPhase] = useState<'idle' | 'run' | 'pause'>('idle');
  const [route, setRoute] = useState<Pt[]>([]);
  const [dist, setDist] = useState(0); // metres
  const [steps, setSteps] = useState(0);
  const [secs, setSecs] = useState(0);
  const [here, setHere] = useState<Pt | null>(null);
  const distRef = useRef(0), sensor = useRef(false), stepBase = useRef(0), stepNow = useRef(0), watch = useRef<number | null>(null), map = useRef<MapView>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  // step sensor events: steps since this stretch began, added to what came before a pause
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('steps', (n: number) => { stepNow.current = n; setSteps(stepBase.current + n); });
    Steps?.isAvailable().then((ok) => { sensor.current = ok; }).catch(() => {});
    return () => { sub.remove(); stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = () => {
    if (watch.current !== null) Geolocation.clearWatch(watch.current);
    watch.current = null;
    Steps?.stop();
    if (tick.current) clearInterval(tick.current);
    tick.current = null;
  };

  const go = async () => {
    if (!(await askPermissions())) { toast(K.noLocation); return; }
    stepBase.current = steps; stepNow.current = 0;
    Steps?.start();
    tick.current = setInterval(() => setSecs((s) => s + 1), 1000);
    watch.current = Geolocation.watchPosition(
      ({ coords }) => {
        if (coords.accuracy && coords.accuracy > 30) return; // skip rough fixes
        const p = { latitude: coords.latitude, longitude: coords.longitude };
        setHere(p);
        setRoute((r) => {
          const last = r[r.length - 1];
          if (last) {
            const m = metres(last, p);
            if (m < 3) return r; // standing still
            distRef.current += m;
            setDist(distRef.current);
            if (!sensor.current) setSteps(Math.round(distRef.current / 0.76)); // no step sensor: estimate from distance
          }
          return [...r, p];
        });
        map.current?.animateCamera({ center: p, zoom: 17 }, { duration: 600 });
      },
      () => toast(K.noFix),
      { enableHighAccuracy: true, distanceFilter: 3, interval: 3000, fastestInterval: 2000 },
    );
    setPhase('run');
  };
  const pause = () => { stop(); stepBase.current += stepNow.current; stepNow.current = 0; setPhase('pause'); };
  const finish = () => {
    stop();
    const n = steps, km = dist / 1000;
    if (n > 0) setGym((g) => { g.steps = { ...(g.steps || {}) }; g.steps[today()] = Math.min(100000, (g.steps[today()] || 0) + n); });
    onClose();
    if (n > 0 || km > 0.05) setTimeout(() => success({ title: K.savedTitle, text: K.savedText(fmtK(n), km.toFixed(2), clock(secs)), dismiss: true }), 300);
  };
  const leave = () => { if (phase === 'idle') { onClose(); return; } pause(); finish(); };
  useBack(leave);

  const km = dist / 1000;
  const pace = km >= 0.05 ? clock(secs / km) : '–';

  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, styles.wrap]}>
        {/* the map, dark, with your route in green */}
        <View style={styles.mapBox}>
          <MapView ref={map} provider={PROVIDER_GOOGLE} style={StyleSheet.absoluteFill} customMapStyle={DARK_MAP}
            showsUserLocation showsMyLocationButton={false} toolbarEnabled={false}
            initialRegion={{ latitude: 20.59, longitude: 78.96, latitudeDelta: 30, longitudeDelta: 30 }}>
            {route.length > 1 ? <Polyline coordinates={route} strokeColor="#34D399" strokeWidth={5} /> : null}
          </MapView>
          {!here ? (
            <View pointerEvents="none" style={styles.mapHint}>
              <Txt size={13} font="semibold" color="rgba(255,255,255,0.8)">{phase === 'idle' ? K.mapIdle : K.mapFinding}</Txt>
            </View>
          ) : null}
          <Press onPress={leave} style={[styles.close, { top: insets.top + 10 }]} accessibilityLabel={K.close}><Icon name="close" size={20} width={2.4} /></Press>
        </View>

        {/* steps big, then distance, pace and time */}
        <View style={[styles.panel, { paddingBottom: insets.bottom + 18 }]}>
          <View style={styles.stepsRow}>
            <View style={styles.stepsIc}><Footprints size={22} color="#34D399" strokeWidth={2.2} /></View>
            <View style={{ flex: 1 }}>
              <Txt size={12} font="bold" color={colors.muted} style={{ letterSpacing: 1.2 }}>{K.steps.toUpperCase()}</Txt>
              <Txt size={40} font="head" lh={1.1}>{fmtK(steps)}</Txt>
            </View>
            {phase === 'run' ? <View style={styles.live}><View style={styles.liveDot} /><Txt size={11} font="bold" color="#34D399">{K.live}</Txt></View> : null}
          </View>
          <View style={styles.stats}>
            {[[K.distance, km.toFixed(2), 'km'], [K.pace, pace, '/km'], [K.time, clock(secs), '']].map(([l, v, u]) => (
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
            <Button label={K.start} icon="play" size="lg" stops={GREEN} onPress={go} />
          ) : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label={phase === 'run' ? K.pause : K.resume} variant="secondary" size="lg" style={{ flex: 1 }} onPress={phase === 'run' ? pause : go} />
              <Button label={K.finish} size="lg" stops={GREEN} style={{ flex: 1.3 }} onPress={finish} />
            </View>
          )}
        </View>
      </View>
    </Portal>
  );
}

// Google's dark map style, close to the app's black
const DARK_MAP = [
  { elementType: 'geometry', stylers: [{ color: '#121214' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8A8A93' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#121214' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2A2A2F' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1C1C20' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3A3A40' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0B1A24' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

const styles = StyleSheet.create({
  wrap: { zIndex: 60, elevation: 60, backgroundColor: '#000000' },
  mapBox: { flex: 1, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28, backgroundColor: '#121214' },
  mapHint: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  close: { position: 'absolute', left: 16, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.7)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  panel: { gap: 16, paddingTop: 20, paddingHorizontal: 20 },
  stepsRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepsIc: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(52,211,153,0.14)', borderWidth: 1, borderColor: 'rgba(52,211,153,0.4)' },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 26, paddingHorizontal: 10, borderRadius: 99, backgroundColor: 'rgba(52,211,153,0.12)' },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#34D399' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, gap: 4, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 18, overflow: 'hidden', backgroundColor: '#0B0B0D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
});
