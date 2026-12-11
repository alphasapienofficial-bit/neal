// If a screen crashes while drawing, show a calm message with a Try again button instead of a blank app.
// Saved data is not touched.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { content } from '../constants/content';
import { colors } from '../constants/theme';
import { Press } from './Press';
import { Txt } from './Txt';

type State = { error: Error | null; n: number };

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null, n: 0 };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.warn('Revybe crashed while drawing:', error?.message); }
  render() {
    if (!this.state.error) return <React.Fragment key={this.state.n}>{this.props.children}</React.Fragment>;
    return (
      <View style={styles.wrap}>
        <Txt size={24} font="head" center>{content.crash.title}</Txt>
        <Txt size={14.5} color={colors.muted} center>{content.crash.text}</Txt>
        <Press onPress={() => this.setState((s) => ({ error: null, n: s.n + 1 }))} to={0.95} style={styles.btn} accessibilityLabel={content.crash.retry}>
          <Txt size={15} font="bold" color="#000000">{content.crash.retry}</Txt>
        </Press>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 32, backgroundColor: '#000000' },
  btn: { marginTop: 8, height: 50, paddingHorizontal: 28, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F5F7' },
});
