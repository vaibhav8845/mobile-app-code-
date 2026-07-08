import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {COLORS, SPACING, FONT_SIZES} from '../constants/theme';
import {useAppSelector, useAppDispatch} from '../store/hooks';
import {updateUser} from '../store/authSlice';
import {apiService} from '../services/api';
import {RootStackParamList} from '../types';
import CustomInput from '../components/CustomInput';
import CustomButton from '../components/CustomButton';
import BackButton from '../components/BackButton';
import Icon from 'react-native-vector-icons/Ionicons';
import Toast from 'react-native-toast-message';
import {useQueryClient} from '@tanstack/react-query';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const EditProfileScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const {user, token} = useAppSelector(state => state.auth);
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  
  const [loading, setLoading] = useState(false);
  const [fetchingProfile, setFetchingProfile] = useState(true);
  const [profileImageUrl, setProfileImageUrl] = useState<string>('');
  const [newProfileImage, setNewProfileImage] = useState<{uri: string; type: string; name: string} | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    dob: '',
    address: '',
    city: '',
    state: '',
    country: '',
    current_job_title: '',
    current_employer: '',
    years_of_experience: '',
    skills_and_proficiencies: '',
    industry: '',
    highest_degree_earned: '',
    field_of_study: '',
    college_name: '',
    graduation_year: '',
    preferred_industries: '',
    desired_job_titles: '',
  });

  useEffect(() => {
    fetchUserProfile();
  }, []);
  
  useEffect(() => {
  }, [formData]);

  const fetchUserProfile = async () => {
    if (!token) {
      setFetchingProfile(false);
      return;
    }
    setFetchingProfile(true);
    
    try {
      const response = await apiService.getUserProfile(token);
      
      // API returns {status: 200, data: {...}} directly
      if (response.data && typeof response.data === 'object') {
        const profileData = response.data;
        
        // Prefill form with fetched data - using actual field names from API
        const newFormData = {
          name: profileData.name || user?.name || '',
          mobile: profileData.mobile || '',
          dob: profileData.dob || profileData.date_of_birth || '',
          address: profileData.address || '',
          city: profileData.city || '',
          state: profileData.state || '',
          country: profileData.country || '',
          current_job_title: profileData.current_job_title || profileData.job_title || '',
          current_employer: profileData.current_employer || '',
          years_of_experience: profileData.years_of_experience || profileData.experience || '',
          skills_and_proficiencies: profileData.skills_and_proficiencies || profileData.skills || '',
          industry: profileData.industry || '',
          highest_degree_earned: profileData.highest_degree_earned || profileData.degree || '',
          field_of_study: profileData.field_of_study || profileData.major || '',
          college_name: profileData.college_name || '',
          graduation_year: profileData.graduation_year || '',
          preferred_industries: profileData.preferred_industries || profileData.industries || '',
          desired_job_titles: profileData.desired_job_titles || '',
        };

        if (profileData.profile_image) {
          const imgValue: string = profileData.profile_image;
          const fullUrl = imgValue.startsWith('http')
            ? imgValue
            : `https://www.interviewaxis.com/build/profile/user/profile-image/${imgValue}`;
          setProfileImageUrl(fullUrl);
        }
        setFormData(newFormData);
      } else {
        // If no profile data, at least set the name from user
        if (user?.name) {
          setFormData(prev => ({...prev, name: user.name}));
        }
      }
    } catch (error: any) {
      // On error, still try to set name from Redux user
      if (user?.name) {
        setFormData(prev => ({...prev, name: user.name}));
      }
      Toast.show({
        type: 'info',
        text1: 'Notice',
        text2: 'Could not load existing profile data',
      });
    } finally {
      setFetchingProfile(false);
    }
  };

  const handlePickImage = () => {
    launchImageLibrary(
      {mediaType: 'photo', quality: 0.8, selectionLimit: 1},
      response => {
        if (response.didCancel || response.errorCode) {
          return;
        }
        const asset = response.assets?.[0];
        if (asset && asset.uri) {
          setNewProfileImage({
            uri: asset.uri,
            type: asset.type || 'image/jpeg',
            name: asset.fileName || 'profile_image.jpg',
          });
        }
      },
    );
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => {
      const updated = {...prev, [field]: value};
      return updated;
    });
  };

  const handleSubmit = async () => {
    if (!token) {
      Alert.alert('Error', 'You must be logged in to update profile');
      return;
    }

    if (!formData.name.trim()) {
      Alert.alert('Validation Error', 'Name is required');
      return;
    }
    
    setLoading(true);
    try {
      const response = await apiService.updateProfile(token, {
        ...formData,
        ...(newProfileImage ? {profile_image: newProfileImage} : {}),
      });
      
      // If we reach here without error, the update was successful
      // Update user name in Redux if it changed
      if (user && formData.name !== user.name) {
        dispatch(updateUser({
          ...user,
          name: formData.name,
        }));
      }
      
      // Invalidate profile query to trigger refetch
      queryClient.invalidateQueries({queryKey: ['profile']});
      
      Toast.show({
        type: 'success',
        text1: 'Profile Updated',
        text2: response.message || 'Your profile has been updated successfully',
      });
      
      // Navigate back to Profile screen in the tab navigator
      navigation.navigate('MainTabs', {
        screen: 'Profile',
      });
    } catch (error: any) {
      
      // Extract more detailed error message
      let errorMessage = 'Failed to update profile. Please try again.';
      
      if (error.message) {
        errorMessage = error.message;
      } else if (error.errors) {
        // Handle validation errors
        const errors = error.errors;
        if (typeof errors === 'object') {
          errorMessage = Object.values(errors).flat().join('\n');
        } else if (typeof errors === 'string') {
          errorMessage = errors;
        }
      }
      
      Alert.alert(
        'Update Failed',
        errorMessage
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={styles.placeholder} />
      </View>

      {fetchingProfile ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>

        {/* Profile Image */}
        <View style={styles.profileImageSection}>
          <TouchableOpacity onPress={handlePickImage} style={styles.profileImageWrapper}>
            {newProfileImage || profileImageUrl ? (
              <Image
                source={{uri: newProfileImage ? newProfileImage.uri : profileImageUrl}}
                style={styles.profileImage}
              />
            ) : (
              <View style={styles.profileImagePlaceholder}>
                <Icon name="person" size={48} color={COLORS.textSecondary} />
              </View>
            )}
            <View style={styles.profileImageEditBadge}>
              <Icon name="camera" size={14} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.profileImageHint}>Tap to change profile photo</Text>
        </View>

        {/* Personal Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          
          <CustomInput
            label="Full Name"
            placeholder="Enter your full name"
            value={formData.name}
            onChangeText={(text) => handleInputChange('name', text)}
          />
          
          <CustomInput
            label="Phone Number"
            placeholder="Enter your phone number"
            value={formData.mobile}
            onChangeText={(text) => handleInputChange('mobile', text)}
            keyboardType="phone-pad"
          />
          
          <CustomInput
            label="Date of Birth"
            placeholder="YYYY-MM-DD"
            value={formData.dob}
            onChangeText={(text) => handleInputChange('dob', text)}
          />
          
          <CustomInput
            label="Address"
            placeholder="Enter your address"
            value={formData.address}
            onChangeText={(text) => handleInputChange('address', text)}
            multiline
          />
          
          <CustomInput
            label="City"
            placeholder="Enter your city"
            value={formData.city}
            onChangeText={(text) => handleInputChange('city', text)}
          />
          
          <CustomInput
            label="State"
            placeholder="Enter your state"
            value={formData.state}
            onChangeText={(text) => handleInputChange('state', text)}
          />
          
          <CustomInput
            label="Country"
            placeholder="Enter your country"
            value={formData.country}
            onChangeText={(text) => handleInputChange('country', text)}
          />
        </View>

        {/* Professional Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Professional Information</Text>
          
          <CustomInput
            label="Current Job Title"
            placeholder="e.g., Senior Software Developer"
            value={formData.current_job_title}
            onChangeText={(text) => handleInputChange('current_job_title', text)}
          />
          
          <CustomInput
            label="Current Employer"
            placeholder="e.g., Google Inc."
            value={formData.current_employer}
            onChangeText={(text) => handleInputChange('current_employer', text)}
          />
          
          <CustomInput
            label="Industry"
            placeholder="e.g., Information Technology"
            value={formData.industry}
            onChangeText={(text) => handleInputChange('industry', text)}
          />
          
          <CustomInput
            label="Years of Experience"
            placeholder="e.g., 7 years"
            value={formData.years_of_experience}
            onChangeText={(text) => handleInputChange('years_of_experience', text)}
          />
          
          <CustomInput
            label="Skills and Proficiencies"
            placeholder="e.g., PHP, Laravel, JavaScript, React, MySQL"
            value={formData.skills_and_proficiencies}
            onChangeText={(text) => handleInputChange('skills_and_proficiencies', text)}
            multiline
          />
          
          <CustomInput
            label="Preferred Industries"
            placeholder="e.g., IT, Software Development, E-commerce"
            value={formData.preferred_industries}
            onChangeText={(text) => handleInputChange('preferred_industries', text)}
            multiline
          />
          
          <CustomInput
            label="Desired Job Titles"
            placeholder="e.g., Software Architect, Tech Lead"
            value={formData.desired_job_titles}
            onChangeText={(text) => handleInputChange('desired_job_titles', text)}
            multiline
          />
        </View>

        {/* Educational Background */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Educational Background</Text>
          
          <CustomInput
            label="Highest Degree Earned"
            placeholder="e.g., Master's Degree"
            value={formData.highest_degree_earned}
            onChangeText={(text) => handleInputChange('highest_degree_earned', text)}
          />
          
          <CustomInput
            label="Field of Study"
            placeholder="e.g., Computer Science"
            value={formData.field_of_study}
            onChangeText={(text) => handleInputChange('field_of_study', text)}
          />
          
          <CustomInput
            label="College Name"
            placeholder="e.g., Stanford University"
            value={formData.college_name}
            onChangeText={(text) => handleInputChange('college_name', text)}
          />
          
          <CustomInput
            label="Graduation Year"
            placeholder="e.g., 2015"
            value={formData.graduation_year}
            onChangeText={(text) => handleInputChange('graduation_year', text)}
            keyboardType="numeric"
          />
        </View>

        <CustomButton
          title={loading ? 'Updating...' : 'Update Profile'}
          onPress={handleSubmit}
          variant="primary"
          size="large"
          style={styles.submitButton}
          disabled={loading}
        />
      </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  placeholder: {
    width: 44,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  section: {
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  submitButton: {
    marginTop: SPACING.xl,
    marginBottom: SPACING.md,
  },
  profileImageSection: {
    alignItems: 'center',
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  profileImageWrapper: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.divider,
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.divider,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImageEditBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  profileImageHint: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
});

export default EditProfileScreen;
