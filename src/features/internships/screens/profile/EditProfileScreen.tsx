import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { internUserService } from '../../services/api/user.service';
import { InternScreenHeader } from '../../components/layout';
import { useInternAuthStore } from '../../store/auth.store';
import { useInternUIStore } from '../../store/ui.store';
import { InternAvatar, InternButton, InternInput } from '../../components/ui';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import { COUNTRY_DIAL_CODE_OPTIONS } from '../../constants/country-dial-codes';
import type {
  InternAppScreenProps,
} from '../../navigation/types';
import type {
  InternEducation,
  InternExperience,
} from '../../types';

type Props = InternAppScreenProps<'InternEditProfile'>;

const schema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  countryCode: z.string().regex(/^\+\d{1,4}$/, 'Enter a valid country code').optional().or(z.literal('')),
  phoneNumber: z.string().regex(/^\d{6,15}$/, 'Enter a valid phone number').optional().or(z.literal('')),
  headline: z.string().max(120).optional(),
  bio: z.string().max(500).optional(),
  currentLocation: z.string().max(120).optional(),
  linkedinUrl: z.string().url('Enter a valid URL').optional().or(z.literal('')),
  githubUrl: z.string().url('Enter a valid URL').optional().or(z.literal('')),
  portfolioUrl: z.string().url('Enter a valid URL').optional().or(z.literal('')),
});

type Form = z.infer<typeof schema>;

type EducationDraft = Partial<InternEducation> & { localId: string };
type ExperienceDraft = Partial<InternExperience> & { localId: string };
type EducationSelectField = 'degree' | 'startDate' | 'endDate';

const DEGREE_OPTIONS = [
  'High School',
  'Diploma',
  'Bachelor of Arts (BA)',
  'Bachelor of Science (BSc)',
  'Bachelor of Commerce (BCom)',
  'Bachelor of Technology (BTech)',
  'Bachelor of Engineering (BE)',
  'Bachelor of Computer Applications (BCA)',
  'Bachelor of Business Administration (BBA)',
  'Master of Arts (MA)',
  'Master of Science (MSc)',
  'Master of Commerce (MCom)',
  'Master of Technology (MTech)',
  'Master of Engineering (ME)',
  'Master of Computer Applications (MCA)',
  'Master of Business Administration (MBA)',
  'Doctorate (PhD)',
  'Other',
];

function createDraftId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatMonthLabel(value: string) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function generateEducationDateOptions() {
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const options: Array<{ label: string; value: string }> = [{ label: 'Present / Ongoing', value: '' }];

  for (let year = currentYear + 6; year >= currentYear - 35; year -= 1) {
    for (let monthIndex = 11; monthIndex >= 0; monthIndex -= 1) {
      const month = String(monthIndex + 1).padStart(2, '0');
      const label = new Date(Date.UTC(year, monthIndex, 1)).toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      });
      const startValue = `${year}-${month}-01`;
      const endValue = `${year}-${month}-${String(daysInMonth(year, monthIndex)).padStart(2, '0')}`;
      options.push({ label: `${label} (Start)`, value: startValue });
      options.push({ label: `${label} (End)`, value: endValue });
    }
  }

  return options;
}

function emptyEducationDraft(): EducationDraft {
  return {
    localId: createDraftId('edu'),
    instituteName: '',
    degree: '',
    fieldOfStudy: '',
    startDate: '',
    endDate: '',
    description: '',
  };
}

function emptyExperienceDraft(): ExperienceDraft {
  return {
    localId: createDraftId('exp'),
    companyName: '',
    title: '',
    employmentType: '',
    location: '',
    startDate: '',
    endDate: '',
    description: '',
  };
}

function mapEducationDraft(entry: any, index: number): EducationDraft {
  return {
    localId: entry?.id ?? `edu-existing-${index}`,
    ...entry,
    instituteName: entry?.instituteName ?? entry?.institution ?? '',
    degree: entry?.degree ?? '',
    fieldOfStudy: entry?.fieldOfStudy ?? entry?.field ?? '',
    startDate: toDateInput(entry?.startDate),
    endDate: toDateInput(entry?.endDate),
    description: entry?.description ?? '',
  };
}

function mapExperienceDraft(entry: any, index: number): ExperienceDraft {
  return {
    localId: entry?.id ?? `exp-existing-${index}`,
    ...entry,
    companyName: entry?.companyName ?? entry?.company ?? '',
    title: entry?.title ?? entry?.role ?? '',
    employmentType: entry?.employmentType ?? '',
    location: entry?.location ?? '',
    startDate: toDateInput(entry?.startDate),
    endDate: toDateInput(entry?.endDate),
    description: entry?.description ?? '',
  };
}

