import React, { ReactNode, useCallback, useEffect, useRef } from 'react';
import { Animated, Easing, Keyboard, PanResponder, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Reanimated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../constants/theme';
import { Icon } from './Icon';
import { Portal } from './Portal';
import { Press } from './Press';
import { Label, Txt } from './Txt';
import { useBack } from './useBack';

const rise = Easing.bezier(0.2, 0.9, 0.3, 1);

type Props = {
  onClose: () => void;
  title?: string;
  eyebrow?: string;
  sub?: string; // a line under the title
  icon?: ReactNode; // shown in a rounded square before the title
  // Content. As a function it gets `close`, which plays the closing animation first.
  children: ReactNode | ((close: () => void) => ReactNode);
  footer?: ReactNode | ((close: () => void) => ReactNode); // pinned under the scrolling part, above the keyboard
  tall?: boolean; // fill most of the screen even with little content
  dismissable?: boolean;
  closeRef?: React.MutableRefObject<(() => void) | null>;
  fixed?: boolean; // the middle doesn't scroll; the content lays out its own scrolling areas (tall sheets)
  lockScroll?: boolean; // stop the middle scrolling (while something inside is being dragged)
};

// The one bottom sheet used everywhere. It rises from the bottom; when the keyboard opens the whole sheet
// sits on top of it and shrinks to the space left (header and footer stay put, the middle scrolls), so
// nothing is pushed off screen. Keyboard height comes from react-native-keyboard-controller.
export function Sheet({ onClose, title, eyebrow, sub, icon, children, footer, tall, dismissable = true, closeRef, lockScroll, fixed }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const y = useRef(new Animated.Value(height)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);
  const kb = useReanimatedKeyboardAnimation(); // kb.height: 0 down to -keyboard height
  const dock = useAnimatedStyle(() => ({ paddingBottom: Math.max(0, -kb.height.value - insets.bottom) }));

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    Keyboard.dismiss();
    Animated.parallel([
      Animated.timing(y, { toValue: height, duration: 220, easing: Easing.in(Easing.ease), useNativeDriver: true }),
      Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => onClose());
  }, [fade, height, onClose, y]);
  if (closeRef) closeRef.current = close;
  const closeNow = useRef(close);
  closeNow.current = close;

  useBack(() => (dismissable ? close() : undefined));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(y, { toValue: 0, duration: 320, easing: rise, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [fade, y]);

  const pull = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (dismissable && (g.dy > 90 || g.vy > 0.8)) closeNow.current();
      else Animated.timing(y, { toValue: 0, duration: 200, easing: rise, useNativeDriver: true }).start();
    },
  })).current;

  const body = typeof children === 'function' ? children(close) : children;
  const foot = typeof footer === 'function' ? footer(close) : footer;

  return (
    <Portal>
      <View style={[StyleSheet.absoluteFill, styles.cover]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.veil, opacity: fade }]}>
          <Pressable style={styles.fill} onPress={dismissable ? close : undefined} accessibilityLabel="Close" />
        </Animated.View>
        <Reanimated.View style={[styles.dock, { top: insets.top + 10 }, dock]} pointerEvents="box-none">
          <Animated.View style={[styles.sheet, tall && { height: height * 0.88 }, { paddingBottom: foot ? 0 : insets.bottom, transform: [{ translateY: y }] }]}>
            <View {...pull.panHandlers} style={styles.handle}>
              <View style={styles.grab} />
              {title || eyebrow ? (
                <View style={styles.head}>
                  {icon ? <View style={styles.headIc}>{icon}</View> : null}
                  <View style={styles.headTxt}>
                    {eyebrow ? <Label color={colors.accentSoft}>{eyebrow}</Label> : null}
                    {title ? <Txt size={21} lh={1.2} font="display" spacing={-0.02} numberOfLines={2}>{title}</Txt> : null}
                    {sub ? <Txt size={13.5} color={colors.muted} numberOfLines={2} style={{ marginTop: 3 }}>{sub}</Txt> : null}
                  </View>
                  {dismissable ? (
                    <Press onPress={close} style={styles.x} accessibilityLabel="Close">
                      <Icon name="close" size={18} color={colors.fg} />
                    </Press>
                  ) : null}
                </View>
              ) : null}
            </View>
            {fixed ? <View style={[styles.grow, styles.innerFixed]}>{body}</View> : <ScrollView
              keyboardShouldPersistTaps="handled"
              scrollEnabled={!lockScroll}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              style={tall ? styles.grow : styles.shrink}
              contentContainerStyle={styles.inner}
            >
              {body}
            </ScrollView>}
            {foot ? <View style={[styles.foot, { paddingBottom: 14 + insets.bottom }]}>{foot}</View> : null}
          </Animated.View>
        </Reanimated.View>
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  headIc: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(61,220,107,0.14)', marginRight: 12, alignSelf: 'center' },
  cover: { zIndex: 50, elevation: 50 },
  fill: { flex: 1 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  sheet: {
    flexShrink: 1, backgroundColor: colors.sheet, borderTopLeftRadius: 30, borderTopRightRadius: 30,
    borderWidth: 1, borderBottomWidth: 0, borderColor: colors.lineHi, boxShadow: '0px -20px 50px rgba(0,0,0,0.6)',
  },
  grow: { flex: 1 },
  shrink: { flexGrow: 0, flexShrink: 1 },
  handle: { paddingTop: 10, paddingHorizontal: 20, paddingBottom: 6, gap: 12 },
  grab: { width: 40, height: 4, borderRadius: 99, alignSelf: 'center', backgroundColor: colors.lineHi },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 4 },
  headTxt: { flex: 1, gap: 4 },
  x: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  inner: { gap: 16, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 },
  innerFixed: { gap: 12, paddingHorizontal: 16, paddingTop: 8, minHeight: 0 },
  foot: { paddingHorizontal: 20, paddingTop: 12, gap: 10, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.sheet },
});
