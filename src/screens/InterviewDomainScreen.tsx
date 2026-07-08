import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator} from 'react-native';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {RootStackParamList, Category} from '../types';
import {apiService} from '../services/api';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'InterviewDomain'>;
type RouteProps = RouteProp<RootStackParamList, 'InterviewDomain'>;

// Static images for categories
const CATEGORY_IMAGES: Record<string, any> = {
  'Information Technology': require('../assets/information-technologyy.png'),
  'Others': require('../assets/other.png'),
};

export const DOMAIN_OPTIONS = [
  { name: 'Information Technology', target: 'InterviewCategory' },
  { name: 'Others', target: 'DomainOtherForm' },
];

const InterviewDomainScreen = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const fromCustom = route.params?.fromCustom ?? false;
  const insets = useSafeAreaInsets();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await apiService.fetchCategories();
      setCategories(data);
    } catch (error) {
      // Show fallback categories
      setCategories([
        { id: 7, name: 'Information Technology' },
        { id: 8, name: 'Others' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#D0531B" />
        <Text style={styles.loadingText}>Loading categories...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{paddingBottom: SPACING.xl}}>
      <View style={[styles.header, {paddingTop: insets.top + SPACING.sm}]}>        
        <Text style={styles.title}>Domain / Industry</Text>
      </View>
      <View style={styles.row}>
        {categories.map((category, i) => {
          const isPrimary = category.name === 'Information Technology';
          const image = CATEGORY_IMAGES[category.name] || CATEGORY_IMAGES['Others'];
          
          return (
            <TouchableOpacity
              key={category.id}
              style={[styles.card, isPrimary ? styles.primaryCard : styles.secondaryCard]}
              onPress={() => {
                
                // If we came from custom interview flow, both cards should go to DomainOtherForm
                if (fromCustom) {
                  navigation.navigate('DomainOtherForm');
                  return;
                }

                // Navigate to category screen with category ID
                navigation.navigate('InterviewCategory', {
                  domain: category.name,
                  categoryId: category.id,
                });
              }}
            >
              <Image source={image} style={styles.icon} />
              <Text style={styles.cardTitle}>{category.name}</Text>
              <Text style={styles.cardText}>
                {isPrimary 
                  ? 'Skill assessment, customized questions, real-time feedback.'
                  : 'Templates, export options and online storage.'}
              </Text>
              <View style={isPrimary ? styles.cta : styles.ctaDark}>
                <Text style={isPrimary ? styles.ctaText : styles.ctaTextDark}>Click Here</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.backgroundGray},
  centerContent: {justifyContent: 'center', alignItems: 'center'},
  loadingText: {marginTop: SPACING.md, fontSize: FONT_SIZES.md, color: COLORS.textSecondary},
  header: {alignItems: 'center', paddingVertical: SPACING.md},
  title: {fontSize: FONT_SIZES.xxl, fontWeight: '700'},
  row: {margin: SPACING.md},
  card: {borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md, backgroundColor: COLORS.background},
  primaryCard: {borderColor: '#F97316', borderWidth: 1},
  secondaryCard: {borderColor: '#E5E7EB', borderWidth: 1},
  icon: {width: 64, height: 64, marginBottom: SPACING.md},
  cardTitle: {fontSize: FONT_SIZES.lg, fontWeight: '700', color: '#D0531B', marginBottom: SPACING.xs},
  cardText: {color: COLORS.textSecondary, marginBottom: SPACING.md},
  cta: {backgroundColor: '#D0531B', padding: SPACING.sm, borderRadius: BORDER_RADIUS.full, alignSelf: 'flex-start'},
  ctaText: {color: COLORS.textWhite, fontWeight: '600'},
  ctaDark: {backgroundColor: '#374151', padding: SPACING.sm, borderRadius: BORDER_RADIUS.full, alignSelf: 'flex-start'},
  ctaTextDark: {color: COLORS.textWhite, fontWeight: '600'},
});

export default InterviewDomainScreen;
