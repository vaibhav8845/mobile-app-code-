import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, Image, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

const QuizStartScreen = ({ category, onBack, onStart }: { category: any; onBack: () => void; onStart: (type: string) => void }) => {
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const types = [
    { id: 'technical', name: 'Technical', icon: '💻', color: '#6A9C96' },
    { id: 'non-technical', name: 'Non-Technical', icon: '📚', color: '#D8604C' }
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Quiz Type</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.categoryCard}>
          {category.icon && typeof category.icon === 'string' && category.icon.startsWith('http') ? (
            <Image source={{ uri: category.icon }} style={styles.categoryImage} />
          ) : (
            <Text style={styles.categoryIcon}>{category.icon || '🧠'}</Text>
          )}
          <Text style={styles.categoryName}>{category.name}</Text>
        </View>

        <Text style={styles.subtitle}>Choose your quiz type</Text>

        <View style={styles.typesContainer}>
          {types.map((type) => (
            <TouchableOpacity
              key={type.id}
              style={[
                styles.typeCard,
                { backgroundColor: type.color },
                selectedType === type.id && styles.typeCardSelected
              ]}
              onPress={() => setSelectedType(type.id)}
              activeOpacity={0.8}
            >
              <Text style={styles.typeIcon}>{type.icon}</Text>
              <Text style={styles.typeName}>{type.name}</Text>
              {selectedType === type.id && (
                <View style={styles.checkMark}>
                  <Text style={styles.checkIcon}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.startButton, !selectedType && styles.startButtonDisabled]}
          onPress={() => selectedType && onStart(selectedType)}
          disabled={!selectedType}
        >
          <Text style={styles.startButtonText}>Start Quiz</Text>
          <Text style={styles.startArrow}>→</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF5EF' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 40, paddingBottom: 20 },
  backArrow: { fontSize: 28, color: '#333', fontWeight: 'bold' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  content: { flex: 1, paddingHorizontal: 20, alignItems: 'center' },
  categoryCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 30, alignItems: 'center', marginBottom: 30, width: '100%', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 5 },
  categoryImage: { width: 80, height: 80, marginBottom: 15, resizeMode: 'contain' },
  categoryIcon: { fontSize: 60, marginBottom: 15 },
  categoryName: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  subtitle: { fontSize: 18, fontWeight: '600', color: '#666', marginBottom: 30 },
  typesContainer: { width: '100%', gap: 20, marginBottom: 40 },
  typeCard: { borderRadius: 20, padding: 30, alignItems: 'center', position: 'relative', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 5, elevation: 5 },
  typeCardSelected: { borderWidth: 4, borderColor: '#FFD700' },
  typeIcon: { fontSize: 50, marginBottom: 10 },
  typeName: { fontSize: 22, fontWeight: 'bold', color: '#FFF' },
  checkMark: { position: 'absolute', top: 15, right: 15, width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFD700', justifyContent: 'center', alignItems: 'center' },
  checkIcon: { fontSize: 18, color: '#FFF', fontWeight: 'bold' },
  startButton: { backgroundColor: '#6A9C96', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, paddingHorizontal: 50, borderRadius: 30, width: '100%', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  startButtonDisabled: { backgroundColor: '#CCC', opacity: 0.5 },
  startButtonText: { color: '#FFF', fontSize: 20, fontWeight: 'bold', marginRight: 10 },
  startArrow: { fontSize: 22, color: '#FFF', fontWeight: 'bold' }
});

export default QuizStartScreen;
