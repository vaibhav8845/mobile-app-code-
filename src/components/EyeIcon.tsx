import React from 'react';
import {View, StyleSheet} from 'react-native';
import {COLORS} from '../constants/theme';

interface EyeIconProps {
  visible?: boolean;
  size?: number;
  color?: string;
}

const EyeIcon: React.FC<EyeIconProps> = ({
  visible = true,
  size = 20,
  color = COLORS.textSecondary,
}) => {
  if (!visible) {
    // Eye slash (hidden)
    return (
      <View style={[styles.container, {width: size, height: size}]}>
        <View
          style={[
            styles.eye,
            {
              width: size,
              height: size * 0.6,
              borderRadius: size / 2,
              borderWidth: 1.5,
              borderColor: color,
            },
          ]}>
          <View
            style={[
              styles.pupil,
              {
                width: size * 0.35,
                height: size * 0.35,
                borderRadius: size * 0.35,
                backgroundColor: color,
              },
            ]}
          />
        </View>
        <View
          style={[
            styles.slash,
            {
              width: size * 1.2,
              height: 1.5,
              backgroundColor: color,
              transform: [{rotate: '45deg'}],
            },
          ]}
        />
      </View>
    );
  }

  // Eye (visible)
  return (
    <View style={[styles.container, {width: size, height: size}]}>
      <View
        style={[
          styles.eye,
          {
            width: size,
            height: size * 0.6,
            borderRadius: size / 2,
            borderWidth: 1.5,
            borderColor: color,
          },
        ]}>
        <View
          style={[
            styles.pupil,
            {
              width: size * 0.35,
              height: size * 0.35,
              borderRadius: size * 0.35,
              backgroundColor: color,
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  eye: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pupil: {},
  slash: {
    position: 'absolute',
  },
});

export default EyeIcon;
