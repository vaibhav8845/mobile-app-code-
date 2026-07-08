import React from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, StatusBar, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

const SplashScreen = ({ onNavigate }: { onNavigate: () => void }) => {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAF5EF" />
      
      <View style={styles.illustrationContainer}>
        <Image 
          source={require('../../assets/images/plash.png')} 
          style={styles.image}
          resizeMode="contain"
        />
      </View>

      <View style={styles.bottomContainer}>
        <Text style={styles.titleText}>
          Embark on the Ultimate{'\n'}Quiz Adventure!
        </Text>

        <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={onNavigate}>
          <Text style={styles.arrowText}>→</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF5EF',
    alignItems: 'center',
  },
  illustrationContainer: {
    flex: 0.65,
    width: width,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '90%',
    height: '90%',
  },
  bottomContainer: {
    flex: 0.35,
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: '100%',
    paddingHorizontal: 20,
  },
  titleText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#0D1F2D',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 34,
  },
  button: {
    backgroundColor: '#6A9C96',
    width: 70,
    height: 70,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 8,
  },
  arrowText: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: 'bold',
  },
});

export default SplashScreen;
