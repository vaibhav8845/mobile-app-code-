import React from 'react';
import {StyleProp, StyleSheet, TouchableOpacity, ViewStyle} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import {BORDER_RADIUS, COLORS} from '../constants/theme';

type BackButtonProps = {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

const BackButton: React.FC<BackButtonProps> = ({onPress, style}) => {
  const navigation = useNavigation<any>();

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }

    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.navigate('MainTabs', {screen: 'Dashboard'});
  };

  return (
    <TouchableOpacity
      style={[styles.button, style]}
      onPress={handlePress}
      activeOpacity={0.75}
      hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
      <Icon name="arrow-back" size={24} color={COLORS.primary} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default BackButton;