function toDateInput(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value).slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

function isDateInputValid(value?: string) {
  if (!value) return true;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime());
}

function hasValidDateOrder(startDate?: string, endDate?: string) {
  if (!startDate || !endDate || !isDateInputValid(startDate) || !isDateInputValid(endDate)) return true;
  return new Date(`${endDate}T00:00:00.000Z`).getTime() >= new Date(`${startDate}T00:00:00.000Z`).getTime();
}

function splitPhoneNumber(value?: string | null) {
  const raw = String(value ?? '').trim();
  if (!raw) {
    return { countryCode: '+91', phoneNumber: '' };
  }

  const match = raw.match(/^(\+\d{1,4})[\s-]*(\d.*)$/);
  if (match) {
    return {
      countryCode: match[1],
      phoneNumber: match[2].replace(/\D/g, ''),
    };
  }

  return {
    countryCode: '+91',
    phoneNumber: raw.replace(/\D/g, ''),
  };
}

function buildEducationPayload(entry: EducationDraft) {
  return {
    instituteName: String(entry.instituteName ?? '').trim(),
    degree: String(entry.degree ?? '').trim(),
    fieldOfStudy: String(entry.fieldOfStudy ?? '').trim(),
    startDate: entry.startDate || undefined,
    endDate: entry.endDate || undefined,
    description: String(entry.description ?? '').trim() || undefined,
  };
}

function buildExperiencePayload(entry: ExperienceDraft) {
  return {
    companyName: String(entry.companyName ?? '').trim(),
    title: String(entry.title ?? '').trim(),
    employmentType: String(entry.employmentType ?? '').trim() || undefined,
    location: String(entry.location ?? '').trim() || undefined,
    startDate: entry.startDate || undefined,
    endDate: entry.endDate || undefined,
    description: String(entry.description ?? '').trim() || undefined,
  };
}

function isEducationValid(entry: EducationDraft) {
  return Boolean(
    String(entry.instituteName ?? '').trim() &&
    String(entry.degree ?? '').trim() &&
    String(entry.startDate ?? '').trim(),
  );
}

function isExperienceValid(entry: ExperienceDraft) {
  return Boolean(
    String(entry.companyName ?? '').trim() &&
    String(entry.title ?? '').trim() &&
    String(entry.startDate ?? '').trim(),
  );
}

