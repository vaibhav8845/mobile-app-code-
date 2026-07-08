import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  Platform,
  PermissionsAndroid,
  LayoutChangeEvent,
  PanResponder,
  PanResponderGestureState,
  GestureResponderEvent,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants/theme';
import { RootStackParamList } from '../types';
import { getModifyTemplateById } from '../constants/modifyTemplates';
import { apiService } from '../services/api';
import { generateResumeHTML } from '../utils/resumeHTMLGenerator';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';
import { WebView } from 'react-native-webview';
import { generatePDF } from 'react-native-html-to-pdf';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import FileViewer from 'react-native-file-viewer';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { updateUser } from '../store/authSlice';
import { useAIConsent } from '../hooks/useAIConsent';
import { ConsentModal } from '../components';

type ResumeModifierNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'ResumeModifier'
>;

type ResumeModifierRouteProp = RouteProp<RootStackParamList, 'ResumeModifier'>;

const { width, height } = Dimensions.get('window');

interface SuggestedItem {
  id: string;
  type: 'experience' | 'skill';
  text: string;
  added: boolean;
}

interface EducationItem {
  institution: string;
  degree: string;
  field?: string;
  date?: string;
  description?: string;
}

interface ExperienceItem {
  company: string;
  position: string;
  date?: string;
  description?: string;
  highlights?: string[];
}

interface ProjectItem {
  name: string;
  description?: string;
  date?: string;
}

interface ResumeSection {
  experience: string[];
  skills: string[];
  education: EducationItem[];
  experienceDetails: ExperienceItem[];
  languages: string[];
  projects: ProjectItem[];
  links: string[];
}

interface ResumeBasics {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  headline: string;
  summary: string;
}

interface DragItem {
  id: string;
  text: string;
  type: 'experience' | 'skill';
  fromSection: 'suggestions' | 'resume';
}

interface DropZone {
  x: number;
  y: number;
  width: number;
  height: number;
}


interface DraggableSuggestionItemProps {
  suggestion: SuggestedItem;
  isBeingDragged: boolean;
  onDragStart: (id: string, text: string, type: 'experience' | 'skill', startX: number, startY: number) => void;
  onDragMove: (x: number, y: number) => void;
  onDragEnd: () => void;
}

const DraggableSuggestionItem = React.memo(({
  suggestion,
  isBeingDragged,
  onDragStart,
  onDragMove,
  onDragEnd,
}: DraggableSuggestionItemProps) => {
  const scale = useRef(new Animated.Value(1)).current;

  // Use ref to keep latest props accessible without recreating PanResponder
  const propsRef = useRef({ suggestion, onDragStart, onDragMove, onDragEnd });
  propsRef.current = { suggestion, onDragStart, onDragMove, onDragEnd };

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !propsRef.current.suggestion.added,
    onMoveShouldSetPanResponder: (_, gestureState) => {
      const { dx, dy } = gestureState;
      return !propsRef.current.suggestion.added && (Math.abs(dx) > 10 || Math.abs(dy) > 10);
    },
    onPanResponderTerminationRequest: () => false,

    onPanResponderGrant: (e: GestureResponderEvent) => {
      Animated.spring(scale, { toValue: 0.95, useNativeDriver: true }).start();
      const { suggestion, onDragStart } = propsRef.current;
      onDragStart(
        suggestion.id,
        suggestion.text,
        suggestion.type,
        e.nativeEvent.pageX,
        e.nativeEvent.pageY
      );
    },
    onPanResponderMove: (e: GestureResponderEvent, gestureState: PanResponderGestureState) => {
      const { moveX, moveY } = gestureState;
      propsRef.current.onDragMove(moveX, moveY);
    },
    onPanResponderRelease: (e: GestureResponderEvent, gestureState: PanResponderGestureState) => {
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
      propsRef.current.onDragEnd();
    },
    onPanResponderTerminate: () => {
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
      propsRef.current.onDragEnd();
    },
  }), []); // Empty dependency array ensures PanResponder is never recreated

  // Hide items that are already added - they will reappear when dragged back
  if (suggestion.added) {
    return null;
  }

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.suggestionCard,
        isBeingDragged && { opacity: 0.3 },
        {
          transform: [{ scale }],
        },
      ]}>
      <View style={styles.suggestionContent}>
        <Text style={styles.suggestionText}>{suggestion.text}</Text>
      </View>
      <Icon name="drag" size={20} color={COLORS.primary} />
    </Animated.View>
  );
});

interface DraggableResumeItemProps {
  text: string;
  type: 'experience' | 'skill';
  index: number;
  isBeingDragged: boolean;
  onDragStart: (id: string, text: string, type: 'experience' | 'skill', startX: number, startY: number) => void;
  onDragMove: (x: number, y: number) => void;
  onDragEnd: () => void;
}

const DraggableResumeItem = React.memo(({
  text,
  type,
  index,
  isBeingDragged,
  onDragStart,
  onDragMove,
  onDragEnd,
}: DraggableResumeItemProps) => {
  const scale = useRef(new Animated.Value(1)).current;
  const itemId = `resume-${type}-${index}`;

  // Use ref to keep latest props accessible without recreating PanResponder
  const propsRef = useRef({ text, type, index, itemId, onDragStart, onDragMove, onDragEnd });
  propsRef.current = { text, type, index, itemId, onDragStart, onDragMove, onDragEnd };

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => {
      return true;
    },
    onMoveShouldSetPanResponder: (_, gestureState) => {
      const { dx, dy } = gestureState;
      const shouldSet = Math.abs(dx) > 5 || Math.abs(dy) > 5;
      return shouldSet;
    },
    onPanResponderTerminationRequest: () => {
      return false;
    },

    onPanResponderGrant: (e: GestureResponderEvent) => {
      const { type, index, itemId, text } = propsRef.current;
      Animated.spring(scale, { toValue: 0.95, useNativeDriver: true }).start();

      const { onDragStart } = propsRef.current;
      onDragStart(
        itemId,
        text,
        type,
        e.nativeEvent.pageX,
        e.nativeEvent.pageY
      );
    },
    onPanResponderMove: (e: GestureResponderEvent, gestureState: PanResponderGestureState) => {
      const { moveX, moveY } = gestureState;
      propsRef.current.onDragMove(moveX, moveY);
    },
    onPanResponderRelease: (e: GestureResponderEvent, gestureState: PanResponderGestureState) => {
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
      propsRef.current.onDragEnd();
    },
    onPanResponderTerminate: () => {
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
      propsRef.current.onDragEnd();
    },
  }), []); // Empty dependency array ensures PanResponder is never recreated

  if (type === 'skill') {
    return (
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.skillChip,
          styles.draggableSkillChip,
          isBeingDragged && { opacity: 0.3 },
          {
            transform: [{ scale }],
          },
        ]}>
        <Icon name="drag-vertical" size={14} color={COLORS.primary} style={{ marginRight: 4 }} />
        <Text style={styles.skillText}>{text}</Text>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.resumeItem,
        isBeingDragged && { opacity: 0.3 },
        {
          transform: [{ scale }],
        },
      ]}>
      <Icon name="drag-vertical" size={14} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
      <Text style={[styles.resumeItemText, { flex: 1 }]} numberOfLines={2}>{text}</Text>
    </Animated.View>
  );
});

