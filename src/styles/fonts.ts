import { StyleSheet } from 'react-native';

export const globalFonts = StyleSheet.create({
  // Main headings
  title: {
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal', // Since font already has weight built-in
  },
  
  // Subheadings
  subtitle: {
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  
  // Button text
  buttonText: {
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  
  // Labels
  label: {
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  
  // Regular text (can use system font or lighter version)
  text: {
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  },
  
  // Input text
  input: {
    fontFamily: 'ROCHETA-ALT-BLACK',
    fontWeight: 'normal',
  }
});

// Font utility function
export const applyFont = (style: any) => ({
  ...style,
  fontFamily: 'ROCHETA-ALT-BLACK',
  fontWeight: 'normal',
});