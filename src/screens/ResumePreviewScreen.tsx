import React from 'react';
import {View, StyleSheet, TouchableOpacity, StatusBar, Text} from 'react-native';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ResumePreview from '../components/resume/ResumePreview';
import {RootStackParamList} from '../types';
import {COLORS, SPACING} from '../constants/theme';

type ResumePreviewScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'ResumePreview'
>;
type ResumePreviewScreenRouteProp = RouteProp<RootStackParamList, 'ResumePreview'>;

const ResumePreviewScreen = () => {
  const navigation = useNavigation<ResumePreviewScreenNavigationProp>();
  const route = useRoute<ResumePreviewScreenRouteProp>();

  const {resumeData, template, customColor, customFont} = route.params;

  const handleUseTemplate = () => {
    navigation.navigate('ResumeBuilder', {
      templateId: template.id,
      selectedTemplate: template,
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      
      {/* Floating Close Button */}
      <TouchableOpacity
        style={styles.closeButton}
        onPress={() => navigation.goBack()}>
        <Icon name="close" size={28} color={COLORS.textWhite} />
      </TouchableOpacity>

      {/* Floating Use Button - Only show if coming from template selection */}
      {route.params?.resumeData?.id === 'preview' && (
        <TouchableOpacity
          style={styles.useButton}
          onPress={handleUseTemplate}>
          <Text style={styles.useButtonText}>Use</Text>
        </TouchableOpacity>
      )}
      
      <View style={styles.previewContainer}>
        <ResumePreview
          data={resumeData}
          template={template}
          customColor={customColor}
          customFont={customFont}
          scale={1}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1000,
    backgroundColor: COLORS.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  useButton: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    left: '50%',
    marginLeft: -60,
    zIndex: 1000,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  useButtonText: {
    color: COLORS.textWhite,
    fontSize: 16,
    fontWeight: 'bold',
  },
  previewContainer: {
    flex: 1,
  },
});

export default ResumePreviewScreen;
