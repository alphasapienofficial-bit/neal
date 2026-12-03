import React, { ReactNode, useCallback, useEffect, useRef } from 'react';
import { Animated, Easing, Keyboard, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAvoidingView, KeyboardAwareScrollView } from 'react-native-keyboard-controller';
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
  // Content. As a function it gets `close`, which plays the closing animation first.
  children: ReactNode | ((close: () => void) => ReactNode);
  footer?: ReactNode | ((close: () => void) => ReactNode); // pinned under the scrolling part, above the keyboard
  tall?: boolean; // fill most of the screen even with little content
  dismissable?: boolean;
  closeRef?: React.MutableRefObject<(() => void) | null>;
};

// A sheet that rises from the bottom. Its content scrolls and keeps the focused input above the
// keyboard (react-native-keyboard-controller); the whole sheet lifts with the keyboard.
export function Sheet({ onClose, title, eyebrow, children, footer, tall, dismissable = true, closeRef }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const y = useRef(new Animated.Value(height)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);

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
        <KeyboardAvoidingView behavior="padding" style={styles.kav} pointerEvents="box-none">
          <Animated.View style={[styles.sheet, tall && { height: '88%' }, { paddingBottom: foot ? 0 : insets.bottom, transform: [{ translateY: y }] }]}>
            <View {...pull.panHandlers} style={styles.handle}>
              <View style={styles.grab} />
              {title || eyebrow ? (
                <View style={styles.head}>
                  <View style={styles.headTxt}>
                    {eyebrow ? <Label color={colors.accentSoft}>{eyebrow}</Label> : null}
                    {title ? <Txt size={21} lh={1.2} font="display" spacing={-0.02} numberOfLines={2}>{title}</Txt> : null}
                  </View>
                  {dismissable ? (
                    <Press onPress={close} style={styles.x} accessibilityLabel="Close">
                      <Icon name="close" size={18} color={colors.fg} />
                    </Press>
                  ) : null}
                </View>
              ) : null}
            </View>
            <KeyboardAwareScrollView
              bottomOffset={24}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              style={tall ? styles.grow : undefined}
              contentContainerStyle={styles.inner}
            >
              {body}
            </KeyboardAwareScrollView>
            {foot ? <View style={[styles.foot, { paddingBottom: 14 + insets.bottom }]}>{foot}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  cover: { zIndex: 50, elevation: 50 },
  fill: { flex: 1 },
  kav: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '92%', backgroundColor: colors.sheet, borderTopLeftRadius: 30, borderTopRightRadius: 30,
    borderWidth: 1, borderBottomWidth: 0, borderColor: colors.lineHi, boxShadow: '0px -20px 50px rgba(0,0,0,0.6)',
  },
  grow: { flexGrow: 1 },
  handle: { paddingTop: 10, paddingHorizontal: 20, paddingBottom: 6, gap: 12 },
  grab: { width: 40, height: 4, borderRadius: 99, alignSelf: 'center', backgroundColor: colors.lineHi },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 4 },
  headTxt: { flex: 1, gap: 4 },
  x: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
  inner: { gap: 16, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 },
  foot: { paddingHorizontal: 20, paddingTop: 12, gap: 10, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.sheet },
});
