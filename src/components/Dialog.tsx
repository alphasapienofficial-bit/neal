// A centred modal card. Tap outside or press back to close.
import React, { ReactNode, useEffect, useRef } from 'react';
import { Animated, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { colors, th } from '../constants/theme';
import { Icon } from './Icon';
import { Portal } from './Portal';
import { Press } from './Press';
import { Label, Txt } from './Txt';
import { useBack } from './useBack';

export function Dialog({ onClose, title, eyebrow, children }: { onClose: () => void; title?: string; eyebrow?: string; children: ReactNode }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(t, { toValue: 1, duration: 200, useNativeDriver: true }).start(); }, [t]);
  const close = () => { Keyboard.dismiss(); Animated.timing(t, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => onClose()); };
  useBack(close);
  return (
    <Portal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { opacity: t }]}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.veil }]} onPress={close} accessibilityLabel="Close" />
        <KeyboardAvoidingView behavior="padding" style={styles.kav} pointerEvents="box-none">
          <Animated.View style={[styles.card, { transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }]}>
            <View style={styles.head}>
              <View style={{ flex: 1, gap: 2 }}>
                {eyebrow ? <Label color={colors.accentSoft}>{eyebrow}</Label> : null}
                {title ? <Txt size={22} font="display">{title}</Txt> : null}
              </View>
              <Press onPress={close} style={styles.x} accessibilityLabel="Close"><Icon name="close" size={16} /></Press>
            </View>
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  wrap: { zIndex: 60, elevation: 60 },
  kav: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 420, gap: 16, padding: 20, borderRadius: 30, backgroundColor: th('#0C0B12'), borderWidth: 1, borderColor: th('rgba(165,139,255,0.25)'), boxShadow: th('0px 30px 80px rgba(0,0,0,0.9)') },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  x: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surf2, borderWidth: 1, borderColor: colors.line },
});
