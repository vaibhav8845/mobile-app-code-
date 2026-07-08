import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Dimensions,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { quizApi } from '../../services/quiz/api';
import { useLang } from './LanguageContext';
import { translateCategoryName } from './categoryTranslations';

const { width } = Dimensions.get('window');

interface MasterCategory {
  id: number;
  title: string;
  type: 'technical' | 'non-technical';
  image: string | null;
  categories_count: number;
}

interface Category {
  id: number;
  name: string;
  image: string | null;
  master_category: {
    id: number;
    title: string;
    type: string;
  } | null;
}

const CategoriesScreen = ({ activeTab, onTabChange, selectedType, onCategoryClick }: { activeTab: string; onTabChange: (tab: string) => void; selectedType?: string; onCategoryClick: (category: any) => void }) => {
  const quizType = selectedType || 'technical';
  const { tr, language } = useLang();
  
  const [step, setStep] = useState<'master' | 'category'>('master');
  const [masterCategories, setMasterCategories] = useState<MasterCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedMasterCategory, setSelectedMasterCategory] = useState<MasterCategory | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMasterCategories();
  }, [quizType, language]); // Re-load when language changes

  const loadMasterCategories = async () => {
    try {
      setLoading(true);
      
      const response = await quizApi.getMasterCategories(quizType as 'technical' | 'non-technical');
      
      if (response && Array.isArray(response)) {
        const translatedMasterCategories = response.map(cat => ({
          ...cat,
          title: translateCategoryName(cat.title, language),
          originalTitle: cat.title // Keep original for API calls
        }));
        setMasterCategories(translatedMasterCategories);
      } else if (response.data && Array.isArray(response.data)) {
        const translatedMasterCategories = response.data.map(cat => ({
          ...cat,
          title: translateCategoryName(cat.title, language),
          originalTitle: cat.title // Keep original for API calls
        }));
        setMasterCategories(translatedMasterCategories);
      } else {
        setMasterCategories([]);
      }
    } catch (error) {
      setMasterCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const handleMasterCategorySelect = async (mcategory: MasterCategory) => {
    setSelectedMasterCategory(mcategory);
    
    // Save master category selection to AsyncStorage for dashboard
    try {
      await AsyncStorage.setItem('selectedMasterCategory', JSON.stringify({
        id: mcategory.id,
        title: mcategory.title,
        type: quizType
      }));
    } catch (error) {
    }
    
    // Redirect to dashboard instead of showing categories
    onTabChange('home');
  };

  const handleCategorySelect = (category: Category) => {
    // Save selected master category info for dashboard
    const categoryWithMasterInfo = {
      ...category,
      type: quizType,
      masterCategoryTitle: selectedMasterCategory?.title,
      masterCategoryId: selectedMasterCategory?.id,
    };
    onCategoryClick(categoryWithMasterInfo);
  };

  const handleBack = () => {
    if (step === 'category') {
      setStep('master');
      setSelectedMasterCategory(null);
      setCategories([]);
    } else {
      onTabChange('typeSelectionForCategories');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#407268" />
          <Text style={styles.loadingText}>{tr.loading}</Text>
          <Text style={styles.loadingText}>Type: {quizType}</Text>
          <Text style={styles.loadingText}>Step: {step}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // STEP 1: Master Categories
  if (step === 'master') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} activeOpacity={0.7} onPress={handleBack}>
              <Text style={styles.backIcon}>←</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {quizType === 'technical' ? tr.technicalCategories : tr.nonTechnicalCategories}
            </Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Top Banner */}
          <View style={styles.topBanner}>
            <Text style={styles.bannerEmoji}>{quizType === 'technical' ? '💻' : '📚'}</Text>
            <Text style={styles.bannerTitle}>{tr.masterCategories}</Text>
          </View>

          {/* Subtitle */}
          <Text style={styles.subtitle}>{tr.selectMasterCategory}</Text>

          {/* Master Categories Cards Container */}
          <View style={styles.cardsContainer}>
            {masterCategories.slice(0, 2).map((item, index) => (
              <TouchableOpacity 
                key={item.id}
                style={[styles.card, { backgroundColor: index === 0 ? '#275B5E' : '#D18431' }]} 
                activeOpacity={0.9}
                onPress={() => handleMasterCategorySelect(item)}
              >
                <View style={styles.cardImageContainer}>
                  {item.image ? (
                    <Image 
                      source={{ uri: item.image }} 
                      style={styles.cardImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Text style={styles.cardEmoji}>
                      {index === 0 ? (quizType === 'technical' ? '💻' : '📚') : (quizType === 'technical' ? '🌐' : '🎯')}
                    </Text>
                  )}
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardDescription}>
                  {item.categories_count} {item.categories_count === 1 ? tr.categoryCount : tr.categories}
                </Text>
                <View style={[styles.playButton, index === 0 ? styles.firstButton : styles.secondButton]}>
                  <Text style={styles.playButtonText}>{tr.select}</Text>
                  <Text style={styles.arrowIcon}>→</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Additional Categories if more than 2 */}
          {masterCategories.length > 2 && (
            <View style={styles.additionalContainer}>
              <Text style={styles.additionalTitle}>{tr.moreCategories}</Text>
              {masterCategories.slice(2).map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.additionalCard}
                  onPress={() => handleMasterCategorySelect(item)}
                  activeOpacity={0.9}
                >
                  <View style={styles.additionalImageContainer}>
                    {item.image ? (
                      <Image 
                        source={{ uri: item.image }} 
                        style={styles.additionalImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.additionalPlaceholder}>
                        <Text style={styles.additionalPlaceholderText}>
                          {item.title.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.additionalInfo}>
                    <Text style={styles.additionalName}>{item.title}</Text>
                    <Text style={styles.additionalCount}>
                      {item.categories_count} {item.categories_count === 1 ? tr.categoryCount : tr.categories}
                    </Text>
                  </View>
                  <Text style={styles.additionalArrow}>→</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

        </View>
      </SafeAreaView>
    );
  }

  // STEP 2: Categories under selected Master Category
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} activeOpacity={0.7} onPress={handleBack}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{selectedMasterCategory?.title}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Top Banner */}
        <View style={styles.topBanner}>
          <Text style={styles.bannerEmoji}>🎯</Text>
          <Text style={styles.bannerTitle}>{tr.selectCategory}</Text>
        </View>

        {/* Subtitle */}
        <Text style={styles.subtitle}>{tr.chooseToStartQuiz}</Text>

        {/* Categories List */}
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.categoryCard}
              onPress={() => handleCategorySelect(item)}
              activeOpacity={0.9}
            >
              <View style={styles.categoryImageContainer}>
                {item.image ? (
                  <Image 
                    source={{ uri: item.image }} 
                    style={styles.categoryImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.placeholderImageSmall}>
                    <Text style={styles.placeholderTextSmall}>
                      {item.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.categoryInfo}>
                <Text style={styles.categoryName}>{item.name}</Text>
              </View>
              <Text style={styles.arrow}>→</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{tr.noCategoriesFound}</Text>
            </View>
          }
        />
      </View>

      {/* Bottom Navigation - Disable other tabs until category is selected */}
      <View style={styles.bottomNavWrapper}>
        <View style={styles.bottomNav}>
          <TouchableOpacity 
            style={[styles.navItem, styles.disabledNavItem]} 
            disabled={true}
          >
            <Text style={styles.navIconDisabled}>🏠</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItemActive}>
            <Text style={styles.navIconActive}>🗺️</Text>
            <Text style={styles.navTextActive}>{tr.allCategories}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.navItem, styles.disabledNavItem]} 
            disabled={true}
          >
            <Text style={styles.navIconDisabled}>🏆</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.navItem, styles.disabledNavItem]} 
            disabled={true}
          >
            <Text style={styles.navIconDisabled}>👤</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  // --- Header ---
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
    marginTop: Platform.OS === 'android' ? 20 : 0,
  },
  backButton: {
    width: 48,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  backIcon: {
    fontSize: 24,
    color: '#1E293B',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  headerSpacer: {
    width: 48,
  },
  // --- Top Banner ---
  topBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 25,
    shadowColor: '#D1C4B8',
    shadowOffset: { width: -5, height: -5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  bannerEmoji: {
    fontSize: 80,
    marginBottom: 10,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  // --- Subtitle ---
  subtitle: {
    fontSize: 16,
    color: '#334155',
    textAlign: 'center',
    marginBottom: 25,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  // --- Master Categories Cards (TypeSelection Style) ---
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  card: {
    width: (width - 55) / 2, // Half width minus padding and gap
    borderRadius: 24,
    padding: 16,
    alignItems: 'center',
    // Neumorphism soft shadows
    shadowColor: '#D1C4B8',
    shadowOffset: { width: -8, height: -8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 15,
    // 3D box border effect for premium feel
    borderWidth: 2,
    borderTopColor: 'rgba(255,255,255,0.4)',
    borderLeftColor: 'rgba(255,255,255,0.3)',
    borderRightColor: 'rgba(0,0,0,0.15)',
    borderBottomColor: 'rgba(0,0,0,0.25)',
  },
  cardImageContainer: {
    height: 90,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardEmoji: {
    fontSize: 60,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    textAlign: 'center',
  },
  cardDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 16,
    height: 32, // Fixed height to keep buttons aligned
  },
  // --- Buttons (Soft UI Style) ---
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    // Soft inset effect
    shadowColor: 'rgba(0,0,0,0.3)',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 2,
  },
  firstButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)', // Dark translucent pill
  },
  secondButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.15)', // Slightly lighter translucent pill
  },
  playButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
    marginRight: 6,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  arrowIcon: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  // --- Additional Categories (List Style) ---
  additionalContainer: {
    marginTop: 10,
  },
  additionalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 15,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  additionalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#D1C4B8',
    shadowOffset: { width: -5, height: -5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  additionalImageContainer: {
    width: 50,
    height: 50,
    marginRight: 16,
  },
  additionalImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  additionalPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#407268',
  },
  additionalPlaceholderText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  additionalInfo: {
    flex: 1,
  },
  additionalName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  additionalCount: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  additionalArrow: {
    fontSize: 20,
    color: '#407268',
    fontWeight: 'bold',
  },
  // --- Categories List ---
  listContainer: {
    paddingBottom: Platform.OS === 'ios' ? 120 : 110,
  },
  categoryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#D1C4B8',
    shadowOffset: { width: -5, height: -5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  categoryImageContainer: {
    width: 50,
    height: 50,
    marginRight: 16,
  },
  categoryImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  placeholderImageSmall: {
    width: 50,
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#407268',
  },
  placeholderTextSmall: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  arrow: {
    fontSize: 20,
    color: '#407268',
    fontWeight: 'bold',
  },
  // --- Empty State ---
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
  // --- Bottom Navigation ---
  bottomNavWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    height: Platform.OS === 'ios' ? 90 : 80,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingBottom: Platform.OS === 'ios' ? 25 : 10,
    paddingTop: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 15,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  navItem: {
    padding: 10,
    flex: 1,
    alignItems: 'center',
  },
  navItemActive: {
    flexDirection: 'row',
    backgroundColor: '#5A948C',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignItems: 'center',
  },
  navIconActive: {
    fontSize: 20,
  },
  navIconInactive: {
    fontSize: 24,
    opacity: 0.6,
  },
  navTextActive: {
    color: '#FFF',
    fontWeight: 'bold',
    marginLeft: 6,
    fontSize: 14,
  },
  disabledNavItem: {
    opacity: 0.3,
  },
  navIconDisabled: {
    fontSize: 24,
    opacity: 0.3,
  },
});

export default CategoriesScreen;