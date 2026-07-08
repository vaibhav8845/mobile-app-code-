import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator} from 'react-native';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS} from '../constants/theme';
import {RootStackParamList, Subcategory} from '../types';
import {apiService} from '../services/api';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'InterviewCategory'>;
type RouteProps = RouteProp<RootStackParamList, 'InterviewCategory'>;

const InterviewCategoryScreen = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const insets = useSafeAreaInsets();

  const {domain, categoryId} = route.params || {};
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (categoryId) {
      fetchSubcategories();
    } else {
      // Fallback to static data if no categoryId
      setLoading(false);
    }
  }, [categoryId]);

  const fetchSubcategories = async () => {
    try {
      setLoading(true);
      const data = await apiService.fetchSubcategories(categoryId!);
      setSubcategories(data);
    } catch (error) {
      // Fallback to static data on error
      setSubcategories([]);
    } finally {
      setLoading(false);
    }
  };

  // Fallback static categories if no API data
  const getStaticCategories = () => {
    const itCategories = [
      {id: 10, category_id: 7, name: 'SAP', subimage: '', created_at: '', updated_at: ''},
      {id: 11, category_id: 7, name: 'Backend Technologies', subimage: '', created_at: '', updated_at: ''},
      {id: 12, category_id: 7, name: 'Frontend Technologies', subimage: '', created_at: '', updated_at: ''},
    ];
    const otherCategories = [
      {id: 20, category_id: 8, name: 'Medical', subimage: '', created_at: '', updated_at: ''},
      {id: 21, category_id: 8, name: 'Engineering', subimage: '', created_at: '', updated_at: ''},
    ];
    return domain === 'Others' ? otherCategories : itCategories;
  };

  const displayCategories = subcategories.length > 0 ? subcategories : getStaticCategories();

  // Static images mapping
  const getCategoryImage = (name: string) => {
    const imageMap: Record<string, any> = {
      'SAP': require('../assets/sap.png'),
      'Backend Technologies': require('../assets/backend.png'),
      'Frontend Technologies': require('../assets/frontend.png'),
      'Data Science/Analytics': require('../assets/data_science.png'),
      'Hardware/Network': require('../assets/information-technology.png'),
      'Cloud Technologies': require('../assets/cloud.png'),
    };
    return imageMap[name] || require('../assets/other.png');
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#D0531B" />
        <Text style={styles.loadingText}>Loading subcategories...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{paddingBottom: SPACING.xl}}>
      <View style={[styles.header, {paddingTop: insets.top + SPACING.sm}]}>        
        <Text style={styles.title}>Category</Text>
      </View>
      <View style={styles.grid}>
        {displayCategories.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={styles.gridCard}
            onPress={() => {
              navigation.navigate('InterviewSubcategory', {
                category: c.name,
                categoryId: categoryId || c.category_id,
                subcategoryId: c.id,
              });
            }}
          >
            <View style={styles.imageWrap}>
              <Image 
                source={c.subimage ? {uri: c.subimage} : getCategoryImage(c.name)} 
                style={styles.cardImage} 
                resizeMode="contain" 
              />
            </View>
            <Text style={styles.gridText}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.backgroundGray},
  centerContent: {justifyContent: 'center', alignItems: 'center'},
  loadingText: {marginTop: SPACING.md, fontSize: FONT_SIZES.md, color: COLORS.textSecondary},
  header: {paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm},
  title: {fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.textPrimary},
  grid: {flexDirection: 'row', flexWrap: 'wrap', padding: SPACING.md, justifyContent: 'space-between'},
  gridCard: {
    width: '48%',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.small,
  },
  gridText: {fontWeight: '600', color: COLORS.textPrimary, fontSize: FONT_SIZES.sm, textAlign: 'center'},
  imageWrap: {width: 90, height: 90, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background, marginBottom: SPACING.sm},
  cardImage: {width: 70, height: 70},
});

export default InterviewCategoryScreen;
