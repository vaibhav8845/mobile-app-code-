import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  Image,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../constants/theme';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useNavigation} from '@react-navigation/native';
import {RootStackParamList, ResumeData} from '../types';
import * as DocumentPicker from '@react-native-documents/picker';
import {apiService} from '../services/api';
import Toast from 'react-native-toast-message';
import { useAIConsent } from '../hooks/useAIConsent';
import { ConsentModal } from '../components';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type ModifyResumeNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'ModifyResume'
>;

const ModifyResumeScreen = () => {
  const navigation = useNavigation<ModifyResumeNavigationProp>();
  const insets = useSafeAreaInsets();

  const [jobUrl, setJobUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [activeTab, setActiveTab] = useState<'url' | 'manual'>('url');
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [isFetching, setIsFetching] = useState(false);
  const {hasConsented, saveConsent} = useAIConsent();
  const [showConsentModal, setShowConsentModal] = useState(false);

  const handleBack = () => navigation.goBack();
  const handleFetch = async () => {
    if (!jobUrl.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Invalid URL',
        text2: 'Please enter a valid job URL',
      });
      return;
    }

    setIsFetching(true);

    try {
      const response = await fetch('https://jdscraper.interviewaxis.com/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: jobUrl }),
      });

      const data = await response.json();

      if (data.status === 'success') {
        setJobDescription(data.data.job_description);
        setActiveTab('manual');
        Toast.show({
          type: 'success',
          text1: 'Job Description Fetched',
          text2: 'Description loaded in manual tab',
        });
      } else {
        throw new Error('Failed to fetch job description');
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Fetch Failed',
        text2: 'Unable to fetch job description. Please try again.',
      });
    } finally {
      setIsFetching(false);
    }
  };
  
  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.pdf, DocumentPicker.types.doc, DocumentPicker.types.docx],
        copyTo: 'cachesDirectory',
      });
      
      if (result && result[0]) {
        const file = result[0];
        setSelectedFile(file);
        Toast.show({
          type: 'success',
          text1: 'File Selected',
          text2: `${file.name} selected successfully`,
        });
      }
    } catch (err: any) {
      if (err.code === 'DOCUMENT_PICKER_CANCELED') {
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Failed to pick document',
        });
      }
    }
  };

  const parseExtractedText = (text: string | undefined) => {
    if (!text) return {};
    try {
      const cleaned = text.replace(/\f/g, '\n');
      const lines = cleaned
        .split(/\n+/)
        .map(l => l.trim())
        .filter(l => l.length > 0);

      const joined = lines.join('\n');

      // Helpers
      const extractEmail = (t: string) => {
        const m = t.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
        return m ? m[0] : '';
      };
      const extractUrl = (t: string) => {
        const m = t.match(/https?:\/\/[^\s)]+/i);
        return m ? m[0] : '';
      };
      const extractPhone = (t: string) => {
        const m = t.match(/(\+?\d[\d\s().-]{6,}\d)/);
        return m ? m[0].trim() : '';
      };

      const getSection = (sectionName: string) => {
        const idx = lines.findIndex(l => new RegExp('^' + sectionName + '$', 'i').test(l));
        if (idx === -1) return '';
        // gather until next major section header (all words capitalized or known headers)
        const stopHeaders = ['Experience', 'Education', 'Projects', 'Certifications', 'Skills', 'Languages', 'References', 'Summary', 'Pro\u00ADfiles', 'Interests'];
        const out: string[] = [];
        for (let i = idx + 1; i < lines.length; i++) {
          const l = lines[i];
          if (stopHeaders.some(h => new RegExp('^' + h + '$', 'i').test(l))) break;
          out.push(l);
        }
        return out.join('\n');
      };

      const basics: any = {};
      basics.fullName = lines[0] || '';
      basics.headline = lines[1] || '';

      // Search for a line containing contact info
      const contactLine = lines.find(l => /@|https?:\/\/|\+?\d{6,}|\u{1F4CD}/u.test(l));
      if (contactLine) {
        basics.email = extractEmail(contactLine) || '';
        basics.phone = extractPhone(contactLine) || '';
        basics.website = extractUrl(contactLine) || '';
        // try to extract location from contact line by removing other pieces
        let loc = contactLine
          .replace(basics.email || '', '')
          .replace(basics.phone || '', '')
          .replace(basics.website || '', '')
          .replace(/📍|\u{1F4CD}/gu, '')
          .replace(/📞|📧|🔗/gu, '')
          .trim();
        basics.location = loc;
      }

      // Profiles (LinkedIn/GitHub)
      const profiles: any[] = [];
      // pattern: username (LinkedIn) or username (GitHub)
      const inlineMatches = joined.match(/(\b[\w.-]{2,}\b)\s*\(?\s*(LinkedIn|GitHub)\s*\)?/gi);
      if (inlineMatches) {
        inlineMatches.forEach(im => {
          const m = im.match(/(\b[\w.-]{2,}\b)\s*\(?\s*(LinkedIn|GitHub)\s*\)?/i);
          if (m) {
            const username = m[1];
            const network = m[2];
            profiles.push({network, username, url: ''});
          }
        });
      }

      // pattern: LinkedIn johndoe or LinkedIn: johndoe
      const tokenMatches = joined.match(/(LinkedIn|GitHub)[:]?\s*([^\s\n,;]+)/gi);
      if (tokenMatches) {
        tokenMatches.forEach(tk => {
          const m = tk.match(/(LinkedIn|GitHub)[:]?\s*([^\s\n,;]+)/i);
          if (m) {
            const network = m[1];
            const username = m[2].replace(/[()]/g, '').trim();
            profiles.push({network, username, url: ''});
          }
        });
      }

      // pattern: explicit profile urls
      const urlMatches = joined.match(/https?:\/\/(?:www\.)?(linkedin\.com\/[\S]*|github\.com\/[\S]*)/gi) || [];
      urlMatches.forEach(u => {
        const uname = u.split('/').pop() || u;
        const network = /linkedin\.com/i.test(u) ? 'LinkedIn' : /github\.com/i.test(u) ? 'GitHub' : 'Profile';
        profiles.push({network, username: decodeURIComponent(uname.replace(/\?.*$/, '')), url: u});
      });

      // dedupe profiles by username+network
      const seen = new Set();
      const dedupedProfiles: any[] = [];
      profiles.forEach(p => {
        const key = `${(p.network||'').toLowerCase()}::${(p.username||'').toLowerCase()}`;
        if (p.username && !seen.has(key)) {
          seen.add(key);
          dedupedProfiles.push(p);
        }
      });

      // replace profiles with deduped
      const finalProfiles = dedupedProfiles;

      // Summary
      let summary = getSection('Summary') || '';
      // fallback: take the paragraph directly after the headline (usually index 2)
      if (!summary) {
        const headerIdx = 1; // headline at lines[1]
        const nextPara = [] as string[];
        for (let i = headerIdx + 1; i < lines.length; i++) {
          const l = lines[i];
          if (/^(Experience|Education|Projects|Skills|Certifications|Languages|References)$/i.test(l)) break;
          if (l) nextPara.push(l);
          // stop if paragraph length > 20 words
          if (nextPara.join(' ').split('\s+').length > 20) break;
        }
        summary = nextPara.join(' ');
      }

      // Languages
      const languagesLine = lines.find(l => /Languages/i.test(l));
      const languages: string[] = [];
      if (languagesLine) {
        const parts = languagesLine.split(/[•|\u2022|,]/).map(p => p.trim()).filter(Boolean);
        parts.forEach(p => {
          if (!/languages/i.test(p)) languages.push(p);
        });
      } else {
        // try to find line that looks like language list
        const langCandidate = lines.find(l => /(Native|Professional|Basic|Fluent)/i.test(l));
        if (langCandidate) {
          langCandidate.split(/[•|\u2022|,]/).map(s => s.trim()).forEach(p => p && languages.push(p));
        }
      }

      // Education
      const eduText = getSection('Education');
      const education: any[] = [];
      if (eduText) {
        const chunks = eduText.split(/\n\n|\n(?=[A-Z][a-z])/).map(s => s.trim()).filter(Boolean);
        chunks.forEach((chunk, i) => {
          const parts = chunk.split(/\n/).map(s => s.trim()).filter(Boolean);
          education.push({
            id: `edu-auto-${i}`,
            institution: parts[0] || '',
            degree: parts.find(p => /Bachelor|Master|B\.|M\.|BS|BA|PhD|Doctor/i) || '',
            location: parts.find(p => /,\s*[A-Za-z]{2,}/) || '',
            dateRange: parts.find(p => /\d{4}/) || '',
            startDate: '',
            endDate: '',
            current: false,
            description: parts.slice(1).join(' '),
          });
        });
      }

      // Experience
      const expText = getSection('Experience');
      const experience: any[] = [];
      if (expText) {
        // split by blank lines
        const blocks = expText.split(/\n\n+/).map(s => s.trim()).filter(Boolean);
        blocks.forEach((blk, idx) => {
          const linesBlk = blk.split(/\n/).map(s => s.trim()).filter(Boolean);
          const bullets = linesBlk.filter(l => /•|\u2022/.test(l) || /^[-*]/.test(l));
          const nonBullets = linesBlk.filter(l => !bullets.includes(l));
          experience.push({
            id: `exp-auto-${idx}`,
            company: nonBullets[0] || '',
            position: nonBullets[1] || '',
            location: nonBullets.find((l, i) => i > 1) || '',
            dateRange: '',
            startDate: '',
            endDate: '',
            current: false,
            description: bullets.join(' '),
          });
        });
      }

      // Projects
      const projText = getSection('Projects');
      const projects: any[] = [];
      if (projText) {
        const blocks = projText.split(/\n\n+/).map(s => s.trim()).filter(Boolean);
        blocks.forEach((blk, idx) => {
          const parts = blk.split(/\n/).map(s => s.trim()).filter(Boolean);
          projects.push({id: `proj-${idx}`, name: parts[0] || '', role: parts[1] || '', description: parts.slice(2).join(' ')});
        });
      }

      // Certifications
      const certText = getSection('Certi') || getSection('Certifications');
      const certifications: any[] = [];
      if (certText) {
        const parts = certText.split(/\n/).map(s => s.trim()).filter(Boolean);
        for (let i = 0; i < parts.length; i += 3) {
          certifications.push({id: `cert-auto-${i}`, name: parts[i] || '', issuer: parts[i + 1] || '', date: parts[i + 2] || ''});
        }
      }

      return {
        basics,
        profiles: finalProfiles,
        summary,
        languages,
        education,
        experience,
        projects,
        certifications,
      };
    } catch (e) {
      return {};
    }
  };

  const transformExtractedDataToResumeData = (apiData: any, rawText?: string): Partial<ResumeData> => {
    
    // Handle both old format (flat) and new format (with sections)
    const sections = apiData.sections || apiData;
    const basics = apiData.basics || {};
    
    const transformed: Partial<ResumeData> = {
      basics: {
        fullName: '',
        email: '',
        phone: '',
        location: '',
        website: '',
        headline: '',
        summary: '',
      },
      experience: [],
      education: [],
      skills: [],
      certifications: [],
      awards: [],
      projects: [],
      languages: [],
      interests: [],
      volunteer: [],
      publications: [],
      references: [],
      // Additional fields for job description matching
      suggestedMissions: [],
      currentSkills: [],
      missingSkills: [],
    };

    // Transform basics if available
    if (basics && !basics.error) {
      transformed.basics = {
        fullName: basics.name || '',
        email: basics.email || '',
        phone: basics.phone || '',
        location: basics.location?.address || basics.location || '',
        website: basics.url?.href || '',
        headline: basics.headline || '',
        summary: sections.summary?.content || basics.summary || '',
      };
    }

    // Transform experience if available
    const experience = sections.experience;
    if (experience && !experience.error && experience.items) {
      transformed.experience = experience.items.map((exp: any, index: number) => ({
        id: `exp-${index}`,
        company: exp.company || '',
        position: exp.position || '',
        location: exp.location || '',
        website: exp.url || '',
        dateRange: exp.date || '',
        startDate: exp.date?.split(' – ')?.[0] || exp.date?.split(' - ')?.[0] || '',
        endDate: exp.date?.split(' – ')?.[1] || exp.date?.split(' - ')?.[1] || '',
        current: false,
        description: exp.summary || '',
        missions: exp.missions || [],
        visible: exp.visible !== false,
      }));
    }

    // Transform education if available
    const education = sections.education;
    if (education && !education.error && education.items) {
      transformed.education = education.items.map((edu: any, index: number) => ({
        id: `edu-${index}`,
        institution: edu.institution || '',
        degree: edu.studyType || edu.degree || '',
        field: edu.area || edu.field || '',
        location: edu.location || '',
        website: edu.url || '',
        dateRange: edu.date || '',
        startDate: edu.date?.split(' – ')?.[0] || edu.date?.split(' - ')?.[0] || '',
        endDate: edu.date?.split(' – ')?.[1] || edu.date?.split(' - ')?.[1] || '',
        current: false,
        gpa: edu.score || '',
        description: edu.summary || '',
      }));
    }

    // Transform skills if available
    const skills = sections.skills;
    if (skills && !skills.error && skills.items) {
      transformed.skills = skills.items.map((skill: any, index: number) => ({
        id: `skill-${index}`,
        name: skill.name || '',
        level: skill.level || 'Intermediate',
        keywords: skill.keywords || [],
        description: skill.description || '',
        visible: skill.visible !== false,
      }));
    }

    // Transform languages if available
    const languages = sections.languages;
    if (languages && !languages.error && languages.items) {
      transformed.languages = languages.items.map((lang: any) => {
        const level = lang.proficiency || lang.level || 'Intermediate';
        return `${lang.name || ''} (${level})`;
      });
    } else {
      transformed.languages = [];
    }

    // Transform certifications if available
    const certifications = sections.certifications || sections.certificate;
    if (certifications && !certifications.error && certifications.items) {
      transformed.certifications = certifications.items.map((cert: any, index: number) => ({
        id: `cert-${index}`,
        name: cert.name || '',
        issuer: cert.issuer || '',
        date: cert.date || '',
        url: cert.url || '',
        summary: cert.summary || cert.description || '',
      }));
    }

    // Transform awards if available
    const awards = sections.awards;
    if (awards && !awards.error && awards.items) {
      transformed.awards = awards.items.map((award: any, index: number) => ({
        id: `award-${index}`,
        title: award.name || award.title || '',
        awarder: award.issuer || award.awarder || '',
        date: award.date || '',
        summary: award.description || award.summary || '',
      }));
    }

    // Transform publications if available
    const publications = sections.publications;
    if (publications && !publications.error && publications.items) {
      transformed.publications = publications.items.map((pub: any, index: number) => ({
        id: `pub-${index}`,
        name: pub.name || '',
        publisher: pub.publisher || '',
        date: pub.releaseDate || pub.date || '',
        url: pub.url || '',
        summary: pub.summary || '',
      }));
    }

    // Transform volunteer if available
    const volunteer = sections.volunteer;
    if (volunteer && !volunteer.error && volunteer.items) {
      transformed.volunteer = volunteer.items.map((vol: any, index: number) => ({
        id: `vol-${index}`,
        organization: vol.organization || '',
        position: vol.position || '',
        date: vol.date || '',
        location: vol.location || '',
        website: vol.url || '',
        summary: vol.summary || '',
      }));
    }

    // Transform interests if available
    const interests = sections.interests;
    if (interests && !interests.error && interests.items) {
      transformed.interests = interests.items.map((interest: any, index: number) => ({
        id: `interest-${index}`,
        name: interest.name || '',
        keywords: interest.keywords || [],
      }));
    }

    // Transform projects if available
    const projects = sections.projects;
    if (projects && !projects.error && projects.items) {
      transformed.projects = projects.items.map((proj: any, index: number) => ({
        id: `proj-${index}`,
        name: proj.name || '',
        description: proj.description || '',
        skills: proj.skills || [],
        url: proj.url || '',
        date: proj.date || '',
      }));
    }

    // Transform references if available
    const references = sections.references;
    if (references && !references.error && references.items) {
      transformed.references = references.items.map((ref: any, index: number) => ({
        id: `ref-${index}`,
        name: ref.name || '',
        email: ref.email || '',
        phone: ref.tel || ref.phone || '',
        relationship: ref.relationship || '',
      }));
    }

    // Transform suggested_missions (job description matching feedback)
    const suggestedMissions = sections.suggested_missions;
    if (suggestedMissions && suggestedMissions.items) {
      transformed.suggestedMissions = suggestedMissions.items;
    }

    // Transform current_skills
    const currentSkills = sections.current_skills;
    if (currentSkills && currentSkills.items) {
      transformed.currentSkills = currentSkills.items.map((skill: any, index: number) => ({
        id: `current-skill-${index}`,
        name: skill.name || '',
        level: skill.level || 'Intermediate',
        visible: skill.visible !== false,
      }));
    }

    // Transform missing_skills
    const missingSkills = sections.missing_skills;
    if (missingSkills && missingSkills.items) {
      transformed.missingSkills = missingSkills.items.map((skill: any, index: number) => ({
        id: `missing-skill-${index}`,
        name: skill.name || '',
        level: skill.level || 'Intermediate',
        visible: skill.visible !== false,
      }));
    }

    // If some sections are missing in structured API data, attempt to parse raw extracted text
    if (rawText) {
      try {
        const parsed = parseExtractedText(rawText);

        // Fill basics if empty
        if (transformed.basics) {
          transformed.basics.fullName = transformed.basics.fullName || parsed.basics?.fullName || '';
          transformed.basics.headline = transformed.basics.headline || parsed.basics?.headline || '';
          transformed.basics.email = transformed.basics.email || parsed.basics?.email || '';
          transformed.basics.phone = transformed.basics.phone || parsed.basics?.phone || '';
          transformed.basics.website = transformed.basics.website || parsed.basics?.website || '';
          transformed.basics.location = transformed.basics.location || parsed.basics?.location || '';
          transformed.basics.summary = transformed.basics.summary || parsed.summary || '';
        }

        // Profiles
        if (parsed.profiles && parsed.profiles.length && transformed.basics) {
          transformed.basics.profiles = (transformed.basics.profiles || []).concat(parsed.profiles.map((p: any) => ({network: p.network || 'Profile', username: p.username || '', url: p.url || ''})));
        }

        // Languages
        if ((!transformed.languages || transformed.languages.length === 0) && parsed.languages && parsed.languages.length) {
          transformed.languages = parsed.languages;
        }

        // Education
        if ((!transformed.education || transformed.education.length === 0) && parsed.education && parsed.education.length) {
          transformed.education = parsed.education;
        }

        // Experience
        if ((!transformed.experience || transformed.experience.length === 0) && parsed.experience && parsed.experience.length) {
          transformed.experience = parsed.experience;
        }

        // Projects
        if ((!transformed.projects || transformed.projects.length === 0) && parsed.projects && parsed.projects.length) {
          transformed.projects = parsed.projects;
        }

        // Certifications
        if ((!transformed.certifications || transformed.certifications.length === 0) && parsed.certifications && parsed.certifications.length) {
          transformed.certifications = parsed.certifications;
        }
      } catch (e) {
      }
    }
    return transformed;
  };

  const handleNext = async () => {
    if (!hasConsented) {
      setShowConsentModal(true);
      return;
    }
    if (!selectedFile) {
      Toast.show({
        type: 'error',
        text1: 'No File Selected',
        text2: 'Please upload a resume file first',
      });
      return;
    }

    // Navigate to TemplateSelection with file and job description
    // This will show only 3 templates and then go to ResumeModifier
    navigation.navigate('TemplateSelection', {
      title: 'Modified Resume', // Default title
      slug: `modified-resume-${Date.now()}`, // Generate unique slug
      file: selectedFile,
      jobDescription: jobDescription.trim() || undefined,
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Header stays outside the ScrollView to remain sticky */}
      <View style={[styles.headerRow, {paddingTop: insets.top + SPACING.sm}]}> 
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Modify your resume</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={{flexGrow: 1, paddingBottom: insets.bottom + SPACING.xl, paddingTop: SPACING.md}}
        style={styles.scrollArea}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >

        <Text style={styles.subTitle}>Add missing skills to your CV in one click !</Text>

        <View style={styles.avatarRow}>
          <View style={styles.avatarOuter}>
            <Image
              source={require('../assets/placeholder_pp.jpg')}
              style={styles.avatarInner}
              resizeMode="cover"
            />
            <TouchableOpacity style={styles.avatarEdit} onPress={() => console.log('Edit avatar')}> 
              <Text style={styles.avatarEditText}>✎</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.stepCard}>
          <Text style={styles.stepTitle}>Type or paste a job description</Text>

          <View style={styles.tabRow}>
            <TouchableOpacity onPress={() => setActiveTab('url')} style={styles.tabTouchable}>
              <Text style={[styles.tab, activeTab === 'url' ? styles.tabActive : {}]}>URL</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setActiveTab('manual')} style={styles.tabTouchable}>
              <Text style={[styles.tab, activeTab === 'manual' ? styles.tabActive : {}]}>Manual</Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'url' ? (
            <>
              <TextInput
                placeholder="https://example.com/job-posting"
                value={jobUrl}
                onChangeText={setJobUrl}
                style={styles.textInput}
                keyboardType="url"
                autoCapitalize="none"
              />

              <TouchableOpacity
                style={[styles.btn, (jobUrl === '' || isFetching) && styles.btnDisabled]}
                disabled={jobUrl === '' || isFetching}
                onPress={handleFetch}
              >
                {isFetching ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator color="black" />
                    <Text style={styles.btnText}>  Fetching...</Text>
                  </View>
                ) : (
                  <Text style={styles.btnText}>Fetch Job Description</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <TextInput
              placeholder="Enter the full job description here..."
              value={jobDescription}
              onChangeText={setJobDescription}
              style={[styles.textInput, styles.textArea]}
              multiline
              numberOfLines={6}
            />
          )}

          <Text style={styles.tipText}>Tip: Include key requirements, responsibilities, and qualifications for better results</Text>
        </View>

        <View style={styles.stepCard}>
          <Text style={styles.stepTitle}>Upload your Resume</Text>
          <TouchableOpacity style={styles.uploadBtn} onPress={handleUpload}>
            <Text style={styles.uploadBtnText}>{selectedFile ? 'Change File' : 'Upload File'}</Text>
          </TouchableOpacity>
          {selectedFile && (
            <View style={styles.fileInfo}>
              <Text style={styles.fileName}>✓ {selectedFile.name}</Text>
              <Text style={styles.fileSize}>
                {(selectedFile.size / 1024).toFixed(2)} KB
              </Text>
            </View>
          )}
          <Text style={styles.smallText}>DOC, DOCX, PDF (Max - 10MB)</Text>
        </View>

        <TouchableOpacity 
          style={[
            styles.continueButton, 
            {marginBottom: insets.bottom ? insets.bottom + SPACING.sm : SPACING.md},
            !selectedFile && styles.continueButtonDisabled
          ]} 
          onPress={handleNext}
          disabled={!selectedFile}
        >
          <Text style={styles.continueButtonText}>Modify Resume</Text>
        </TouchableOpacity>

      </ScrollView>

      <ConsentModal
        isVisible={showConsentModal}
        onAccept={async () => {
          await saveConsent(true);
          setShowConsentModal(false);
          handleNext();
        }}
        onDecline={() => {
          setShowConsentModal(false);
          Alert.alert(
            'Consent Required',
            'You must agree to the data processing terms to use the AI resume features.',
            [{ text: 'OK' }]
          );
        }}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundGray,
  },
  scrollArea: {flex: 1},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: SPACING.md,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.md,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
    fontSize: FONT_SIZES.lg,
    color: COLORS.textPrimary,
  },
  headerSpacer: {width: 60},
  subTitle: {
    textAlign: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.md,
  },
  stepCard: {
    backgroundColor: COLORS.background,
    marginHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...Platform.select({
      ios: {shadowColor: COLORS.shadow, shadowOffset: {width: 0, height: 6}, shadowOpacity: 0.08, shadowRadius: 10},
      android: {elevation: 3},
      default: {},
    }),
  },
  stepTitle: {
    fontWeight: '700',
    fontSize: FONT_SIZES.lg,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  tabRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  tabTouchable: {
    marginHorizontal: SPACING.sm,
  },
  tab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    color: COLORS.textSecondary,
  },
  tabActive: {paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs, color: COLORS.primary},
  textArea: {
    minHeight: 140,
    textAlignVertical: 'top',
  },
  avatarRow: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  avatarOuter: {
    width: 120,
    height: 120,
    borderRadius: 120 / 2,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  avatarInner: {
    width: 92,
    height: 92,
    borderRadius: 92 / 2,
    backgroundColor: COLORS.inputBorder,
  },
  avatarEdit: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 36,
    height: 36,
    borderRadius: 36 / 2,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  avatarEditText: {color: COLORS.textWhite, fontSize: FONT_SIZES.sm},
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    color: COLORS.textPrimary,
  },
  btn: {
      backgroundColor: 'rgb(224,224,224)',
      padding: SPACING.md,
      borderRadius: BORDER_RADIUS.full,
      alignItems: 'center',
      marginBottom: SPACING.md,
    },
    btnDisabled: {opacity: 0.5},
    btnText: {color: 'black', fontWeight: '700'},
    tipText: {color: COLORS.textSecondary, fontSize: FONT_SIZES.sm, textAlign: 'center'},
    uploadBtn: {
      backgroundColor: '#002649',
      paddingVertical: SPACING.md,
      borderRadius: BORDER_RADIUS.full,
      alignItems: 'center',
      marginTop: SPACING.sm,
    },
    uploadBtnText: {color: COLORS.textWhite, fontWeight: '700'},
    smallText: {textAlign: 'center', color: COLORS.textSecondary, marginTop: SPACING.sm},
    fileInfo: {
      backgroundColor: COLORS.backgroundGray,
      padding: SPACING.md,
      borderRadius: BORDER_RADIUS.sm,
      marginTop: SPACING.md,
      marginBottom: SPACING.sm,
    },
    fileName: {
      color: COLORS.textPrimary,
      fontWeight: '600',
      fontSize: FONT_SIZES.md,
      marginBottom: SPACING.xs,
    },
    fileSize: {
      color: COLORS.textSecondary,
      fontSize: FONT_SIZES.sm,
    },
    continueButton: {
      marginHorizontal: SPACING.md,
      marginTop: SPACING.md,
      backgroundColor: COLORS.primary,
      padding: SPACING.md,
      borderRadius: BORDER_RADIUS.full,
      alignItems: 'center',
    },
    continueButtonDisabled: {
      backgroundColor: COLORS.inputBorder,
      opacity: 0.6,
    },
    continueButtonText: {color: COLORS.textWhite, fontWeight: '700'},
    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

  export default ModifyResumeScreen;
