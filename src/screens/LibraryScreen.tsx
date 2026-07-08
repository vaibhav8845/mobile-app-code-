import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {COLORS} from '../constants/theme';

const LibraryScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Library (placeholder)</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background},
  text: {color: COLORS.textPrimary, fontWeight: '600'},
});

export default LibraryScreen;