const ResumeModifierScreen = () => {
  const navigation = useNavigation<ResumeModifierNavigationProp>();
  const route = useRoute<ResumeModifierRouteProp>();
  const insets = useSafeAreaInsets();
  const token = useAppSelector(state => state.auth.token);
  const user = useAppSelector(state => state.auth.user);
  const dispatch = useAppDispatch();
  const { hasConsented, saveConsent } = useAIConsent();
  const [showConsentModal, setShowConsentModal] = useState(false);

  const { title, slug, file, jobDescription, templateId } = route.params || {};
  const template = templateId ? getModifyTemplateById(templateId) : null;

  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [creditModalMessage, setCreditModalMessage] = useState('');
  const [isCreditAllowed, setIsCreditAllowed] = useState(true);
  const [isCheckingCredits, setIsCheckingCredits] = useState(false);
  const [pendingCreditAction, setPendingCreditAction] = useState<'download' | 'refresh' | null>(null);
  const [activeTab, setActiveTab] = useState<'experience' | 'skills'>('experience');
  const [isRefreshingSuggestions, setIsRefreshingSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestedItem[]>([]);
  const [resumeData, setResumeData] = useState<ResumeSection>({
    experience: [],
    skills: [],
    education: [],
    experienceDetails: [],
    languages: [],
    projects: [],
    links: [],
  });
  const [resumeBasics, setResumeBasics] = useState<ResumeBasics>({
    fullName: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    headline: '',
    summary: '',
  });
  const [resumeHTML, setResumeHTML] = useState<string>('');

  // Drag and drop state
  const [draggingItem, setDraggingItem] = useState<DragItem | null>(null);
  const dragPositionRef = useRef({ x: 0, y: 0 });
  const [resumeDropZone, setResumeDropZone] = useState<DropZone | null>(null);
  const [suggestionsDropZone, setSuggestionsDropZone] = useState<DropZone | null>(null);
  const [isOverResumeZone, setIsOverResumeZone] = useState(false);
  const [isOverSuggestionsZone, setIsOverSuggestionsZone] = useState(false);
  const [hoveredExperienceIndex, setHoveredExperienceIndex] = useState<number | null>(null);
  const experienceDropZonesRef = useRef<{ index: number; zone: DropZone }[]>([]);
  const dragAnim = useRef(new Animated.ValueXY()).current;
  useEffect(() => {
    if (hasConsented === true) {
      loadResumeAndSuggestions();
    } else if (hasConsented === false) {
      setShowConsentModal(true);
    }
  }, [hasConsented]);

  useEffect(() => {
    // Regenerate HTML when resume data or basics changes
    if (templateId && resumeData) {
      console.log('🔄 Regenerating HTML with:', {
        experience: resumeData.experience.length,
        skills: resumeData.skills.length,
        education: resumeData.education.length,
        experienceDetails: resumeData.experienceDetails.length,
      });
      const html = generateResumeHTML(templateId, {
        basics: {
          fullName: resumeBasics.fullName || 'Your Name',
          email: resumeBasics.email || 'your.email@example.com',
          phone: resumeBasics.phone || '+1 234 567 8900',
          location: resumeBasics.location || 'Your Location',
          summary: resumeBasics.summary || 'Professional with extensive experience',
          headline: resumeBasics.headline || '',
        },
        experience: resumeData.experienceDetails.length > 0 ? resumeData.experienceDetails : resumeData.experience,
        skills: resumeData.skills,
        education: resumeData.education,
        languages: resumeData.languages,
        projects: resumeData.projects,
        links: resumeData.links,
        basicsWebsite: resumeBasics.website,
      }, {
        primaryColor: template?.primaryColor,
        backgroundColor: template?.backgroundColor,
      });
      setResumeHTML(html);
    }
  }, [resumeData, resumeBasics, templateId, template]);

  const loadResumeAndSuggestions = async () => {
    try {
      setIsLoading(true);

      // Process the resume file
      const processResult = await apiService.processResumeComplete(
        file,
        token,
        jobDescription || ''
      );

      const payload = processResult.data?.data || processResult.data || {};
      const sections = payload.sections || {};

      // Log sections if available
      if (sections) {
      }

      // ============ EXTRACT SKILLS FIRST (needed for filtering suggestions) ============
      // API may return skills as {items:[...]} OR as a flat array directly
      const combineArrays = (...sources: any[]) =>
        sources.flatMap(source => {
          if (Array.isArray(source)) return source;
          if (Array.isArray(source?.items)) return source.items;
          return [];
        });

      const skillsSection = sections.skills;
      const skillsItems: any[] = Array.isArray(skillsSection)
        ? skillsSection
        : combineArrays(
            skillsSection?.items,
            payload.skills,
            payload.data?.skills,
            payload.sections?.skills?.items,
          );

      const initialSkills: string[] = skillsItems.map((s: any) => {
        if (typeof s === 'string') return s;
        if (s.name) return s.name;
        return '';
      }).filter((s: string) => s);

      // ============ EXTRACT EXPERIENCE (needed for filtering suggestions) ============
      const experienceItems = combineArrays(
        sections.experience?.items,
        sections.work?.items,
        payload.experience,
        payload.work,
        payload.data?.experience,
      );

      const initialExperience: string[] = [];
      experienceItems.forEach((exp: any, index: number) => {

        if (Array.isArray(exp.missions) && exp.missions.length > 0) {
          exp.missions.forEach((mission: string) => {
            if (mission && mission.trim()) {
              initialExperience.push(mission.trim());
            }
          });
        } else if (Array.isArray(exp.highlights) && exp.highlights.length > 0) {
          exp.highlights.forEach((highlight: string) => {
            if (highlight && highlight.trim()) {
              initialExperience.push(highlight.trim());
            }
          });
        } else if (exp.summary || exp.description) {
          initialExperience.push(exp.summary || exp.description);
        }
      });

      // ============ EXTRACT SUGGESTIONS (filtered against existing data) ============
      // Extract experience suggestions from suggested_missions
      const experienceSuggestions: SuggestedItem[] =
        (sections.suggested_missions?.items || [])
          .filter((mission: string) => !initialExperience.includes(mission))
          .map((mission: string, index: number) => ({
            id: `exp-${index}`,
            type: 'experience' as const,
            text: mission,
            added: false,
          }));

      // Extract skill suggestions from missing_skills - FILTER OUT skills already in resume
      const allSkillSuggestions = sections.missing_skills?.items || [];
      const skillSuggestions: SuggestedItem[] = allSkillSuggestions
        .map((skill: any) => typeof skill === 'string' ? skill : skill.name)
        .filter((skillName: string) => {
          // Filter out skills that already exist in the resume (case-insensitive)
          const exists = initialSkills.some(s => s.toLowerCase() === skillName.toLowerCase());
          if (exists) {
          }
          return !exists;
        })
        .map((skillName: string, index: number) => ({
          id: `skill-${index}`,
          type: 'skill' as const,
          text: skillName,
          added: false,
        }));

      setSuggestions([...experienceSuggestions, ...skillSuggestions]);

      // Extract basics data from API response
      const basics = payload.basics || {};
      const extractedText: string = processResult.extracted_text || payload.extracted_text || '';

      const parseExtractedText = (text: string) => {
        const result = {
          basics: {
            fullName: '',
            headline: '',
            email: '',
            phone: '',
            location: '',
            website: '',
            summary: '',
          },
          skills: [] as string[],
          experience: [] as ExperienceItem[],
          education: [] as EducationItem[],
          languages: [] as string[],
          projects: [] as ProjectItem[],
          links: [] as string[],
        };

        if (!text) return result;

        const lines = text
          .split('\n')
          .map(line => line.replace(/\f/g, '').trim())
          .filter(Boolean);

        if (lines[0]) result.basics.fullName = lines[0];
        if (lines[1] && !/[@+]|https?:\/\//i.test(lines[1])) result.basics.headline = lines[1];

        const joined = lines.join('\n');
        const emailMatch = joined.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
        const phoneMatch = joined.match(/(\+?\d[\d\s().-]{7,}\d)/);
        const websiteMatch = joined.match(/https?:\/\/[^\s]+|www\.[^\s]+/i);

        result.basics.email = emailMatch?.[0] || '';
        result.basics.phone = phoneMatch?.[0]?.trim() || '';
        result.basics.website = websiteMatch?.[0] || '';

        const contactLine = lines.find(line => /@|https?:\/\/|www\.|\+?\d[\d\s().-]{7,}\d/.test(line));
        if (contactLine) {
          result.basics.location = contactLine
            .replace(result.basics.email, '')
            .replace(result.basics.phone, '')
            .replace(result.basics.website, '')
            .replace(/[|•·]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        }

        const sectionText = (sectionName: string, stops: string[]) => {
          const start = lines.findIndex(line => new RegExp(`^${sectionName}$`, 'i').test(line));
          if (start === -1) return [] as string[];
          const out: string[] = [];
          for (let i = start + 1; i < lines.length; i += 1) {
            if (stops.some(stop => new RegExp(`^${stop}$`, 'i').test(lines[i]))) break;
            out.push(lines[i]);
          }
          return out;
        };

        const summaryLines = sectionText('Summary', ['Experience', 'Education', 'Projects', 'Skills', 'Languages', 'Certifications']);
        if (summaryLines.length > 0) result.basics.summary = summaryLines.join(' ');

        const skillsLines = sectionText('Skills', ['Experience', 'Education', 'Projects', 'Languages', 'Certifications', 'Summary']);
        if (skillsLines.length > 0) {
          result.skills = skillsLines
            .flatMap(line => line.split(/,|•|\||\/|·/))
            .map(item => item.trim())
            .filter(Boolean);
        }

        const languageLines = sectionText('Languages', ['Experience', 'Education', 'Projects', 'Skills', 'Certifications', 'Summary']);
        if (languageLines.length > 0) {
          result.languages = languageLines
            .flatMap(line => line.split(/,|•|\||·/))
            .map(item => item.trim())
            .filter(Boolean);
        }

        const educationLines = sectionText('Education', ['Experience', 'Projects', 'Skills', 'Languages', 'Certifications', 'Summary']);
        if (educationLines.length > 0) {
          for (let i = 0; i < educationLines.length; i += 2) {
            result.education.push({
              institution: educationLines[i] || '',
              degree: educationLines[i + 1] || '',
              description: '',
            });
          }
        }

        const projectLines = sectionText('Projects', ['Experience', 'Education', 'Skills', 'Languages', 'Certifications', 'Summary']);
        if (projectLines.length > 0) {
          for (let i = 0; i < projectLines.length; i += 2) {
            result.projects.push({
              name: projectLines[i] || '',
              description: projectLines[i + 1] || '',
            });
          }
        }

        const urlMatches = joined.match(/https?:\/\/[^\s]+|www\.[^\s]+/gi) || [];
        result.links = Array.from(new Set(urlMatches.map(value => value.trim())));

        return result;
      };

      const parsedFallback = parseExtractedText(extractedText);

      // Normalize name: PDFs with letter-spacing produce "J A G R I T I   S H A R M A"
      // Detect by checking if most tokens are single characters, then remove the
      // intra-word spaces while preserving inter-word spacing (2+ spaces).
      const rawName: string = basics.name || '';
      const nameTokens = rawName.split(/\s+/).filter(Boolean);
      const singleCharCount = nameTokens.filter((t: string) => t.length === 1).length;
      let normalizedName: string;
      if (nameTokens.length > 1 && singleCharCount > nameTokens.length / 2) {
        // Letter-spaced name: remove single spaces between adjacent letters,
        // then collapse any remaining runs of whitespace into one space.
        normalizedName = rawName
          .replace(/([A-Za-z]) (?=[A-Za-z])/g, '$1')
          .replace(/\s+/g, ' ')
          .trim();
      } else {
        normalizedName = rawName.replace(/\s+/g, ' ').trim();
      }

      // Summary may be in basics or in sections.summary.content (API inconsistency)
      const sectionSummary: string = sections.summary?.content || '';

      setResumeBasics({
        fullName: normalizedName || parsedFallback.basics.fullName || '',
        email: basics.email || parsedFallback.basics.email || '',
        phone: basics.phone ? String(basics.phone) : (parsedFallback.basics.phone || ''),
        location: typeof basics.location === 'string'
          ? basics.location
          : (basics.location?.address || basics.address || parsedFallback.basics.location || ''),
        website: basics.url?.href || basics.url || parsedFallback.basics.website || '',
        headline: basics.headline || basics.label || parsedFallback.basics.headline || '',
        summary: basics.summary || sectionSummary || parsedFallback.basics.summary || basics.headline || basics.label || '',
      });

      // Extract experience details (structured data for HTML generator)
      const experienceDetails: ExperienceItem[] = experienceItems.map((exp: any) => ({
        company: exp.company || '',
        position: exp.position || '',
        date: exp.date || '',
        description: Array.isArray(exp.missions) ? exp.missions.join('\n• ') : (exp.summary || exp.description || ''),
        highlights: Array.isArray(exp.missions) ? exp.missions : (Array.isArray(exp.highlights) ? exp.highlights : []),
      }));

      // Extract education
      const educationItems = combineArrays(
        sections.education?.items,
        payload.education,
        payload.data?.education,
      );

      const initialEducation: EducationItem[] = educationItems.map((edu: any) => ({
        institution: edu.institution || edu.school || '',
        degree: edu.studyType || edu.degree || '',
        field: edu.area || edu.field || '',
        date: edu.date || '',
        description: edu.summary || edu.description || '',
      }));

      const languageItems = combineArrays(
        sections.languages?.items,
        payload.languages,
        payload.data?.languages,
      );
      let initialLanguages: string[] = languageItems
        .map((lang: any) => {
          if (typeof lang === 'string') return lang;
          const name = lang?.name || '';
          const level = lang?.description || lang?.level || lang?.proficiency || '';
          return level ? `${name} (${level})` : name;
        })
        .filter(Boolean);
      if (initialLanguages.length === 0) initialLanguages = parsedFallback.languages;

      const projectItems = combineArrays(
        sections.projects?.items,
        payload.projects,
        payload.data?.projects,
      );
      let initialProjects: ProjectItem[] = projectItems.map((project: any) => ({
        name: project.name || '',
        description: project.summary || project.description || '',
        date: project.date || '',
      })).filter((project: ProjectItem) => project.name || project.description);
      if (initialProjects.length === 0) initialProjects = parsedFallback.projects;

      let initialLinks = [
        basics.url?.href,
        basics.url,
        ...(Array.isArray(basics.profiles) ? basics.profiles.map((profile: any) => profile?.url || profile?.username) : []),
        ...(Array.isArray(basics.customFields) ? basics.customFields.map((field: any) => field?.value) : []),
      ].filter((value: any, index: number, arr: any[]) => {
        const normalized = typeof value === 'string' ? value.trim() : '';
        return normalized && arr.findIndex((candidate: any) => String(candidate).trim().toLowerCase() === normalized.toLowerCase()) === index;
      });
      if (initialLinks.length === 0) initialLinks = parsedFallback.links;

      if (initialSkills.length === 0 && parsedFallback.skills.length > 0) {
        initialSkills.push(...parsedFallback.skills);
      }

      if (initialEducation.length === 0 && parsedFallback.education.length > 0) {
        initialEducation.push(...parsedFallback.education);
      }

      setResumeData({
        experience: initialExperience,
        skills: initialSkills,
        education: initialEducation,
        experienceDetails: experienceDetails,
        languages: initialLanguages,
        projects: initialProjects,
        links: initialLinks,
      });

      setIsLoading(false);
    } catch (error) {
      setIsLoading(false);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load resume data',
      });
    }
  };

  const handleAddSuggestion = (suggestion: SuggestedItem, targetExperienceIndex?: number) => {
    if (suggestion.added) return;

    // Add to resume data
    if (suggestion.type === 'experience') {
      setResumeData(prev => {
        // Check for duplicate
        if (prev.experience.includes(suggestion.text)) {
          return prev;
        }

        let updatedExperienceDetails: ExperienceItem[];

        if (prev.experienceDetails.length > 0) {
          // Use provided target index, clamped to valid range; default to last entry
          const targetIdx =
            targetExperienceIndex !== undefined &&
              targetExperienceIndex >= 0 &&
              targetExperienceIndex < prev.experienceDetails.length
              ? targetExperienceIndex
              : prev.experienceDetails.length - 1;
          const target = prev.experienceDetails[targetIdx];
          const updatedTarget: ExperienceItem = {
            ...target,
            highlights: [...(target.highlights || []), suggestion.text],
            description: [...(target.highlights || []), suggestion.text].join('\n• '),
          };
          updatedExperienceDetails = [
            ...prev.experienceDetails.slice(0, targetIdx),
            updatedTarget,
            ...prev.experienceDetails.slice(targetIdx + 1),
          ];
        } else {
          // No existing entries; create a minimal one without fake dates
          updatedExperienceDetails = [{
            company: '',
            position: '',
            date: '',
            description: suggestion.text,
            highlights: [suggestion.text],
          }];
        }

        return {
          ...prev,
          experience: [...prev.experience, suggestion.text],
          experienceDetails: updatedExperienceDetails,
        };
      });
    } else {

      setResumeData(prev => {
        // Check for duplicate (case-insensitive)
        const skillExists = prev.skills.some(s => s.toLowerCase() === suggestion.text.toLowerCase());
        if (skillExists) {
          Toast.show({
            type: 'info',
            text1: 'Already Added',
            text2: `${suggestion.text} is already in your resume`,
            visibilityTime: 2000,
          });
          return prev;
        }
        return {
          ...prev,
          skills: [...prev.skills, suggestion.text],
        };
      });
    }

    // Mark as added
    setSuggestions(prev =>
      prev.map(s => s.id === suggestion.id ? { ...s, added: true } : s)
    );

    Toast.show({
      type: 'success',
      text1: 'Added',
      text2: `${suggestion.text} added to resume`,
      visibilityTime: 2000,
    });
  };

  const handleRemoveFromResume = (type: 'experience' | 'skills', index: number, addToSuggestions: boolean = false) => {
    const removedText = resumeData[type][index];
    const suggestionType = type === 'experience' ? 'experience' : 'skill';

    if (type === 'experience') {
      // Remove from experience array; also remove the bullet from whichever
      // experienceDetails entry contains it (suggestions are stored as bullets
      // inside the last entry, not as separate entries).
      setResumeData(prev => {
        const updatedExperienceDetails = prev.experienceDetails.map(item => {
          if (item.highlights && item.highlights.includes(removedText)) {
            const newHighlights = item.highlights.filter(h => h !== removedText);
            return {
              ...item,
              highlights: newHighlights,
              description: newHighlights.join('\n• '),
            };
          }
          return item;
          // Drop any experienceDetails entry that has no highlights AND no company/position
        }).filter(item =>
          (item.highlights && item.highlights.length > 0) ||
          item.company ||
          item.position ||
          item.date
        );

        return {
          ...prev,
          experience: prev.experience.filter((_, i) => i !== index),
          experienceDetails: updatedExperienceDetails,
        };
      });
    } else {
      setResumeData(prev => ({
        ...prev,
        [type]: prev[type].filter((_, i) => i !== index),
      }));
    }

    // Check if item was originally from suggestions
    const existingInSuggestions = suggestions.find(s => s.text === removedText);

    if (existingInSuggestions) {
      // Mark suggestion as not added (making it available again)
      setSuggestions(prev =>
        prev.map(s => s.text === removedText ? { ...s, added: false } : s)
      );
    } else if (addToSuggestions) {
      // If not from suggestions and user is dragging it back, add it as a new suggestion
      const newSuggestionId = `${suggestionType}-returned-${Date.now()}-${index}`;
      setSuggestions(prev => [
        ...prev,
        {
          id: newSuggestionId,
          type: suggestionType,
          text: removedText,
          added: false,
        }
      ]);
    }

    Toast.show({
      type: 'info',
      text1: 'Removed',
      text2: `Item moved back to suggestions`,
      visibilityTime: 2000,
    });
  };

  const refreshExperienceSuggestions = async () => {
    try {
      setIsRefreshingSuggestions(true);

      // Determine which experience suggestions were dragged to the resume (added: true)
      const addedExpTexts = suggestions
        .filter(s => s.type === 'experience' && s.added)
        .map(s => s.text);

      // Remove those items from resumeData (both experience and experienceDetails arrays)
      if (addedExpTexts.length > 0) {
        setResumeData(prev => {
          const indicesToRemove = addedExpTexts.reduce((acc: number[], text) => {
            const idx = prev.experience.indexOf(text);
            if (idx !== -1) acc.push(idx);
            return acc;
          }, []);
          return {
            ...prev,
            experience: prev.experience.filter((_, i) => !indicesToRemove.includes(i)),
            experienceDetails: prev.experienceDetails.filter((_, i) => !indicesToRemove.includes(i)),
          };
        });
      }

      // Call API again to get fresh suggestions
      const processResult = await apiService.processResumeComplete(
        file,
        token,
        jobDescription || ''
      );

      const payload = processResult.data?.data || processResult.data || {};
      const sections = payload.sections || {};

      // Re-extract current experience items to filter against
      const experienceItems = sections.experience?.items || [];
      const latestExperience: string[] = [];
      experienceItems.forEach((exp: any) => {
        if (Array.isArray(exp.missions) && exp.missions.length > 0) {
          exp.missions.forEach((m: string) => { if (m?.trim()) latestExperience.push(m.trim()); });
        } else if (Array.isArray(exp.highlights) && exp.highlights.length > 0) {
          exp.highlights.forEach((h: string) => { if (h?.trim()) latestExperience.push(h.trim()); });
        } else if (exp.summary || exp.description) {
          latestExperience.push(exp.summary || exp.description);
        }
      });

      const freshExperienceSuggestions: SuggestedItem[] = (
        sections.suggested_missions?.items || []
      )
        .filter((mission: string) => !latestExperience.includes(mission))
        .map((mission: string, index: number) => ({
          id: `exp-refresh-${Date.now()}-${index}`,
          type: 'experience' as const,
          text: mission,
          added: false,
        }));

      // Replace experience suggestions; keep skill suggestions intact
      setSuggestions(prev => [
        ...freshExperienceSuggestions,
        ...prev.filter(s => s.type === 'skill'),
      ]);

      Toast.show({
        type: 'success',
        text1: 'Refreshed',
        text2: 'Experience suggestions updated',
        visibilityTime: 2000,
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to refresh suggestions',
        visibilityTime: 3000,
      });
    } finally {
      setIsRefreshingSuggestions(false);
    }
  };

  const registerExpZone = useCallback((index: number) => (event: LayoutChangeEvent) => {
    event.target.measureInWindow((x, y, w, h) => {
      const newEntry = { index, zone: { x, y, width: w, height: h } };
      experienceDropZonesRef.current = [
        ...experienceDropZonesRef.current.filter(z => z.index !== index),
        newEntry,
      ];
    });
  }, []);

  // Drag and drop handlers
  const isPointInZone = (x: number, y: number, zone: DropZone | null) => {
    if (!zone) return false;
    return (
      x >= zone.x &&
      x <= zone.x + zone.width &&
      y >= zone.y &&
      y <= zone.y + zone.height
    );
  };

  const handleDragStart = (item: DragItem, startX: number, startY: number) => {
    setDraggingItem(item);
    dragPositionRef.current = { x: startX, y: startY };
    dragAnim.setValue({ x: startX, y: startY });
  };

  const handleDragMove = (x: number, y: number) => {
    dragPositionRef.current = { x, y };
    dragAnim.setValue({ x, y });
    const overResume = isPointInZone(x, y, resumeDropZone);
    const overSuggestions = isPointInZone(x, y, suggestionsDropZone);
    setIsOverResumeZone(overResume);
    setIsOverSuggestionsZone(overSuggestions);

    // Detect which experience sub-section is being hovered
    if (overResume) {
      let found: number | null = null;
      for (const { index, zone } of experienceDropZonesRef.current) {
        if (isPointInZone(x, y, zone)) {
          found = index;
          break;
        }
      }
      setHoveredExperienceIndex(prev => (prev !== found ? found : prev));
    } else {
      setHoveredExperienceIndex(null);
    }
  };

  const handleDragEnd = () => {

    if (!draggingItem) {
      return;
    }

    const { x, y } = dragPositionRef.current;
    const isInResumeZone = isPointInZone(x, y, resumeDropZone);
    const isInSuggestionsZone = isPointInZone(x, y, suggestionsDropZone);

    if (draggingItem.fromSection === 'suggestions' && isInResumeZone) {
      // Moving from suggestions to resume
      const suggestion = suggestions.find(s => s.id === draggingItem.id);
      if (suggestion && !suggestion.added) {
        // Pass the hovered experience index so it lands in the right sub-section
        const targetIdx = hoveredExperienceIndex ?? undefined;
        handleAddSuggestion(suggestion, targetIdx);
      }
    } else if (draggingItem.fromSection === 'resume' && isInSuggestionsZone) {
      // Moving from resume back to suggestions
      const type = draggingItem.type === 'experience' ? 'experience' : 'skills';
      const index = resumeData[type].findIndex(item => item === draggingItem.text);
      if (index !== -1) {
        // Pass true to add item back to suggestions list
        handleRemoveFromResume(type, index, true);
      } else {
      }
    } else {
    }

    // Reset drag state
    setDraggingItem(null);
    setIsOverResumeZone(false);
    setIsOverSuggestionsZone(false);
    setHoveredExperienceIndex(null);
    dragAnim.setValue({ x: 0, y: 0 });
  };

  const onResumeDropZoneLayout = (event: LayoutChangeEvent) => {
    event.target.measureInWindow((x, y, width, height) => {
      setResumeDropZone({ x, y, width, height });
    });
  };

  const onSuggestionsDropZoneLayout = (event: LayoutChangeEvent) => {
    event.target.measureInWindow((x, y, width, height) => {
      setSuggestionsDropZone({ x, y, width, height });
    });
  };

  const handleDownloadWithCreditCheck = async () => {
    if (!token) {
      Toast.show({
        type: 'error',
        text1: 'Authentication Required',
        text2: 'Please login to download resume',
      });
      return;
    }

    // Show confirmation modal first
    setIsCreditAllowed(true);
    setCreditModalMessage('1 credit will be deducted from your Resume Modifier balance. Do you want to proceed?');
    setPendingCreditAction('download');
    setShowCreditModal(true);
  };

  const handleActualDeductionAndPreview = async () => {
    if (!token) return;

    setIsCheckingCredits(true);

    try {
      // Use 'resume_modifier' action type for granular deduction
      const creditResponse = await apiService.checkCredits(token, 'resume_modifier');

      if (creditResponse.status === 200 || creditResponse.status === 201) {
        // Success - Credit deducted

        // Refresh profile to sync Redux
        const profileResp: any = await apiService.getUserProfile(token);
        if (profileResp?.data) {
          dispatch(updateUser({
            ...profileResp.data,
            credits: String(profileResp.data.credits || '0'),
            default_interview: profileResp.data.default_interview ?? 0,
            custom_interview: profileResp.data.custom_interview ?? 0,
            resume_builder: profileResp.data.resume_builder ?? 0,
            resume_modifier: profileResp.data.resume_modifier ?? 0,
            resume_transform: profileResp.data.resume_transform ?? 0,
            quiz_game: profileResp.data.quiz_game ?? 0,
          }));
        }

        // Show preview (which allows downloading PDF)
        setShowPreview(true);
      } else {
        // Failed - Likely no credits
        setIsCreditAllowed(false);
        setCreditModalMessage(creditResponse.message || 'Insufficient modifier credits. Please upgrade your plan.');
        setShowCreditModal(true);
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to process resume credit. Please try again.');
    } finally {
      setIsCheckingCredits(false);
    }
  };

  const handleRefreshWithCreditCheck = async () => {
    if (!token) {
      Toast.show({
        type: 'error',
        text1: 'Authentication Required',
        text2: 'Please login to refresh suggestions',
      });
      return;
    }

    setIsCheckingCredits(true);
    try {
      const creditResponse = await apiService.checkCredits(token);

      if (creditResponse.allowed === false) {
        setCreditModalMessage(creditResponse.message || 'Insufficient credits. Please purchase a plan.');
        setIsCreditAllowed(false);
      } else {
        setCreditModalMessage('0.5 credits will be deducted to refresh experience suggestions.');
        setIsCreditAllowed(true);
      }
      setPendingCreditAction('refresh');
      setShowCreditModal(true);
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to check credits. Please try again.',
      });
    } finally {
      setIsCheckingCredits(false);
    }
  };

  // Handle credit modal confirmation
  const handleCreditModalConfirm = () => {
    setShowCreditModal(false);
    if (isCreditAllowed) {
      if (pendingCreditAction === 'refresh') {
        refreshExperienceSuggestions();
      } else if (pendingCreditAction === 'download') {
        handleActualDeductionAndPreview();
      }
    } else {
      // 🔥 Redirect to Subscription
      navigation.navigate('MainTabs', { screen: 'Subscription' } as any);
    }
    setPendingCreditAction(null);
  };

  // Handle credit modal cancel
  const handleCreditModalCancel = () => {
    setShowCreditModal(false);
    setPendingCreditAction(null);
  };

  const requestStoragePermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          {
            title: 'Storage Permission',
            message: 'App needs access to your storage to save the resume',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        return false;
      }
    }
    return true;
  };

  const handleActualDownload = async () => {
    setIsDownloading(true);

    try {

      // Check if HTML content exists
      if (!resumeHTML || resumeHTML.trim() === '') {
        Toast.show({
          type: 'error',
          text1: 'Download Failed',
          text2: 'No resume content available to download',
        });
        setIsDownloading(false);
        return;
      }

      // Generate PDF from HTML
      const fileName = `${(title || 'resume').replace(/\s+/g, '_')}_${Date.now()}`;
      const options = {
        html: resumeHTML,
        fileName: fileName,
        directory: Platform.OS === 'ios' ? 'Documents' : 'Documents',
        base64: false,
      };

      const file = await generatePDF(options);

      // Check if file was generated successfully
      if (!file || !file.filePath) {
        throw new Error('Failed to generate PDF file');
      }

      // For Android, save directly to Downloads folder and open for preview
      if (Platform.OS === 'android') {
        // Helper: ensure exactly one file:// prefix (Android 10+ requires a URI scheme;
        // a bare absolute path causes Uri.parse() to return null → getScheme() crash)
        const toFileUri = (p: string) =>
          p.startsWith('file://') ? p : `file://${p}`;

        try {
          // Check if source file exists
          const exists = await RNFS.exists(file.filePath);
          if (!exists) {
            throw new Error('Generated PDF file does not exist');
          }

          // Save to Downloads folder
          const downloadsPath = `${RNFS.DownloadDirectoryPath}/${fileName}.pdf`;

          // Check if file already exists in Downloads and remove it
          const downloadsExists = await RNFS.exists(downloadsPath);
          if (downloadsExists) {
            await RNFS.unlink(downloadsPath);
          }

          // Copy file to Downloads
          await RNFS.copyFile(file.filePath, downloadsPath);

          setShowPreview(false);

          // Show success toast
          Toast.show({
            type: 'success',
            text1: 'Resume Downloaded',
            text2: `Saved to Downloads: ${fileName}.pdf`,
            visibilityTime: 3000,
          });

          // Open the PDF for preview — pass a file:// URI so Android resolves the scheme
          try {
            await FileViewer.open(toFileUri(downloadsPath), {
              showOpenWithDialog: true,
              displayName: `${fileName}.pdf`,
            });
          } catch (openError: any) {
            // Show alert if can't open
            Alert.alert(
              'Resume Downloaded',
              `Your resume has been saved to Downloads folder.\n\nFile: ${fileName}.pdf`,
              [{ text: 'OK' }]
            );
          }
        } catch (androidError: any) {

          // Fallback to Share if direct save fails
          // Ensure exactly one file:// prefix — avoids double-prefix crash
          const shareUrl = toFileUri(file.filePath);

          await Share.open({
            url: shareUrl,
            type: 'application/pdf',
            title: 'Save Resume PDF',
            subject: `${title || 'Resume'} - Modified Resume`,
            failOnCancel: false,
          });

          setShowPreview(false);
        }
      } else {
        // For iOS, use Share sheet as before
        try {
          const shareUrl = file.filePath;

          await Share.open({
            url: shareUrl,
            type: 'application/pdf',
            title: 'Save Resume PDF',
            subject: `${title || 'Resume'} - Modified Resume`,
            failOnCancel: false,
          });

          Toast.show({
            type: 'success',
            text1: 'Resume Ready',
            text2: 'Choose where to save your resume',
            visibilityTime: 3000,
          });
        } catch (shareError: any) {

          // If user just cancelled, don't show error
          if (shareError.message && (
            shareError.message.includes('User did not share') ||
            shareError.message.includes('User cancelled')
          )) {
          } else {
            throw shareError;
          }
        }

        setShowPreview(false);
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Download Failed',
        text2: error.message || 'Failed to download resume',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Processing your resume...</Text>
      </View>
    );
  }

  const filteredSuggestions = suggestions.filter(s =>
    s.type === (activeTab === 'experience' ? 'experience' : 'skill')
  );

  // Count how many suggestions are available (not added)
  const availableSuggestionsCount = filteredSuggestions.filter(s => !s.added).length;

  function handleDownload(event: GestureResponderEvent): void {
    throw new Error('Function not implemented.');
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Modify Resume</Text>
          <Text style={styles.headerSubtitle}>{template?.name} Template</Text>
        </View>
        <TouchableOpacity
          style={styles.downloadButton}
          onPress={handleDownload}
          disabled={isDownloading}>
          {isDownloading ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Icon name="download" size={24} color={COLORS.primary} />
          )}
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <View style={styles.mainContent}>
        {/* Resume Preview Section - Drop Zone */}
        <View
          style={[
            styles.previewSection,
            // Expand resume section when dragging an experience suggestion so user has more room
            draggingItem?.fromSection === 'suggestions' && draggingItem?.type === 'experience' && styles.previewSectionExpanded,
            isOverResumeZone && draggingItem?.fromSection === 'suggestions' && styles.dropZoneActive,
          ]}
          onLayout={onResumeDropZoneLayout}>
          <View style={styles.sectionHeader}>
            <Icon name="file-document" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Resume Preview</Text>
            <TouchableOpacity onPress={() => setShowPreview(true)} style={styles.fullscreenButton}>
              <Icon name="fullscreen" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          {draggingItem?.fromSection === 'suggestions' && draggingItem?.type === 'experience' ? (
            // Full-screen experience entry picker shown during drag
            <View style={styles.expPickerContainer}>
              <Text style={styles.expPickerTitle}>
                Drag onto the experience entry you want to update:
              </Text>
              {resumeData.experienceDetails.length === 0 ? (
                <View style={styles.expPickerEmpty}>
                  <Text style={styles.expPickerEmptyText}>No experience entries found</Text>
                </View>
              ) : (
                resumeData.experienceDetails.map((entry, idx) => {
                  const isHovered = hoveredExperienceIndex === idx;
                  return (
                    <View
                      key={`picker-${idx}`}
                      style={[styles.expPickerCard, isHovered && styles.expPickerCardActive]}
                      onLayout={registerExpZone(idx)}>
                      <View style={styles.expPickerCardContent}>
                        <Text style={styles.expPickerCardCompany} numberOfLines={1}>
                          {entry.company || `Experience ${idx + 1}`}
                        </Text>
                        {!!entry.position && (
                          <Text style={styles.expPickerCardPosition} numberOfLines={1}>
                            {entry.position}
                          </Text>
                        )}
                        <Text style={styles.expPickerCardCount}>
                          {(entry.highlights?.length || 0)} bullet{(entry.highlights?.length || 0) !== 1 ? 's' : ''}
                        </Text>
                      </View>
                      {isHovered ? (
                        <Icon name="plus-circle" size={28} color={COLORS.success} />
                      ) : (
                        <Icon name="arrow-down-circle-outline" size={24} color={COLORS.textSecondary} />
                      )}
                    </View>
                  );
                })
              )}
            </View>
          ) : resumeHTML ? (
            <View style={styles.htmlPreviewContainer}>
              <TouchableOpacity
                style={styles.htmlPreviewTouchable}
                onPress={() => {
                  setShowPreview(true);
                }}
                activeOpacity={0.9}>
                <WebView
                  source={{ html: resumeHTML }}
                  style={styles.htmlPreview}
                  scalesPageToFit={true}
                  scrollEnabled={true}
                  pointerEvents="none"
                  originWhitelist={['*']}
                />
              </TouchableOpacity>

              {/* Draggable Resume Items Section - horizontal chips to drag back */}
              <View style={styles.draggableItemsContainer}>
                <Text style={styles.draggableItemsTitle}>Drag items back to suggestions to remove</Text>

                {/* Experience Items */}
                {resumeData.experience.length > 0 && (
                  <View style={styles.draggableSection}>
                    <Text style={styles.draggableSectionLabel}>Experience ({resumeData.experience.length})</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      scrollEnabled={!draggingItem}
                      style={styles.draggableItemsScroll}>
                      {resumeData.experience.map((exp, index) => (
                        <DraggableResumeItem
                          key={`exp-${index}`}
                          text={exp}
                          type="experience"
                          index={index}
                          isBeingDragged={draggingItem?.id === `resume-experience-${index}`}
                          onDragStart={(id, text, type, startX, startY) => {
                            handleDragStart({ id, text, type, fromSection: 'resume' }, startX, startY);
                          }}
                          onDragMove={handleDragMove}
                          onDragEnd={handleDragEnd}
                        />
                      ))}
                    </ScrollView>
                  </View>
                )}

                {/* Skills Items */}
                {resumeData.skills.length > 0 && (
                  <View style={styles.draggableSection}>
                    <Text style={styles.draggableSectionLabel}>Skills ({resumeData.skills.length})</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      scrollEnabled={!draggingItem}
                      style={styles.draggableItemsScroll}>
                      {resumeData.skills.map((skill, index) => (
                        <DraggableResumeItem
                          key={`skill-${index}`}
                          text={skill}
                          type="skill"
                          index={index}
                          isBeingDragged={draggingItem?.id === `resume-skill-${index}`}
                          onDragStart={(id, text, type, startX, startY) => {
                            handleDragStart({ id, text, type, fromSection: 'resume' }, startX, startY);
                          }}
                          onDragMove={handleDragMove}
                          onDragEnd={handleDragEnd}
                        />
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
            </View>
          ) : (
            <ScrollView style={styles.previewScroll} showsVerticalScrollIndicator={false}>
              {/* Experience Section */}
              <View style={styles.resumeSection}>
                <Text style={styles.resumeSectionTitle}>Experience</Text>
                {resumeData.experience.length === 0 ? (
                  <Text style={styles.emptyText}>
                    {draggingItem?.type === 'experience' ? 'Drop experience here' : 'No experience added yet'}
                  </Text>
                ) : (
                  resumeData.experience.map((exp, index) => (
                    <DraggableResumeItem
                      key={index}
                      text={exp}
                      type="experience"
                      index={index}
                      isBeingDragged={draggingItem?.id === `resume-experience-${index}`}
                      onDragStart={(id, text, type, startX, startY) =>
                        handleDragStart({ id, text, type, fromSection: 'resume' }, startX, startY)
                      }
                      onDragMove={handleDragMove}
                      onDragEnd={handleDragEnd}
                    />
                  ))
                )}
              </View>

              {/* Skills Section */}
              <View style={styles.resumeSection}>
                <Text style={styles.resumeSectionTitle}>Skills</Text>
                <View style={styles.skillsGrid}>
                  {resumeData.skills.length === 0 ? (
                    <Text style={styles.emptyText}>
                      {draggingItem?.type === 'skill' ? 'Drop skills here' : 'No skills added yet'}
                    </Text>
                  ) : (
                    resumeData.skills.map((skill, index) => (
                      <DraggableResumeItem
                        key={index}
                        text={skill}
                        type="skill"
                        index={index}
                        isBeingDragged={draggingItem?.id === `resume-skill-${index}`}
                        onDragStart={(id, text, type, startX, startY) =>
                          handleDragStart({ id, text, type, fromSection: 'resume' }, startX, startY)
                        }
                        onDragMove={handleDragMove}
                        onDragEnd={handleDragEnd}
                      />
                    ))
                  )}
                </View>
              </View>
            </ScrollView>
          )}

          {/* Drop zone indicator */}
          {draggingItem?.fromSection === 'suggestions' && (
            <View style={[
              styles.dropIndicator,
              isOverResumeZone && styles.dropIndicatorActive,
            ]}>
              <Icon
                name={isOverResumeZone ? "plus-circle" : "arrow-up-bold"}
                size={24}
                color={isOverResumeZone ? COLORS.success : COLORS.primary}
              />
              <Text style={[
                styles.dropIndicatorText,
                isOverResumeZone && styles.dropIndicatorTextActive,
              ]}>
                {isOverResumeZone ? 'Release to add' : 'Drag here to add'}
              </Text>
            </View>
          )}
        </View>

        {/* Suggestions Section - Drop Zone for returning items */}
        <View
          style={[
            styles.suggestionsSection,
            isOverSuggestionsZone && draggingItem?.fromSection === 'resume' && styles.dropZoneActive,
          ]}
          onLayout={onSuggestionsDropZoneLayout}>
          <View style={styles.sectionHeader}>
            <Icon name="lightbulb" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Suggested Content</Text>
          </View>

          {/* Tabs */}
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'experience' && styles.activeTab]}
              onPress={() => setActiveTab('experience')}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[styles.tabText, activeTab === 'experience' && styles.activeTabText]}>
                  Experience
                </Text>
                <TouchableOpacity
                  onPress={handleRefreshWithCreditCheck}
                  disabled={isRefreshingSuggestions || isCheckingCredits}
                  style={{ marginLeft: 6, padding: 2 }}>
                  {isRefreshingSuggestions ? (
                    <ActivityIndicator
                      size={12}
                      color={activeTab === 'experience' ? COLORS.primary : COLORS.textSecondary}
                    />
                  ) : (
                    <Icon
                      name="refresh"
                      size={14}
                      color={activeTab === 'experience' ? COLORS.primary : COLORS.textSecondary}
                    />
                  )}
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'skills' && styles.activeTab]}
              onPress={() => setActiveTab('skills')}>
              <Text style={[styles.tabText, activeTab === 'skills' && styles.activeTabText]}>
                Skills
              </Text>
            </TouchableOpacity>
          </View>

          {/* Suggestions List */}
          <ScrollView
            style={styles.suggestionsList}
            showsVerticalScrollIndicator={false}
            scrollEnabled={!draggingItem}
            nestedScrollEnabled={true}>
            {availableSuggestionsCount === 0 ? (
              <View style={styles.emptyState}>
                <Icon name="check-circle" size={48} color={COLORS.success} />
                <Text style={styles.emptyStateText}>
                  {filteredSuggestions.length === 0
                    ? 'No suggestions available'
                    : 'All suggestions have been added to your resume!'}
                </Text>
              </View>
            ) : (
              filteredSuggestions.map(suggestion => (
                <DraggableSuggestionItem
                  key={suggestion.id}
                  suggestion={suggestion}
                  isBeingDragged={draggingItem?.id === suggestion.id}
                  onDragStart={(id, text, type, startX, startY) =>
                    handleDragStart({ id, text, type, fromSection: 'suggestions' }, startX, startY)
                  }
                  onDragMove={handleDragMove}
                  onDragEnd={handleDragEnd}
                />
              ))
            )}
          </ScrollView>

          <View style={styles.instructionsContainer}>
            <Icon name="gesture-swipe" size={16} color={COLORS.textSecondary} />
            <Text style={styles.instructionsText}>
              Drag suggestions to add them to your resume, or drag items back to remove
            </Text>
          </View>

          {/* Drop zone indicator for returning items */}
          {draggingItem?.fromSection === 'resume' && (
            <View style={[
              styles.dropIndicator,
              styles.dropIndicatorBottom,
              isOverSuggestionsZone && styles.dropIndicatorActive,
            ]}>
              <Icon
                name={isOverSuggestionsZone ? "minus-circle" : "arrow-down-bold"}
                size={24}
                color={isOverSuggestionsZone ? COLORS.error : COLORS.primary}
              />
              <Text style={[
                styles.dropIndicatorText,
                isOverSuggestionsZone && styles.dropIndicatorTextActive,
              ]}>
                {isOverSuggestionsZone ? 'Release to remove' : 'Drag here to remove'}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Drag Overlay */}
      {draggingItem && (
        <Animated.View
          style={[
            styles.dragOverlay,
            {
              top: 0,
              left: 0,
              position: 'absolute',
              transform: [
                { translateX: dragAnim.x },
                { translateY: dragAnim.y }
              ]
            }
          ]}
          pointerEvents="none">
          {draggingItem?.type === 'skill' ? (
            <View style={styles.skillChipOverlay}>
              <Icon name="drag-vertical" size={14} color={COLORS.primary} style={{ marginRight: 4 }} />
              <Text style={styles.skillText}>{draggingItem?.text}</Text>
            </View>
          ) : (
            <View style={styles.suggestionCardOverlay}>
              <View style={styles.suggestionContent}>
                <Text style={styles.suggestionText} numberOfLines={2}>{draggingItem?.text}</Text>
              </View>
              <Icon name="drag" size={20} color={COLORS.primary} />
            </View>
          )}
        </Animated.View>
      )}

      {/* Credit Confirmation Modal */}
      <Modal
        visible={showCreditModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCreditModalCancel}>
        <View style={styles.creditModalOverlay}>
          <View style={styles.creditModalContainer}>
            <View style={styles.creditModalHeader}>
              <Icon
                name={isCreditAllowed ? "information" : "alert-circle"}
                size={48}
                color={isCreditAllowed ? COLORS.primary : "#F59E0B"}
              />
            </View>
            <Text style={styles.creditModalTitle}>
              {isCreditAllowed
                ? pendingCreditAction === 'refresh' ? 'Confirm Refresh' : 'Confirm Download'
                : pendingCreditAction === 'refresh' ? 'Cannot Refresh' : 'Cannot Download'}
            </Text>
            <Text style={styles.creditModalMessage}>{creditModalMessage}</Text>
            <View style={styles.creditModalButtons}>
              {isCreditAllowed ? (
                <>
                  <TouchableOpacity
                    style={styles.creditModalCancelButton}
                    onPress={handleCreditModalCancel}>
                    <Text style={styles.creditModalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.creditModalConfirmButton}
                    onPress={handleCreditModalConfirm}>
                    <Text style={styles.creditModalConfirmText}>
                      {pendingCreditAction === 'refresh' ? 'Refresh' : 'Download'}
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={styles.creditModalConfirmButton}
                  onPress={handleCreditModalConfirm}>
                  <Text style={styles.creditModalConfirmText}>View Plans</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Preview Modal */}
      <Modal
        visible={showPreview}
        animationType="slide"
        onRequestClose={() => setShowPreview(false)}>
        <View style={[styles.container, { paddingTop: insets.top }]}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => setShowPreview(false)}>
              <Icon name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Resume Preview</Text>
            </View>
            <TouchableOpacity
              style={styles.downloadButton}
              onPress={handleDownloadWithCreditCheck}
              disabled={isDownloading || isCheckingCredits}>
              {isDownloading || isCheckingCredits ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Icon name="download" size={24} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          </View>
          <WebView
            source={{ html: resumeHTML }}
            style={{ flex: 1 }}
            scalesPageToFit={true}
            originWhitelist={['*']}
          />
        </View>
      </Modal>

      <ConsentModal
        isVisible={showConsentModal}
        onAccept={async () => {
          await saveConsent(true);
          setShowConsentModal(false);
        }}
        onDecline={() => {
          setShowConsentModal(false);
          Alert.alert(
            'Consent Required',
            'You must agree to the data processing terms to use the AI resume features.',
            [{ text: 'Go Back', onPress: () => navigation.goBack() }]
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  downloadButton: {
    padding: SPACING.xs,
  },
  mainContent: {
    flex: 1,
    flexDirection: 'column',
  },
  previewSection: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  suggestionsSection: {
    flex: 1,
    backgroundColor: COLORS.backgroundGray,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary + '10',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  previewScroll: {
    flex: 1,
    padding: SPACING.md,
  },
  resumeSection: {
    marginBottom: SPACING.lg,
  },
  resumeSectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
    paddingBottom: SPACING.xs,
  },
  resumeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.sm,
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: 200,
    minWidth: 120,
  },
  resumeItemText: {
    flex: 1,
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPrimary,
    lineHeight: 16,
  },
  removeButton: {
    marginLeft: SPACING.xs,
    padding: SPACING.xs,
  },
  removeButtonSmall: {
    marginLeft: SPACING.xs,
  },
  emptyText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: SPACING.md,
  },
  skillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  skillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    gap: SPACING.xs,
    marginRight: SPACING.xs,
  },
  skillText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.primary,
    fontWeight: '600',
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  suggestionsList: {
    flex: 1,
    padding: SPACING.md,
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  suggestionCardAdded: {
    backgroundColor: COLORS.success + '10',
    borderColor: COLORS.success + '40',
  },
  suggestionContent: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  suggestionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  suggestionTextAdded: {
    color: COLORS.textSecondary,
    textDecorationLine: 'line-through',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl * 2,
  },
  emptyStateText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  instructionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    padding: SPACING.md,
    backgroundColor: COLORS.primary + '10',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  instructionsText: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  fullscreenButton: {
    padding: SPACING.xs,
    marginLeft: 'auto',
  },
  htmlPreviewContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#f5f5f5',
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
    margin: SPACING.sm,
  },
  htmlPreview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  htmlPreviewTouchable: {
    flex: 0.6,
    minHeight: 150,
  },
  draggableItemsContainer: {
    flex: 0.4,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.sm,
  },
  draggableItemsTitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  draggableSection: {
    marginBottom: SPACING.sm,
  },
  draggableSectionLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  draggableItemsScroll: {
    flexGrow: 0,
  },
  previewOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewOverlayText: {
    marginTop: SPACING.xs,
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  // Drag and drop styles
  draggingCard: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    opacity: 0.9,
  },
  draggableSkillChip: {
    paddingLeft: SPACING.xs,
  },
  dropZoneActive: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    backgroundColor: COLORS.primary + '08',
  },
  dropIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary + '15',
    borderRadius: BORDER_RADIUS.md,
    margin: SPACING.sm,
  },
  dropIndicatorBottom: {
    top: undefined,
    bottom: 60,
  },
  dropIndicatorActive: {
    backgroundColor: COLORS.success + '20',
  },
  dropIndicatorText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  dropIndicatorTextActive: {
    color: COLORS.success,
  },
  dragOverlay: {
    position: 'absolute',
    zIndex: 9999,
    elevation: 9999,
    marginTop: -25,
    marginLeft: -25,
  },
  skillChipOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  suggestionCardOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    width: 250,
    borderWidth: 1,
    borderColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  // Credit Modal Styles
  creditModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  creditModalContainer: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  creditModalHeader: {
    marginBottom: SPACING.md,
  },
  creditModalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  creditModalMessage: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
    lineHeight: 22,
  },
  creditModalButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.md,
    width: '100%',
  },
  creditModalCancelButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    minWidth: 100,
  },
  creditModalCancelText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  creditModalConfirmButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    minWidth: 100,
  },
  creditModalConfirmText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textWhite,
  },
  // Expanded preview section when dragging experience suggestions
  previewSectionExpanded: {
    flex: 2,
  },
  // Full-screen experience entry picker shown during drag
  expPickerContainer: {
    flex: 1,
    padding: SPACING.md,
    justifyContent: 'center',
  },
  expPickerTitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
    fontStyle: 'italic',
  },
  expPickerEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expPickerEmptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  expPickerCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.background,
    minHeight: 72,
  },
  expPickerCardActive: {
    borderColor: COLORS.success,
    borderWidth: 2,
    backgroundColor: COLORS.success + '10',
  },
  expPickerCardContent: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  expPickerCardCompany: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  expPickerCardPosition: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  expPickerCardCount: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.primary,
    marginTop: 4,
  },
});

export default ResumeModifierScreen;