export default function EditProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [saving, setSaving] = useState(false);
  const [countryCodePickerVisible, setCountryCodePickerVisible] = useState(false);
  const [countryCodeSearch, setCountryCodeSearch] = useState('');
  const [education, setEducation] = useState<EducationDraft[]>([]);
  const [experience, setExperience] = useState<ExperienceDraft[]>([]);
  const [originalEducation, setOriginalEducation] = useState<EducationDraft[]>([]);
  const [originalExperience, setOriginalExperience] = useState<ExperienceDraft[]>([]);
  const [educationSelect, setEducationSelect] = useState<{ localId: string; field: EducationSelectField } | null>(null);
  const user = useInternAuthStore(state => state.user);
  const refreshUser = useInternAuthStore(state => state.refreshUser);
  const addToast = useInternUIStore(state => state.addToast);
  const { control, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema) });
  const educationDateOptions = useMemo(() => generateEducationDateOptions(), []);
  const selectedCountryCode = watch('countryCode') || '+91';
  const selectedDialCodeOption = useMemo(
    () => COUNTRY_DIAL_CODE_OPTIONS.find(option => option.dialCode === selectedCountryCode) ?? null,
    [selectedCountryCode],
  );
  const filteredCountryCodeOptions = useMemo(() => {
    const query = countryCodeSearch.trim().toLowerCase();
    if (!query) {
      return COUNTRY_DIAL_CODE_OPTIONS;
    }

    return COUNTRY_DIAL_CODE_OPTIONS.filter(option => (
      option.name.toLowerCase().includes(query) ||
      option.dialCode.includes(query) ||
      option.code.toLowerCase().includes(query)
    ));
  }, [countryCodeSearch]);

  const loadProfile = React.useCallback(() => {
    internUserService.getProfile()
      .then(res => {
        const data: any = (res as any)?.data ?? res;
        const profile = data?.candidateProfile ?? data;
        const nextEducation = Array.isArray(profile?.education)
          ? profile.education.map(mapEducationDraft)
          : [];
        const nextExperience = Array.isArray(profile?.experience)
          ? profile.experience.map(mapExperienceDraft)
          : [];

        reset({
          firstName: profile?.firstName ?? data?.firstName ?? '',
          lastName: profile?.lastName ?? data?.lastName ?? '',
          ...splitPhoneNumber(data?.phone ?? user?.phone ?? ''),
          headline: profile?.headline ?? '',
          bio: profile?.bio ?? '',
          currentLocation: profile?.currentLocation ?? '',
          linkedinUrl: profile?.linkedinUrl ?? '',
          githubUrl: profile?.githubUrl ?? '',
          portfolioUrl: profile?.portfolioUrl ?? '',
        });
        setEducation(nextEducation);
        setExperience(nextExperience);
        setOriginalEducation(nextEducation);
        setOriginalExperience(nextExperience);
      })
      .catch(() => {});
  }, [reset, user?.phone]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useFocusEffect(
    React.useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  const syncEducation = async () => {
    const originalIds = new Set(originalEducation.map(entry => entry.id).filter(Boolean));
    const currentIds = new Set(education.map(entry => entry.id).filter(Boolean));
    const deleteIds = [...originalIds].filter(id => !currentIds.has(id as string));

    await Promise.all(deleteIds.map(id => internUserService.deleteEducation(String(id))));

    const validEntries = education.filter(isEducationValid);
    await Promise.all(validEntries.map(entry => {
      const payload = buildEducationPayload(entry);
      if (entry.id) {
        return internUserService.updateEducation(String(entry.id), payload);
      }
      return internUserService.addEducation(payload);
    }));
  };

  const syncExperience = async () => {
    const originalIds = new Set(originalExperience.map(entry => entry.id).filter(Boolean));
    const currentIds = new Set(experience.map(entry => entry.id).filter(Boolean));
    const deleteIds = [...originalIds].filter(id => !currentIds.has(id as string));

    await Promise.all(deleteIds.map(id => internUserService.deleteExperience(String(id))));

    const validEntries = experience.filter(isExperienceValid);
    await Promise.all(validEntries.map(entry => {
      const payload = buildExperiencePayload(entry);
      if (entry.id) {
        return internUserService.updateExperience(String(entry.id), payload);
      }
      return internUserService.addExperience(payload);
    }));
  };

  const onSubmit = async (data: Form) => {
    const validEducationEntries = education.filter(isEducationValid);
    const incompleteEducation = education.some(entry =>
      [entry.instituteName, entry.degree, entry.fieldOfStudy, entry.startDate, entry.endDate, entry.description]
        .some(value => String(value ?? '').trim()) && !isEducationValid(entry),
    );
    const incompleteExperience = experience.some(entry =>
      [entry.companyName, entry.title, entry.employmentType, entry.location, entry.startDate, entry.endDate, entry.description]
        .some(value => String(value ?? '').trim()) && !isExperienceValid(entry),
    );

    if (incompleteEducation) {
      addToast('Each education entry needs an institute, degree, and start date.', 'warning');
      return;
    }

    if (incompleteExperience) {
      addToast('Each experience entry needs a company, job title, and start date.', 'warning');
      return;
    }

    if (validEducationEntries.length === 0) {
      addToast('Add at least one education entry to complete your profile.', 'warning');
      return;
    }

    const hasInvalidEducationDates = education.some(entry => !isDateInputValid(entry.startDate) || !isDateInputValid(entry.endDate) || !hasValidDateOrder(entry.startDate, entry.endDate));
    if (hasInvalidEducationDates) {
      addToast('Education dates must use YYYY-MM-DD format and end after the start date.', 'warning');
      return;
    }

    const hasInvalidExperienceDates = experience.some(entry => !isDateInputValid(entry.startDate) || !isDateInputValid(entry.endDate) || !hasValidDateOrder(entry.startDate, entry.endDate));
    if (hasInvalidExperienceDates) {
      addToast('Experience dates must use YYYY-MM-DD format and end after the start date.', 'warning');
      return;
    }

    const phone = data.phoneNumber
      ? `${String(data.countryCode || '+91').trim()} ${String(data.phoneNumber).trim()}`
      : undefined;

    setSaving(true);
    try {
      await internUserService.updateProfile({
        ...data,
        phone,
      } as any);
      await syncEducation();
      await syncExperience();
      await refreshUser();
      addToast('Your profile changes have been saved.', 'success');
      navigation.goBack();
    } catch (error: any) {
      addToast(error?.message ?? 'Could not save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const candidateProfile = user?.candidateProfile;
  const displayName = [
    candidateProfile?.firstName ?? user?.firstName ?? '',
    candidateProfile?.lastName ?? user?.lastName ?? '',
  ].filter(Boolean).join(' ').trim() || 'Edit profile';
  const displayHeadline = candidateProfile?.headline || 'Keep your internship profile updated';
  const displayAvatar = candidateProfile?.avatarUrl ?? candidateProfile?.profileImage ?? user?.avatarUrl;
  const isCompact = width < 390;
  const backgroundSummary = useMemo(() => (
    `${education.length} education, ${experience.length} experience`
  ), [education.length, experience.length]);
  const activeEducationOptions = educationSelect?.field === 'degree'
    ? DEGREE_OPTIONS.map(option => ({ label: option, value: option }))
    : educationDateOptions.filter(option => (
      educationSelect?.field === 'startDate' ? option.value !== '' && option.label.endsWith('(Start)') : option.label === 'Present / Ongoing' || option.label.endsWith('(End)')
    )).map(option => ({
      label: option.label.replace(' (Start)', '').replace(' (End)', ''),
      value: option.value,
    }));
  const activeEducationLabel = educationSelect?.field === 'degree'
    ? 'Select degree'
    : educationSelect?.field === 'startDate'
      ? 'Select start date'
      : 'Select end date';

  const updateEducationEntry = (localId: string, patch: Partial<EducationDraft>) => {
    setEducation(prev => prev.map(item => (item.localId === localId ? { ...item, ...patch } : item)));
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Edit Profile"
        subtitle="Update your internship details and recruiter-facing information"
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: INTERN_SPACING['3xl'] + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <InternAvatar
            uri={displayAvatar}
            name={displayName}
            size="xl"
          />
          <View style={styles.heroText}>
            <Text style={styles.heroName}>{displayName}</Text>
            <Text style={styles.heroSubtext}>{user?.email}</Text>
            <Text style={styles.heroHeadline}>{displayHeadline}</Text>
          </View>
          <View style={styles.heroBadge}>
            <Ionicons name="create-outline" size={14} color={INTERN_SEMANTIC.primary} />
            <Text style={styles.heroBadgeText}>Editing</Text>
          </View>
        </View>

        <FormSection title="Personal Info">
          <View style={[styles.row, isCompact && styles.rowCompact]}>
            <View style={[styles.half, isCompact && styles.fullWidth]}>
              <Controller
                control={control}
                name="firstName"
                render={({ field }) => (
                  <InternInput label="First name" value={field.value ?? ''} onChangeText={field.onChange} autoCapitalize="words" error={errors.firstName?.message} />
                )}
              />
            </View>
            <View style={[styles.rowGap, isCompact && styles.rowGapCompact]} />
            <View style={[styles.half, isCompact && styles.fullWidth]}>
              <Controller
                control={control}
                name="lastName"
                render={({ field }) => (
                  <InternInput label="Last name" value={field.value ?? ''} onChangeText={field.onChange} autoCapitalize="words" error={errors.lastName?.message} />
                )}
              />
            </View>
          </View>

          <Controller
            control={control}
            name="headline"
            render={({ field }) => (
              <InternInput label="Headline" placeholder="Software Engineer | React Native Developer" value={field.value ?? ''} onChangeText={field.onChange} error={errors.headline?.message} hint="Shows up below your name (120 chars max)" />
            )}
          />
          <View style={[styles.row, isCompact && styles.rowCompact]}>
            <View style={styles.countryCodeWrap}>
              <SelectInput
                label="Code"
                value={selectedDialCodeOption ? `${selectedDialCodeOption.dialCode}` : selectedCountryCode}
                description={selectedDialCodeOption?.name}
                placeholder="+91"
                onPress={() => setCountryCodePickerVisible(true)}
                error={errors.countryCode?.message}
              />
            </View>
            <View style={[styles.rowGap, isCompact && styles.rowGapCompact]} />
            <View style={[styles.phoneWrap, isCompact && styles.fullWidth]}>
              <Controller
                control={control}
                name="phoneNumber"
                render={({ field }) => (
                  <InternInput label="Phone number" placeholder="9876543210" value={field.value ?? ''} onChangeText={field.onChange} keyboardType="phone-pad" error={errors.phoneNumber?.message} />
                )}
              />
            </View>
          </View>
          <Controller
            control={control}
            name="currentLocation"
            render={({ field }) => (
              <InternInput label="Current location" placeholder="Mumbai, India" value={field.value ?? ''} onChangeText={field.onChange} leftIcon="location-outline" error={errors.currentLocation?.message} />
            )}
          />
          <Controller
            control={control}
            name="bio"
            render={({ field }) => (
              <InternInput label="Bio" placeholder="Tell recruiters about yourself..." value={field.value ?? ''} onChangeText={field.onChange} multiline numberOfLines={4} error={errors.bio?.message} hint="500 characters max" />
            )}
          />
        </FormSection>

        <FormSection title="Background" subtitle={backgroundSummary}>
          <SectionHeaderRow
            title="Education"
            actionLabel="Add Education"
            onPress={() => setEducation(prev => [...prev, emptyEducationDraft()])}
          />
          {education.length === 0 ? (
            <Text style={styles.emptySectionText}>No education entries added yet.</Text>
          ) : (
            education.map((entry, index) => (
              <EntryCard
                key={entry.localId}
                title={`Education ${index + 1}`}
                onRemove={() => setEducation(prev => prev.filter(item => item.localId !== entry.localId))}>
                <InternInput
                  label="Institute"
                  value={String(entry.instituteName ?? '')}
                  onChangeText={value => setEducation(prev => prev.map(item => item.localId === entry.localId ? { ...item, instituteName: value } : item))}
                />
                <EducationSelectInput
                  label="Degree"
                  value={String(entry.degree ?? '')}
                  placeholder="Select degree"
                  onPress={() => setEducationSelect({ localId: entry.localId, field: 'degree' })}
                />
                <InternInput
                  label="Field of study"
                  value={String(entry.fieldOfStudy ?? '')}
                  onChangeText={value => setEducation(prev => prev.map(item => item.localId === entry.localId ? { ...item, fieldOfStudy: value } : item))}
                />
                <View style={[styles.row, isCompact && styles.rowCompact]}>
                  <View style={[styles.half, isCompact && styles.fullWidth]}>
                    <EducationSelectInput
                      label="Start date"
                      placeholder="Select start date"
                      value={String(entry.startDate ?? '')}
                      displayValue={formatMonthLabel(String(entry.startDate ?? ''))}
                      onPress={() => setEducationSelect({ localId: entry.localId, field: 'startDate' })}
                    />
                  </View>
                  <View style={[styles.rowGap, isCompact && styles.rowGapCompact]} />
                  <View style={[styles.half, isCompact && styles.fullWidth]}>
                    <EducationSelectInput
                      label="End date"
                      placeholder="Select end date"
                      value={String(entry.endDate ?? '')}
                      displayValue={entry.endDate ? formatMonthLabel(String(entry.endDate ?? '')) : ''}
                      onPress={() => setEducationSelect({ localId: entry.localId, field: 'endDate' })}
                    />
                  </View>
                </View>
                <InternInput
                  label="Description"
                  value={String(entry.description ?? '')}
                  onChangeText={value => setEducation(prev => prev.map(item => item.localId === entry.localId ? { ...item, description: value } : item))}
                  multiline
                  numberOfLines={3}
                />
              </EntryCard>
            ))
          )}

          <SectionHeaderRow
            title="Experience"
            actionLabel="Add Experience"
            onPress={() => setExperience(prev => [...prev, emptyExperienceDraft()])}
          />
          {experience.length === 0 ? (
            <Text style={styles.emptySectionText}>No experience entries added yet.</Text>
          ) : (
            experience.map((entry, index) => (
              <EntryCard
                key={entry.localId}
                title={`Experience ${index + 1}`}
                onRemove={() => setExperience(prev => prev.filter(item => item.localId !== entry.localId))}>
                <InternInput
                  label="Company"
                  value={String(entry.companyName ?? '')}
                  onChangeText={value => setExperience(prev => prev.map(item => item.localId === entry.localId ? { ...item, companyName: value } : item))}
                />
                <InternInput
                  label="Job title"
                  value={String(entry.title ?? '')}
                  onChangeText={value => setExperience(prev => prev.map(item => item.localId === entry.localId ? { ...item, title: value } : item))}
                />
                <View style={[styles.row, isCompact && styles.rowCompact]}>
                  <View style={[styles.half, isCompact && styles.fullWidth]}>
                    <InternInput
                      label="Employment type"
                      placeholder="Full-time / Internship"
                      value={String(entry.employmentType ?? '')}
                      onChangeText={value => setExperience(prev => prev.map(item => item.localId === entry.localId ? { ...item, employmentType: value } : item))}
                    />
                  </View>
                  <View style={[styles.rowGap, isCompact && styles.rowGapCompact]} />
                  <View style={[styles.half, isCompact && styles.fullWidth]}>
                    <InternInput
                      label="Location"
                      value={String(entry.location ?? '')}
                      onChangeText={value => setExperience(prev => prev.map(item => item.localId === entry.localId ? { ...item, location: value } : item))}
                    />
                  </View>
                </View>
                <View style={[styles.row, isCompact && styles.rowCompact]}>
                  <View style={[styles.half, isCompact && styles.fullWidth]}>
                    <InternInput
                      label="Start date"
                      placeholder="2025-01-01"
                      value={String(entry.startDate ?? '')}
                      onChangeText={value => setExperience(prev => prev.map(item => item.localId === entry.localId ? { ...item, startDate: value } : item))}
                    />
                  </View>
                  <View style={[styles.rowGap, isCompact && styles.rowGapCompact]} />
                  <View style={[styles.half, isCompact && styles.fullWidth]}>
                    <InternInput
                      label="End date"
                      placeholder="2025-08-30"
                      value={String(entry.endDate ?? '')}
                      onChangeText={value => setExperience(prev => prev.map(item => item.localId === entry.localId ? { ...item, endDate: value } : item))}
                    />
                  </View>
                </View>
                <InternInput
                  label="Description"
                  value={String(entry.description ?? '')}
                  onChangeText={value => setExperience(prev => prev.map(item => item.localId === entry.localId ? { ...item, description: value } : item))}
                  multiline
                  numberOfLines={3}
                />
              </EntryCard>
            ))
          )}
        </FormSection>

        <FormSection title="Social Links">
          <Controller
            control={control}
            name="linkedinUrl"
            render={({ field }) => (
              <InternInput label="LinkedIn" placeholder="https://linkedin.com/in/..." value={field.value ?? ''} onChangeText={field.onChange} leftIcon="logo-linkedin" keyboardType="url" autoCapitalize="none" error={errors.linkedinUrl?.message} />
            )}
          />
          <Controller
            control={control}
            name="githubUrl"
            render={({ field }) => (
              <InternInput label="GitHub" placeholder="https://github.com/..." value={field.value ?? ''} onChangeText={field.onChange} leftIcon="logo-github" keyboardType="url" autoCapitalize="none" error={errors.githubUrl?.message} />
            )}
          />
          <Controller
            control={control}
            name="portfolioUrl"
            render={({ field }) => (
              <InternInput label="Portfolio / Website" placeholder="https://yoursite.com" value={field.value ?? ''} onChangeText={field.onChange} leftIcon="globe-outline" keyboardType="url" autoCapitalize="none" error={errors.portfolioUrl?.message} />
            )}
          />
        </FormSection>

        <InternButton title="Save Changes" onPress={handleSubmit(onSubmit)} isLoading={saving} fullWidth size="lg" style={styles.saveButton} />
      </ScrollView>

      <Modal visible={Boolean(educationSelect)} transparent animationType="fade" onRequestClose={() => setEducationSelect(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.selectModalCard}>
            <Text style={styles.modalTitle}>{activeEducationLabel}</Text>
            <ScrollView style={styles.selectOptionsScroll} showsVerticalScrollIndicator={false}>
              {activeEducationOptions.map(option => (
                <TouchableOpacity
                  key={`${educationSelect?.field}-${option.value || 'empty'}-${option.label}`}
                  style={styles.selectOptionRow}
                  onPress={() => {
                    if (!educationSelect) return;
                    updateEducationEntry(educationSelect.localId, {
                      [educationSelect.field]: option.value,
                    } as Partial<EducationDraft>);
                    setEducationSelect(null);
                  }}
                  activeOpacity={0.85}>
                  <Text style={styles.selectOptionText}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <InternButton title="Close" onPress={() => setEducationSelect(null)} variant="outline" fullWidth />
          </View>
        </View>
      </Modal>

      <Modal
        visible={countryCodePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setCountryCodePickerVisible(false);
          setCountryCodeSearch('');
        }}>
        <View style={styles.modalOverlay}>
          <View style={styles.selectModalCard}>
            <Text style={styles.modalTitle}>Select country code</Text>
            <TextInput
              style={styles.countrySearchInput}
              placeholder="Search country or code"
              placeholderTextColor={INTERN_SEMANTIC.textTertiary}
              value={countryCodeSearch}
              onChangeText={setCountryCodeSearch}
              autoCapitalize="words"
            />
            <ScrollView style={styles.selectOptionsScroll} showsVerticalScrollIndicator={false}>
              {filteredCountryCodeOptions.map(option => {
                const isSelected = option.dialCode === selectedCountryCode;
                return (
                  <TouchableOpacity
                    key={`${option.code}-${option.dialCode}`}
                    style={[styles.countryOptionRow, isSelected && styles.countryOptionRowSelected]}
                    onPress={() => {
                      setValue('countryCode', option.dialCode, { shouldDirty: true, shouldValidate: true });
                      setCountryCodePickerVisible(false);
                      setCountryCodeSearch('');
                    }}
                    activeOpacity={0.85}>
                    <View style={styles.countryOptionCopy}>
                      <Text style={styles.countryOptionName}>{option.name}</Text>
                      <Text style={styles.countryOptionMeta}>{option.code}</Text>
                    </View>
                    <Text style={styles.countryOptionCode}>{option.dialCode}</Text>
                  </TouchableOpacity>
                );
              })}
              {filteredCountryCodeOptions.length === 0 ? (
                <Text style={styles.emptyCountrySearchText}>No country code found.</Text>
              ) : null}
            </ScrollView>
            <InternButton title="Close" onPress={() => {
              setCountryCodePickerVisible(false);
              setCountryCodeSearch('');
            }} variant="outline" fullWidth />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function FormSection({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <View style={styles.formSection}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

function SectionHeaderRow({ title, actionLabel, onPress }: { title: string; actionLabel: string; onPress: () => void }) {
  return (
    <View style={styles.sectionActionRow}>
      <Text style={styles.subsectionTitle}>{title}</Text>
      <TouchableOpacity style={styles.addButton} onPress={onPress} activeOpacity={0.8}>
        <Ionicons name="add" size={14} color={INTERN_SEMANTIC.primary} />
        <Text style={styles.addButtonText}>{actionLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

function EntryCard({ title, onRemove, children }: { title: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <View style={styles.entryCard}>
      <View style={styles.entryHeader}>
        <Text style={styles.entryTitle}>{title}</Text>
        <TouchableOpacity onPress={onRemove} activeOpacity={0.8} style={styles.removeButton}>
          <Ionicons name="trash-outline" size={16} color={INTERN_SEMANTIC.error} />
          <Text style={styles.removeButtonText}>Remove</Text>
        </TouchableOpacity>
      </View>
      {children}
    </View>
  );
}

function EducationSelectInput({
  label,
  value,
  displayValue,
  placeholder,
  onPress,
}: {
  label: string;
  value?: string;
  displayValue?: string;
  placeholder: string;
  onPress: () => void;
}) {
  const text = displayValue ?? value ?? '';

  return (
    <View style={styles.selectInputWrap}>
      <Text style={styles.selectInputLabel}>{label}</Text>
      <TouchableOpacity style={styles.selectInputField} onPress={onPress} activeOpacity={0.85}>
        <Text style={text ? styles.selectInputValue : styles.selectInputPlaceholder}>
          {text || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={INTERN_SEMANTIC.textTertiary} />
      </TouchableOpacity>
    </View>
  );
}

function SelectInput({
  label,
  value,
  description,
  placeholder,
  onPress,
  error,
}: {
  label: string;
  value?: string;
  description?: string | null;
  placeholder: string;
  onPress: () => void;
  error?: string;
}) {
  return (
    <View style={styles.selectInputWrap}>
      <Text style={styles.selectInputLabel}>{label}</Text>
      <TouchableOpacity
        style={[styles.selectInputField, error ? styles.selectInputError : null]}
        onPress={onPress}
        activeOpacity={0.85}>
        <View style={styles.selectInputCopy}>
          <Text style={value ? styles.selectInputValue : styles.selectInputPlaceholder}>
            {value || placeholder}
          </Text>
          {description ? <Text style={styles.selectInputDescription}>{description}</Text> : null}
        </View>
        <Ionicons name="chevron-down" size={18} color={INTERN_SEMANTIC.textTertiary} />
      </TouchableOpacity>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  content: { paddingHorizontal: INTERN_SPACING.base, paddingTop: INTERN_SPACING.base },
  heroCard: {
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    borderWidth: 1,
    borderColor: INTERN_COLORS.navy[100],
    ...INTERN_SHADOW.sm,
  },
  heroText: { marginTop: INTERN_SPACING.md },
  heroName: {
    fontSize: INTERN_FONT_SIZE.xl,
    fontWeight: INTERN_FONT_WEIGHT.extrabold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  heroSubtext: {
    marginTop: 4,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textTertiary,
  },
  heroHeadline: {
    marginTop: INTERN_SPACING.xs,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textSecondary,
    lineHeight: INTERN_FONT_SIZE.sm * 1.5,
  },
  heroBadge: {
    marginTop: INTERN_SPACING.md,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: INTERN_SPACING.sm,
    paddingVertical: 6,
    borderRadius: INTERN_RADIUS.full,
    backgroundColor: INTERN_COLORS.navy[50],
  },
  heroBadgeText: {
    fontSize: INTERN_FONT_SIZE.xs,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.primary,
  },
  formSection: { backgroundColor: INTERN_SEMANTIC.surface, borderRadius: INTERN_RADIUS.xl, padding: INTERN_SPACING.base, marginBottom: INTERN_SPACING.md, ...INTERN_SHADOW.sm },
  sectionTitle: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary },
  sectionSubtitle: { marginTop: 4, marginBottom: INTERN_SPACING.md, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary },
  row: { flexDirection: 'row' },
  rowCompact: { flexDirection: 'column' },
  half: { flex: 1 },
  countryCodeWrap: { width: 132 },
  phoneWrap: { flex: 1 },
  fullWidth: { width: '100%' },
  rowGap: { width: INTERN_SPACING.sm },
  rowGapCompact: { width: 0, height: INTERN_SPACING.xs },
  selectInputWrap: { marginBottom: INTERN_SPACING.md },
  selectInputLabel: {
    marginBottom: 8,
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.medium,
    color: INTERN_SEMANTIC.textPrimary,
  },
  selectInputField: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    borderRadius: INTERN_RADIUS.lg,
    backgroundColor: INTERN_SEMANTIC.surface,
    paddingHorizontal: INTERN_SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectInputCopy: {
    flex: 1,
    marginRight: INTERN_SPACING.sm,
  },
  selectInputValue: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
  selectInputPlaceholder: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textTertiary,
  },
  selectInputDescription: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  selectInputError: {
    borderColor: INTERN_SEMANTIC.error,
  },
  sectionActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: INTERN_SPACING.sm,
    marginBottom: INTERN_SPACING.md,
  },
  subsectionTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: INTERN_SPACING.sm,
    paddingVertical: 6,
    borderRadius: INTERN_RADIUS.full,
    backgroundColor: INTERN_COLORS.navy[50],
  },
  addButtonText: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.primary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  entryCard: {
    backgroundColor: INTERN_SEMANTIC.background,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.md,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    marginBottom: INTERN_SPACING.md,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: INTERN_SPACING.sm,
  },
  entryTitle: {
    fontSize: INTERN_FONT_SIZE.sm,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  removeButtonText: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.error,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  emptySectionText: {
    marginBottom: INTERN_SPACING.md,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textTertiary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    padding: INTERN_SPACING.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectModalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.xl,
    padding: INTERN_SPACING.base,
    ...INTERN_SHADOW.xl,
  },
  modalTitle: {
    fontSize: INTERN_FONT_SIZE.lg,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  selectOptionsScroll: {
    marginTop: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.base,
  },
  selectOptionRow: {
    paddingVertical: INTERN_SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.border,
  },
  selectOptionText: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
  countrySearchInput: {
    marginTop: INTERN_SPACING.base,
    minHeight: 52,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    borderRadius: INTERN_RADIUS.lg,
    backgroundColor: INTERN_SEMANTIC.background,
    paddingHorizontal: INTERN_SPACING.md,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
  },
  countryOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: INTERN_SPACING.md,
    paddingVertical: INTERN_SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.border,
  },
  countryOptionRowSelected: {
    backgroundColor: INTERN_COLORS.navy[50],
  },
  countryOptionCopy: {
    flex: 1,
  },
  countryOptionName: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
  countryOptionMeta: {
    marginTop: 2,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  countryOptionCode: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.primary,
    fontWeight: INTERN_FONT_WEIGHT.semibold,
  },
  emptyCountrySearchText: {
    paddingVertical: INTERN_SPACING.lg,
    textAlign: 'center',
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textTertiary,
  },
  errorText: {
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.error,
    marginTop: 4,
  },
  saveButton: { marginTop: INTERN_SPACING.sm, marginBottom: INTERN_SPACING.lg },
});
