import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Dimensions, Image } from 'react-native';

const { width } = Dimensions.get('window');

const slides = [
  {
    id: '1',
    title: 'Welcome to Quiz App',
    description: 'Test your knowledge with fun quizzes',
    image: '🎯',
  },
  {
    id: '2',
    title: 'Multiple Categories',
    description: 'Choose from various quiz categories',
    image: '📚',
  },
  {
    id: '3',
    title: 'Track Your Progress',
    description: 'Compete with others on leaderboard',
    image: '🏆',
  },
];

const OnboardingSlider = ({ onFinish }: { onFinish: () => void }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
      setCurrentIndex(currentIndex + 1);
    } else {
      onFinish();
    }
  };

  const handleSkip = () => {
    onFinish();
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      <FlatList
        ref={flatListRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(index);
        }}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <Text style={styles.emoji}>{item.image}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        )}
        keyExtractor={(item) => item.id}
      />

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[styles.dot, currentIndex === index && styles.activeDot]}
            />
          ))}
        </View>

        <TouchableOpacity style={styles.button} onPress={handleNext}>
          <Text style={styles.buttonText}>
            {currentIndex === slides.length - 1 ? "Get Started" : "Next"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF5EF' },
  skipButton: { position: 'absolute', top: 50, right: 20, zIndex: 10, padding: 10 },
  skipText: { color: '#6A9C96', fontSize: 16, fontWeight: '600' },
  slide: { width, flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emoji: { fontSize: 100, marginBottom: 30 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#0D1F2D', textAlign: 'center', marginBottom: 15 },
  description: { fontSize: 16, color: '#666', textAlign: 'center', lineHeight: 24 },
  footer: { paddingHorizontal: 20, paddingBottom: 50, alignItems: 'center' },
  pagination: { flexDirection: 'row', marginBottom: 30 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E0E0E0', marginHorizontal: 5 },
  activeDot: { backgroundColor: '#6A9C96', width: 30 },
  button: { backgroundColor: '#6A9C96', paddingVertical: 16, paddingHorizontal: 60, borderRadius: 30, elevation: 5 },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
});

export default OnboardingSlider;
