import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  TextInput,
  Image,
  Platform,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { quizApi } from '../../services/quiz/api';
import BottomNavigation from '../../components/quiz/BottomNavigation';
import { useLang } from './LanguageContext';
import { translateCategoryName } from './categoryTranslations';

const { width } = Dimensions.get('window');

const CategoriesListScreen = ({ activeTab, onTabChange, onCategoryClick }: { 
  activeTab: string; 
  onTabChange: (tab: string) => void; 
  onCategoryClick: (category: any) => void;
}) => {
  const [categories, setCategories] = useState([]);
  const [filteredCategories, setFilteredCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('technical');
  const { language, tr } = useLang();

  useEffect(() => {
    loadSelectedType();
    fetchCategories();
  }, [language]); // Re-fetch when language changes

  const loadSelectedType = async () => {
    const savedType = await AsyncStorage.getItem('selectedType');
    if (savedType) {
      setSelectedType(savedType);
    }
  };

  const fetchCategories = async () => {
    try {
      // Check if user has selected a master category
      const savedMasterCategory = await AsyncStorage.getItem('selectedMasterCategory');
      
      if (savedMasterCategory) {
        const masterCategoryInfo = JSON.parse(savedMasterCategory);
        
        // Fetch categories for the selected master category
        const response = await quizApi.getCategoriesByMasterCategory(masterCategoryInfo.id);
        let categoryData = [];
        
        if (response && Array.isArray(response)) {
          categoryData = response;
        } else if (response.data && Array.isArray(response.data)) {
          categoryData = response.data;
        }
        
        const colors = [
          { bgColor: '#FCE4B3', shadowColor: '#E6C687' },
          { bgColor: '#E0D4F5', shadowColor: '#C4B2DF' },
          { bgColor: '#FDC4B4', shadowColor: '#E29E8A' },
          { bgColor: '#BDE0DE', shadowColor: '#9AC1BF' },
          { bgColor: '#FFE5E5', shadowColor: '#FFCCCC' },
          { bgColor: '#E5F3FF', shadowColor: '#CCE7FF' },
          { bgColor: '#F0FFE5', shadowColor: '#E0FFCC' },
          { bgColor: '#FFF0E5', shadowColor: '#FFE0CC' }
        ];
        
        const formatted = categoryData.map((cat: any, index: number) => ({
          id: cat.id,
          name: translateCategoryName(cat.name || cat.category_name, language),
          title: translateCategoryName(cat.name || cat.category_name, language),
          originalName: cat.name || cat.category_name, // Keep original for API calls
          icon: cat.icon || cat.image || '🧠',
          bgColor: colors[index % colors.length].bgColor,
          shadowColor: colors[index % colors.length].shadowColor,
          type: selectedType,
          masterCategoryTitle: masterCategoryInfo.title,
          masterCategoryId: masterCategoryInfo.id
        }));
        setCategories(formatted);
        setFilteredCategories(formatted);
      } else {
        // Fallback to old method if no master category selected
        const response = await quizApi.getCategories();
        let categoryData = [];
        if (response.status === true || response.status === 'success') {
          categoryData = response.data || response.categories || [];
        } else if (Array.isArray(response)) {
          categoryData = response;
        }
        
        // Filter by selected type
        const filtered = categoryData.filter((cat: any) => cat.type === selectedType);
        
        const colors = [
          { bgColor: '#FCE4B3', shadowColor: '#E6C687' },
          { bgColor: '#E0D4F5', shadowColor: '#C4B2DF' },
          { bgColor: '#FDC4B4', shadowColor: '#E29E8A' },
          { bgColor: '#BDE0DE', shadowColor: '#9AC1BF' },
          { bgColor: '#FFE5E5', shadowColor: '#FFCCCC' },
          { bgColor: '#E5F3FF', shadowColor: '#CCE7FF' },
          { bgColor: '#F0FFE5', shadowColor: '#E0FFCC' },
          { bgColor: '#FFF0E5', shadowColor: '#FFE0CC' }
        ];
        
        const formatted = filtered.map((cat: any, index: number) => ({
          id: cat.id,
          name: translateCategoryName(cat.name || cat.category_name, language),
          title: translateCategoryName(cat.name || cat.category_name, language),
          originalName: cat.name || cat.category_name, // Keep original for API calls
          icon: cat.icon || cat.image || '🧠',
          bgColor: colors[index % colors.length].bgColor,
          shadowColor: colors[index % colors.length].shadowColor,
          type: selectedType
        }));
        setCategories(formatted);
        setFilteredCategories(formatted);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    if (text.trim() === '') {
      setFilteredCategories(categories);
    } else {
      const filtered = categories.filter((cat: any) => 
        cat.name.toLowerCase().includes(text.toLowerCase()) ||
        (cat.originalName && cat.originalName.toLowerCase().includes(text.toLowerCase()))
      );
      setFilteredCategories(filtered);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerSubtitle}>{tr.browse}</Text>
            <Text style={styles.headerTitle}>{tr.allCategories}</Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{filteredCategories.length}</Text>
            <Text style={styles.countLabel}>{tr.topics}</Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            placeholder={tr.searchCategories}
            placeholderTextColor="#AAA"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={handleSearch}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#375C53" />
              <Text style={styles.loadingText}>{tr.loadingCategories}</Text>
            </View>
          ) : filteredCategories.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyText}>{tr.noCategoriesFound}</Text>
              <Text style={styles.emptySubtext}>{tr.tryDifferentKeywords}</Text>
            </View>
          ) : (
            <View style={styles.gridContainer}>
              {filteredCategories.map((item: any, index: number) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.categoryCard, { backgroundColor: item.bgColor, borderBottomColor: item.shadowColor }]}
                  activeOpacity={0.85}
                  onPress={() => onCategoryClick(item)}
                >
                  <View style={styles.cardNumber}>
                    <Text style={styles.cardNumberText}>{String(index + 1).padStart(2, '0')}</Text>
                  </View>
                  <View style={styles.iconWrapper}>
                    {item.icon && item.icon.startsWith('http') ? (
                      <Image source={{ uri: item.icon }} style={styles.categoryImage} />
                    ) : (
                      <Text style={styles.categoryIcon}>{item.icon || '🧠'}</Text>
                    )}
                  </View>
                  <Text style={styles.categoryTitle}>{item.title}</Text>
                  <View style={styles.playChip}>
                    <Text style={styles.playChipText}>{tr.playBtn}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Bottom Navigation */}
        <BottomNavigation activeTab={activeTab} onTabChange={onTabChange} />

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F2EA' },
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) + 10 : 20,
    paddingBottom: 16,
  },
  headerSubtitle: { fontSize: 13, color: '#888', fontWeight: '500', marginBottom: 2 },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1C243B',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  countBadge: {
    backgroundColor: '#375C53',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  countText: { fontSize: 18, fontWeight: '800', color: '#FFF' },
  countLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginHorizontal: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#1C243B', fontWeight: '500' },
  clearBtn: { fontSize: 14, color: '#AAA', paddingHorizontal: 4 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  loadingContainer: { width: '100%', alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#888' },
  emptyContainer: { width: '100%', alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 56, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: '700', color: '#1C243B', marginBottom: 6 },
  emptySubtext: { fontSize: 13, color: '#888', textAlign: 'center' },
  categoryCard: {
    width: (width - 55) / 2,
    borderRadius: 20,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    borderBottomWidth: 4,
    minHeight: 140,
  },
  cardNumber: {
    position: 'absolute',
    top: 10,
    left: 12,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  cardNumberText: { fontSize: 10, fontWeight: '800', color: '#1C243B' },
  iconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryIcon: { fontSize: 28 },
  categoryImage: { width: 32, height: 32, resizeMode: 'contain' },
  categoryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1C243B',
    textAlign: 'center',
    marginBottom: 10,
  },
  playChip: {
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  playChipText: { fontSize: 11, fontWeight: '700', color: '#375C53' },

});

export default CategoriesListScreen;