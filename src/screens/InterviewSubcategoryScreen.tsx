import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, ActivityIndicator} from 'react-native';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS} from '../constants/theme';
import {RootStackParamList, ChildCategory} from '../types';
import {apiService} from '../services/api';

type RouteProps = RouteProp<RootStackParamList, 'InterviewSubcategory'>;
type NavProp = NativeStackNavigationProp<RootStackParamList, 'InterviewSubcategory'>;

const InterviewSubcategoryScreen = () => {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();

  const {category, categoryId, subcategoryId} = route.params;
  const [childCategories, setChildCategories] = useState<ChildCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTechnologies, setSelectedTechnologies] = useState<number[]>([]);

  useEffect(() => {
    if (subcategoryId) {
      fetchChildCategories();
    } else {
      // Fallback to static data
      setLoading(false);
    }
  }, [subcategoryId]);

  const fetchChildCategories = async () => {
    try {
      setLoading(true);
      const data = await apiService.fetchChildCategories(String(subcategoryId!));
      setChildCategories(data);
    } catch (error) {
      // Fallback to static data on error
      setChildCategories([]);
    } finally {
      setLoading(false);
    }
  };

  // Fallback static subcategories
  const getStaticSubcategories = () => {
    if (category === 'Backend Technologies') {
      return [
        {title: 'Node.js', image: require('../assets/node.png')},
        {title: 'PHP', image: require('../assets/php.png')},
        {title: 'Python', image: require('../assets/python.png')},
      ];
    } else if (category === 'Frontend Technologies') {
      return [
        {title: 'JavaScript', image: require('../assets/js.png')},
        {title: 'React Native', image: require('../assets/reactnative.png')},
        {title: 'Bootstrap', image: require('../assets/bootstrap.png')},
      ];
    } else if (category === 'SAP') {
      return [
        {title: 'SAP PS', image: require('../assets/sap.png')},
        {title: 'SAP SD', image: require('../assets/sap.png')},
        {title: 'SAP MM', image: require('../assets/sap.png')},
      ];
    } else {
      return [
        {title: `${category} - A`, image: require('../assets/frontend.png')},
        {title: `${category} - B`, image: require('../assets/cloud.png')},
        {title: `${category} - C`, image: require('../assets/data_science.png')},
      ];
    }
  };

  const staticSubcategories = getStaticSubcategories();

  // Use API data if available, otherwise use static
  const displayCategories = childCategories.length > 0 
    ? childCategories.map(c => ({
        id: c.id,
        title: c.name,
        image: c.image_url ? {uri: c.image_url} : require('../assets/other.png'),
      }))
    : staticSubcategories.map((s, i) => ({id: i, title: s.title, image: s.image}));

  const handleTechnologySelect = (id: number) => {
    setSelectedTechnologies(prev => {
      if (prev.includes(id)) {
        // Deselect if already selected
        return prev.filter(techId => techId !== id);
      } else {
        // Select if not already selected and less than 3
        if (prev.length < 3) {
          return [...prev, id];
        } else {
          // Show alert or message that max 3 can be selected
          return prev;
        }
      }
    });
  };

  const handleNext = () => {
    if (selectedTechnologies.length === 0) return;

    // Get all selected technology names and IDs
    const selectedTechData = displayCategories.filter(c => selectedTechnologies.includes(c.id));
    const selectedTechNames = selectedTechData.map(tech => tech.title);
    const selectedTechIds = selectedTechData.map(tech => {
      if (childCategories.length > 0) {
        const childCat = childCategories.find(cc => cc.name === tech.title);
        return childCat?.id || tech.id;
      }
      return tech.id;
    });
    
    navigation.navigate('InterviewLevel', {
      categoryId,
      subcategoryId: subcategoryId || 0,
      selectedTechnologies: selectedTechNames,
      selectedTechnologyIds: selectedTechIds,
    });
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#D0531B" />
        <Text style={styles.loadingText}>Loading child categories...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{paddingBottom: SPACING.xl + 80}}>
        <View style={[styles.header, {paddingTop: insets.top + SPACING.sm}]}>        
          <Text style={styles.title}>{category}</Text>
          <Text style={styles.subtitle}>Select up to 3 technologies</Text>
        </View>
        <View style={styles.grid}>
          {displayCategories.map((c) => {
            const isSelected = selectedTechnologies.includes(c.id);
            const canSelect = selectedTechnologies.length < 3 || isSelected;
            
            return (
              <TouchableOpacity 
                key={c.id} 
                style={[
                  styles.gridCard,
                  isSelected && styles.gridCardSelected,
                  !canSelect && styles.gridCardDisabled,
                ]} 
                onPress={() => handleTechnologySelect(c.id)}
                disabled={!canSelect && !isSelected}
              >
                <View style={styles.imageWrap}>
                  <Image source={c.image} style={styles.cardImage} resizeMode="contain" />
                  {isSelected && (
                    <View style={styles.checkmarkBadge}>
                      <Text style={styles.checkmark}>✓</Text>
                    </View>
                  )}
                </View>
                <Text style={[
                  styles.gridText,
                  isSelected && styles.gridTextSelected,
                ]}>{c.title}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
      
      {selectedTechnologies.length > 0 && (
        <View style={[styles.bottomButtonContainer, {paddingBottom: insets.bottom + SPACING.md}]}>
          <TouchableOpacity 
            style={styles.nextButton}
            onPress={handleNext}
          >
            <Text style={styles.nextButtonText}>
              Next ({selectedTechnologies.length} selected)
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.backgroundGray},
  centerContent: {justifyContent: 'center', alignItems: 'center'},
  loadingText: {marginTop: SPACING.md, fontSize: FONT_SIZES.md, color: COLORS.textSecondary},
  header: {paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm},
  title: {fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.textPrimary},
  subtitle: {fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: SPACING.xs},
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
    borderWidth: 2,
    borderColor: 'transparent',
  },
  gridCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFF5F0',
  },
  gridCardDisabled: {
    opacity: 0.5,
  },
  gridText: {fontWeight: '600', color: COLORS.textPrimary, fontSize: FONT_SIZES.sm, textAlign: 'center'},
  gridTextSelected: {color: COLORS.primary, fontWeight: '700'},
  imageWrap: {
    width: 90, 
    height: 90, 
    borderRadius: 12, 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: COLORS.background, 
    marginBottom: SPACING.sm,
    position: 'relative',
  },
  cardImage: {width: 70, height: 70},
  checkmarkBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '700',
  },
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    ...SHADOWS.medium,
  },
  nextButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonText: {
    color: COLORS.background,
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
  },
});

export default InterviewSubcategoryScreen;
