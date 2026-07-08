import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ScrollView, Image} from 'react-native';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS} from '../constants/theme';
import {RootStackParamList} from '../types';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'InterviewLevel'>;
type RouteProps = RouteProp<RootStackParamList, 'InterviewLevel'>;

const InterviewLevelScreen = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const insets = useSafeAreaInsets();

  const {categoryId, subcategoryId, selectedTechnologies, selectedTechnologyIds} = route.params;

  const levels = [
    {
      title: 'Basic',
      description: "I'm ready to start my journey and learn the essentials.",
      image: require('../assets/basic_level.png'),
    },
    {
      title: 'Intermediate',
      description: 'I have experience and am eager to advance my skills.',
      image: require('../assets/intermediate_level.png'),
    },
    {
      title: 'Expert',
      description: "I'm a pro, prepared to tackle advanced challenges.",
      image: require('../assets/expert_level.png'),
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{paddingBottom: SPACING.xl}}>
      <View style={[styles.header, {paddingTop: insets.top + SPACING.sm}]}>        
        <Text style={styles.title}>Level</Text>
      </View>
      <View style={styles.row}>
        {levels.map((l, i) => (
          <TouchableOpacity 
            key={i} 
            style={styles.levelCard} 
            onPress={() => {
              navigation.navigate('InterviewInstructions', {
                categoryId,
                subcategoryId,
                selectedTechnologies,
                selectedTechnologyIds,
                level: l.title,
              });
            }}
          >
            <View style={styles.iconWrap}>
              <Image source={l.image} style={styles.levelImage} resizeMode="contain" />
            </View>
            <Text style={styles.levelTitle}>{l.title}</Text>
            <Text style={styles.levelDesc}>{l.description}</Text>
            <View style={styles.levelCTA}><Text style={{color: COLORS.textWhite}}>Click Here</Text></View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.backgroundGray},
  header: {alignItems: 'center', paddingVertical: SPACING.md, marginBottom: 30},
  title: {fontSize: FONT_SIZES.xxl, fontWeight: '700'},
  row: {margin: SPACING.md},
  levelCard: {backgroundColor: COLORS.background, borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, marginBottom: 70, alignItems: 'center', paddingTop: SPACING.xl, ...SHADOWS.small},
  levelTitle: {fontSize: FONT_SIZES.lg, fontWeight: '700', marginBottom: SPACING.sm},
  levelCTA: {backgroundColor: '#991B1E', padding: SPACING.sm, borderRadius: BORDER_RADIUS.full},
  iconWrap: {position: 'absolute', top: -36, width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background, borderWidth: 2, borderColor: COLORS.divider, ...SHADOWS.small},
  levelImage: {width: 48, height: 48},
  levelDesc: {textAlign: 'center', color: COLORS.textSecondary, marginBottom: SPACING.sm, marginTop: SPACING.sm},
});

export default InterviewLevelScreen;
