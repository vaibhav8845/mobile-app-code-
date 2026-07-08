import React from 'react';
import {View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchImageLibrary} from 'react-native-image-picker';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import CustomInput from '../CustomInput';
import {ResumeBasics} from '../../types';

interface ResumeBasicsFormProps {
  data: ResumeBasics;
  onChange: (field: keyof ResumeBasics, value: string) => void;
  onAddProfile?: () => void;
  onUpdateProfile?: (index: number, field: 'network' | 'username' | 'url', value: string) => void;
  onRemoveProfile?: (index: number) => void;
}

const ResumeBasicsForm: React.FC<ResumeBasicsFormProps> = ({data, onChange, onAddProfile, onUpdateProfile, onRemoveProfile}) => {
  const pickImage = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: true, // Include base64 for API upload
        maxWidth: 800,
        maxHeight: 800,
      });

      if (result.didCancel) {
        return; // user cancelled
      }

      if (result.errorCode) {
        return;
      }

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        // Create base64 data URL for API upload
        if (asset.base64 && asset.type) {
          const base64Image = `data:${asset.type};base64,${asset.base64}`;
          onChange('picture', base64Image);
        } else if (asset.uri) {
          // Fallback to URI if base64 is not available
          onChange('picture', asset.uri);
        }
      }
    } catch (err: any) {
    }
  };

  const removeImage = () => {
    onChange('picture', '');
  };
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Basic Information</Text>
      <Text style={styles.sectionDescription}>
        Tell us about yourself. This information will appear at the top of your resume.
      </Text>

      {/* Picture upload */}
      <View style={styles.pictureRow}>
        <View style={styles.picturePreviewContainer}>
          {data.picture ? (
            <Image source={{uri: data.picture}} style={styles.picturePreview} />
          ) : (
            <View style={styles.picturePlaceholder}>
              <Icon name="account-circle" size={56} color={COLORS.textSecondary} />
            </View>
          )}
        </View>
        <View style={styles.pictureControls}>
          <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
            <Icon name="cloud-upload" size={18} color={COLORS.textWhite} />
            <Text style={styles.uploadBtnText}>Upload</Text>
          </TouchableOpacity>
          <CustomInput
            label="Picture URL"
            value={data.picture}
            onChangeText={(text) => onChange('picture', text)}
            placeholder="https://example.com/photo.jpg"
            autoCapitalize="none"
            keyboardType="url"
          />
          {data.picture ? (
            <TouchableOpacity style={styles.removeBtn} onPress={removeImage}>
              <Text style={styles.removeBtnText}>Remove</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <CustomInput
        label="Full Name"
        value={data.fullName}
        onChangeText={(text) => onChange('fullName', text)}
        placeholder="John Doe"
      />

      <View style={styles.row}>
        <View style={styles.halfWidth}>
          <CustomInput
            label="Email"
            value={data.email}
            onChangeText={(text) => onChange('email', text)}
            placeholder="john@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
        <View style={styles.halfWidth}>
          <CustomInput
            label="Phone"
            value={data.phone}
            onChangeText={(text) => onChange('phone', text)}
            placeholder="+1 (123) 456-7890"
            keyboardType="phone-pad"
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.halfWidth}>
          <CustomInput
            label="Location"
            value={data.location}
            onChangeText={(text) => onChange('location', text)}
            placeholder="New York, USA"
          />
        </View>
        <View style={styles.halfWidth}>
          <CustomInput
            label="Website"
            value={data.website}
            onChangeText={(text) => onChange('website', text)}
            placeholder="https://example.com"
            keyboardType="url"
            autoCapitalize="none"
          />
        </View>
      </View>

      <CustomInput
        label="Headline"
        value={data.headline}
        onChangeText={(text) => onChange('headline', text)}
        placeholder="Senior Software Engineer"
      />

      <CustomInput
        label="Professional Summary"
        value={data.summary}
        onChangeText={(text) => onChange('summary', text)}
        placeholder="Write a brief summary about your professional background..."
        multiline
        style={styles.textArea}
      />

      {/* Profiles section */}
      <View style={styles.profilesContainer}>
        <Text style={styles.sectionTitle}>Profiles</Text>
        <Text style={styles.sectionDescription}>Add links to your social/professional profiles (LinkedIn, GitHub, etc.).</Text>

        {(data.profiles || []).map((profile, idx) => (
          <View key={idx} style={styles.profileRow}>
            <View style={styles.profileRowFields}>
              <CustomInput
                label="Network"
                value={profile.network}
                onChangeText={(text) => onUpdateProfile?.(idx, 'network', text)}
                placeholder="LinkedIn"
              />
              <CustomInput
                label="Username"
                value={profile.username}
                onChangeText={(text) => onUpdateProfile?.(idx, 'username', text)}
                placeholder="john.doe"
              />
              <CustomInput
                label="Website"
                value={profile.url}
                onChangeText={(text) => onUpdateProfile?.(idx, 'url', text)}
                placeholder="https://linkedin.com/in/johndoe"
                autoCapitalize="none"
                keyboardType="url"
              />
            </View>
            <TouchableOpacity style={styles.removeProfileBtn} onPress={() => onRemoveProfile?.(idx)}>
              <Icon name="trash-can-outline" size={22} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        ))}

        <TouchableOpacity style={styles.addButton} onPress={() => onAddProfile?.()}>
          <Text style={styles.addButtonText}>+ Add a new item</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  sectionDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  halfWidth: {
    flex: 1,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  profilesContainer: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    marginBottom: SPACING.sm,
  },
  profileRowFields: {
    flex: 1,
  },
  removeProfileBtn: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    marginTop: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  addButtonText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  pictureRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  picturePreviewContainer: {
    width: 96,
    height: 96,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F3F3F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  picturePreview: {
    width: 96,
    height: 96,
    resizeMode: 'cover',
  },
  picturePlaceholder: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pictureControls: {
    flex: 1,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: 'flex-start',
    marginBottom: SPACING.xs,
  },
  uploadBtnText: {
    color: COLORS.textWhite,
    marginLeft: SPACING.xs,
    fontWeight: '600',
  },
  removeBtn: {
    marginTop: SPACING.xs,
  },
  removeBtnText: {
    color: COLORS.error,
    fontWeight: '600',
  },
});

export default ResumeBasicsForm;
