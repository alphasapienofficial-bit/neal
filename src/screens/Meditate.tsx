// Meditate: a quiet timer. Pick a length and press Start; the ring then counts down, and while it runs you can pause,
// add a minute or end. A session of a minute or more is saved to the calm log.
import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Flower2 } from 'lucide-react-native';
import { LastLine, SlideTabs, StageRow, StartOrb, StartPanel, StartStage, startOrbSize, useStartFlow } from '../components/StartFlow';
import { BigButton, Controls, Field, FormCard, Ring, useCountdown } from '../components/TimerKit';
import { chosenMins, TimeChoice } from '../components/TimeChoice';
import { Txt } from '../components/Txt';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { calmStreak, lastCalm, useSaveCalm } from '../helpers/calm';
import { fmtClock, shortDate, today } from '../helpers/dates';
import { useStore } from '../store';
import { Tab } from '../constants/types';

// the sliding tabs under the orb, shared with Breathe
export const CALM_TABS: { id: Tab; label: string }[] = [{ id: 'meditate', label: content.calmTabs.meditate }, { id: 'breathe', label: content.calmTabs.breathe }];

const T = content.meditate;
export const INDIGO = ['#C7D2FE', '#818CF8', '#6366F1'] as const;
export const ON_INDIGO = '#0B0B2E';
const ACCENT = '#A5B4FC';

export function MeditateScreen({ play, bottom, visible, onTab }: { play: number; bottom: number; visible: boolean; onTab: (t: Tab) => void }) {
  const { calm, pro, openPro } = useStore();
  const save = useSaveCalm('meditate');
  const timer = useCountdown(save);
  const [mins, setMins] = useState(10);
  const [custom, setCustom] = useState<string | null>(null);
  // Free: 5 minutes only; 10, 25 and your own length are Pro
  useEffect(() => { if (!pro) { setMins(5); setCustom(null); } }, [pro]);
  const chosen = chosenMins(mins, custom, 180);
  const { width, height } = useWindowDimensions();

  const flow = useStartFlow();
  const last = lastCalm(calm, 'meditate');
  const orbSize = startOrbSize(width, height);
  const start = () => { if (chosen) { flow.done(); timer.start(chosen * 60); } };
  const toggle = () => (timer.running ? timer.pause() : timer.resume());
  // the nav's play button
  useEffect(() => { if (play) (timer.started ? toggle() : flow.open()); }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={styles.screen}>
      {timer.started ? (
        <StartStage
          size={orbSize}
          bottom={bottom}
          object={
            <Ring size={orbSize} frac={timer.remain / timer.total} stops={INDIGO}>
              <Flower2 size={22} color={ACCENT} />
              <Txt size={44} font="display" color="#FFFFFF">{fmtClock(timer.remain)}</Txt>
              <Txt size={13} color={colors.muted}>{timer.running ? T.letGo : T.paused}</Txt>
            </Ring>
          }
          below={
            <Controls
              running={timer.running}
              onStop={timer.stop}
              onToggle={toggle}
              stops={INDIGO}
              text={ON_INDIGO}
              extra={{ label: T.plusMin, caption: '+1', onPress: timer.addMinute }}
              labels={{ stop: T.end, pause: T.pause, resume: T.resume }}
            />
          }
        />
      ) : (
        <StartStage
          size={orbSize}
          bottom={bottom}
          object={<StartOrb size={orbSize} flip={flow.flip} title={content.fab.startMeditate} sub={content.workout.tap} onPress={flow.open} stops={INDIGO} />}
          below={
            <>
              <StageRow><SlideTabs items={CALM_TABS} active="meditate" visible={visible} onTab={onTab} /></StageRow>
              <LastLine text={last ? content.lastLine.meditate(last.m, shortDate(last.d)) : content.lastLine.noMeditate} />
            </>
          }
        />
      )}
      {flow.shown ? (
        <StartPanel flip={flow.flip} onClose={flow.close} eyebrow={content.fab.startMeditate} title={T.askSit}>
          <FormCard>
            <Field label={content.form.duration} hint={T.statLine(calm[today()]?.min || 0, calmStreak(calm))}>
              <TimeChoice mins={mins} custom={custom} onMins={setMins} onCustom={setCustom} on={ACCENT} onText={ON_INDIGO} customLabel={T.custom} customPh={T.customPh} free={pro ? undefined : 5} onLocked={(id) => openPro(T.proWhy(id, 'meditation'))} />
            </Field>
            <BigButton label={T.start} onPress={start} stops={INDIGO} text={ON_INDIGO} disabled={!chosen} />
          </FormCard>
        </StartPanel>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
