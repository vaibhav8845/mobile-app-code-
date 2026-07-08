import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { INTERN_UI } from '../../constants/ui.constants';

export default function InternLoadingOverlay(): React.ReactElement {
  return (
    <View style={styles.container}>
      <View style={styles.overlay} />
      <ActivityIndicator size="large" color={INTERN_UI.COLORS.PRIMARY} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  loader: { zIndex: 1001 },
});
