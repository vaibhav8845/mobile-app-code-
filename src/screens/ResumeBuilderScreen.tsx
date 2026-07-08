import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
  Platform,
  Image,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants/theme';
import { RootStackParamList, ResumeData, ResumeExperience, ResumeEducation, ResumeSkill, ApiResume } from '../types';
import { RESUME_TEMPLATES, getTemplateById } from '../constants/templates';
import { STATIC_RESUME_DATA } from '../constants/staticResumeData';
import { generateResumePDF } from '../utils/pdfGenerator';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ResumeBasicsForm from '../components/resume/ResumeBasicsForm';
import ResumeExperienceForm from '../components/resume/ResumeExperienceForm';
import ResumeEducationForm from '../components/resume/ResumeEducationForm';
import ResumeSkillsForm from '../components/resume/ResumeSkillsForm';
import ResumeLanguagesForm from '../components/resume/ResumeLanguagesForm';
import ResumePreview from '../components/resume/ResumePreview';
import ResumeAwardsForm from '../components/resume/ResumeAwardsForm';
import ResumeCertificationsForm from '../components/resume/ResumeCertificationsForm';
import ResumeInterestsForm from '../components/resume/ResumeInterestsForm';
import ResumeProjectsForm from '../components/resume/ResumeProjectsForm';
import ResumePublicationsForm from '../components/resume/ResumePublicationsForm';
import ResumeVolunteerForm from '../components/resume/ResumeVolunteerForm';
import ResumeReferencesForm from '../components/resume/ResumeReferencesForm';
import ColorPicker from '../components/resume/ColorPicker';
import FontSelector from '../components/resume/FontSelector';
import LayoutEditor from '../components/resume/LayoutEditor';
import { useResume, useUpdateResume, useCreateResume } from '../hooks/useResumes';
import Toast from 'react-native-toast-message';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { apiService } from '../services/api';
import { useBuilderSession } from '../hooks/useBuilderAuth';
import { updateUser } from '../store/authSlice';
import { useAIConsent } from '../hooks/useAIConsent';
import { ConsentModal } from '../components';
import FileViewer from 'react-native-file-viewer';

type ResumeBuilderTabId =
  | 'basics'
  | 'experience'
  | 'education'
  | 'skills'
  | 'languages'
  | 'awards'
  | 'certifications'
  | 'interests'
  | 'projects'
  | 'publications'
  | 'volunteer'
  | 'references'
  | 'customize';

type ApiUrlValue = {
  href?: string | null;
  label?: string | null;
} | null | undefined;

type ResumeBuilderTab = {
  id: ResumeBuilderTabId;
  label: string;
  icon: string;
};

type ResumeBuilderNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'ResumeBuilder'
>;
type ResumeBuilderRouteProp = RouteProp<RootStackParamList, 'ResumeBuilder'>;

// Helper function to transform API resume data to local ResumeData format
const transformApiResumeToLocal = (apiResume: any): ResumeData => {

  // Handle both formats: 
  // 1. Full object: {id, title, slug, data: {basics, sections, metadata}}
  // 2. Direct data: {basics, sections, metadata}
  const id = apiResume.id;
  const title = apiResume.title;

  // Check if data is nested or at root level
  const resumeData = apiResume.data || apiResume;
  const basics = resumeData.basics || {};
  const sections = resumeData.sections || {};
  const metadata = resumeData.metadata || {};

  console.log('📄 Transforming API Resume:', {
    id,
    title,
    basics,
    sectionsKeys: Object.keys(sections),
  });

  // Sanitize a url object from API (label/href may be null)
  const sanitizeApiUrl = (url: ApiUrlValue) => {
    const h = url?.href ?? '';
    let validHref = '';
    if (h) { try { new URL(h); validHref = h; } catch { validHref = ''; } }
    return { label: url?.label ?? '', href: validHref };
  };

  // Transform experience items
  const experience: ResumeExperience[] = (sections.experience?.items || []).map((exp: any, index: number) => ({
    id: exp.id || `exp-${index}`,
    company: exp.company ?? '',
    position: exp.position ?? '',
    location: exp.location ?? '',
    website: sanitizeApiUrl(exp.url).href,
    dateRange: exp.date ?? '',
    startDate: exp.date?.split(' - ')?.[0] ?? '',
    endDate: exp.date?.split(' - ')?.[1] ?? '',
    current: exp.date?.includes('Present') || false,
    description: exp.summary ?? '',
  }));

  // Transform education items
  const education: ResumeEducation[] = (sections.education?.items || []).map((edu: any, index: number) => ({
    id: edu.id || `edu-${index}`,
    institution: edu.institution ?? '',
    degree: edu.studyType ?? '',
    field: edu.area ?? '',
    location: '',
    website: sanitizeApiUrl(edu.url).href,
    dateRange: edu.date ?? '',
    startDate: edu.date?.split(' - ')?.[0] ?? '',
    endDate: edu.date?.split(' - ')?.[1] ?? '',
    current: edu.date?.includes('Present') || false,
    gpa: edu.score ?? '',
    description: edu.summary ?? '',
  }));

  // Transform skills items
  const skills: ResumeSkill[] = (sections.skills?.items || []).map((skill: any, index: number) => ({
    id: skill.id || `skill-${index}`,
    name: skill.name ?? '',
    level: skill.level >= 4 ? 'Expert' : skill.level >= 3 ? 'Advanced' : skill.level >= 2 ? 'Intermediate' : 'Beginner',
    keywords: skill.keywords || [],
  }));

  // Transform certifications
  const certifications = (sections.certifications?.items || []).map((cert: any, index: number) => ({
    id: cert.id || `cert-${index}`,
    name: cert.name ?? '',
    issuer: cert.issuer ?? '',
    date: cert.date ?? '',
    url: sanitizeApiUrl(cert.url).href,
  }));

  // Transform awards
  const awards = (sections.awards?.items || []).map((award: any, index: number) => ({
    id: award.id || `award-${index}`,
    title: award.title ?? award.name ?? '',
    awarder: award.awarder ?? '',
    date: award.date ?? '',
    website: sanitizeApiUrl(award.url).href,
    summary: award.summary ?? award.description ?? '',
  }));

  // Transform projects
  const projects = (sections.projects?.items || []).map((proj: any, index: number) => ({
    id: proj.id || `proj-${index}`,
    name: proj.name ?? '',
    description: proj.summary ?? proj.description ?? '',
    keywords: proj.keywords || [],
    url: sanitizeApiUrl(proj.url).href,
    dateRange: proj.date ?? '',
  }));

  // Transform references
  const references = (sections.references?.items || []).map((ref: any, index: number) => ({
    id: ref.id || `ref-${index}`,
    name: ref.name ?? '',
    description: ref.description ?? '',
    summary: ref.summary ?? '',
    website: sanitizeApiUrl(ref.url).href,
  }));

  // Transform volunteer
  const volunteer = (sections.volunteer?.items || []).map((vol: any, index: number) => ({
    id: vol.id || `vol-${index}`,
    organization: vol.organization ?? vol.name ?? '',
    position: vol.position ?? '',
    date: vol.date ?? '',
    location: vol.location ?? '',
    website: sanitizeApiUrl(vol.url).href,
    summary: vol.summary ?? vol.description ?? '',
  }));

  // Transform publications
  const publications = (sections.publications?.items || []).map((pub: any, index: number) => ({
    id: pub.id || `pub-${index}`,
    name: pub.name ?? pub.title ?? '',
    publisher: pub.publisher ?? '',
    date: pub.date ?? '',
    url: sanitizeApiUrl(pub.url).href,
    summary: pub.summary ?? pub.description ?? '',
  }));

  // Transform languages
  const languages = (sections.languages?.items || []).map((lang: any) => ({
    name: lang.name ?? '',
    description: lang.description ?? '',
    level: lang.level || 1,
  }));

  // Transform interests
  const interests = (sections.interests?.items || []).map((it: any) => ({
    name: it.name ?? '',
    keywords: Array.isArray(it.keywords) ? it.keywords : [],
  }));

  // Get template name from metadata
  const templateName = metadata?.template || 'azurill';

  return {
    id,
    templateName,
    layout: metadata?.layout,
    basics: {
      fullName: basics.name || '',
      email: basics.email || '',
      phone: basics.phone || '',
      location: basics.location || '',
      website: basics.url?.href || '',
      headline: basics.headline || '',
      summary: sections.summary?.content || '',
      picture: basics.picture?.url || '',
      profiles: (basics.customFields || []).map((field: any) => ({
        network: field.name || '',
        username: field.value || '',
        url: field.value || '',
      })),
    },
    experience,
    education,
    skills,
    certifications,
    awards,
    projects,
    publications,
    references,
    interests,
    languages,
    custom: (sections.custom && typeof sections.custom === 'object' && !Array.isArray(sections.custom)) ? sections.custom : {},
    css: { value: metadata?.css?.value || '/* */', visible: metadata?.css?.visible ?? false },
    lastUpdated: apiResume.updatedAt || new Date().toISOString(),
  };
};

// Helper function to transform local ResumeData to API format for saving
const transformLocalToApiFormat = (localData: ResumeData, title?: string, userId?: string): any => {
  const resumeTitle = title || `${localData.basics.fullName || 'Untitled'} - Resume`;
  const randomSuffix = Math.random().toString(36).substring(2, 7);
  const slug = resumeTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') + '-' + randomSuffix || 'untitled';

  const s = (val: any): string => {
    if (val == null || val === 'null' || val === 'undefined') return '';
    return String(val);
  };

  const genId = (): string => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let r = chars[Math.floor(Math.random() * 26)];
    for (let i = 0; i < 24; i++) r += chars[Math.floor(Math.random() * chars.length)];
    return r;
  };

  const validId = (id: any): string => {
    const str = s(id);
    return /^[a-z][a-z0-9]{23,}$/.test(str) ? str : genId();
  };

  const safeStr = (val: any) => { const v = s(val); return v; };

  const safeUrl = (href: any, label: any = '') => {
    const h = s(href);
    let validHref = '';
    if (h) {
      try { new URL(h); validHref = h; } catch { validHref = ''; }
    }
    return { label: s(label), href: validHref };
  };
  const experienceItems = (localData.experience || [])
    .filter(e => e.company || e.position)
    .map(e => ({
      id: validId(e.id),
      visible: true,
      company: safeStr(e.company),
      position: safeStr(e.position),
      location: safeStr((e as any).location),
      date: safeStr((e as any).dateRange) || (e.current ? s(e.startDate) + ' - Present' : (s(e.startDate) + ' - ' + s(e.endDate))),
      summary: safeStr(e.description),
      url: safeUrl((e as any).website),
    }));

  const educationItems = (localData.education || [])
    .filter(e => e.institution)
    .map(e => ({
      id: validId(e.id),
      visible: true,
      institution: safeStr(e.institution),
      studyType: safeStr(e.degree),
      area: safeStr(e.field),
      score: safeStr(e.gpa),
      date: safeStr(e.dateRange) || (e.current ? s(e.startDate) + ' - Present' : (s(e.startDate) + ' - ' + s(e.endDate))),
      summary: safeStr(e.description),
      url: safeUrl(e.website),
    }));

  const skillsItems = (localData.skills || [])
    .filter(sk => sk.name)
    .map(sk => ({
      id: validId(sk.id),
      visible: true,
      name: safeStr(sk.name),
      description: safeStr((sk as any).description || (sk.keywords || []).join(', ')),
      level: (sk as any).levelValue ? ((sk as any).levelValue + 1) : (sk.level === 'Expert' ? 5 : sk.level === 'Advanced' ? 4 : sk.level === 'Intermediate' ? 3 : 2),
      keywords: sk.keywords || [],
    }));

  const customFields = (localData.basics.profiles || []).map(p => ({
    id: genId(),
    name: s(p.network),
    value: s(p.url || p.username),
    icon: s(p.network?.toLowerCase()),
  }));

  return {
    title: resumeTitle,
    slug,
    visibility: 'private',
    locked: false,
    ...(userId ? { userId } : {}),
    data: {
      basics: {
        name: s(localData.basics.fullName),
        headline: s(localData.basics.headline),
        email: s(localData.basics.email),
        phone: s(localData.basics.phone),
        location: s(localData.basics.location),
        url: safeUrl(localData.basics.website),
        customFields: customFields,
        picture: {
          url: s(localData.basics.picture),
          size: 64,
          aspectRatio: 1,
          borderRadius: 0,
          effects: { hidden: false, border: false, grayscale: false },
        },
      },
      sections: {
        summary: {
          name: 'Summary', columns: 1, separateLinks: true, visible: true, id: 'summary',
          content: s(localData.basics.summary),
        },
        experience: {
          name: 'Experience', columns: 1, separateLinks: true, visible: true, id: 'experience',
          items: experienceItems,
        },
        education: {
          name: 'Education', columns: 1, separateLinks: true, visible: true, id: 'education',
          items: educationItems,
        },
        skills: {
          name: 'Skills', columns: 2, separateLinks: true, visible: true, id: 'skills',
          items: skillsItems,
        },
        certifications: {
          name: 'Certifications', columns: 1, separateLinks: true, visible: true, id: 'certifications',
          items: (localData.certifications || []).filter((c: any) => c.name).map((c: any) => ({
            id: validId(c.id), visible: true,
            name: safeStr(c.name),
            issuer: safeStr(c.issuer),
            date: safeStr(c.date || c.year),
            summary: safeStr(c.summary || c.description),
            url: safeUrl(c.url),
          })),
        },
        awards: {
          name: 'Awards', columns: 1, separateLinks: true, visible: true, id: 'awards',
          items: ((localData as any).awards || []).filter((a: any) => a.title || a.name).map((a: any) => ({
            id: validId(a.id), visible: true,
            title: safeStr(a.title || a.name),
            awarder: safeStr(a.awarder),
            date: safeStr(a.date),
            summary: safeStr(a.summary || a.description),
            url: safeUrl(a.website || a.url),
          })),
        },
        projects: {
          name: 'Projects', columns: 1, separateLinks: true, visible: true, id: 'projects',
          items: ((localData as any).projects || []).filter((p: any) => p.name).map((p: any) => ({
            id: validId(p.id), visible: true,
            name: safeStr(p.name),
            description: safeStr(p.description),
            date: safeStr(p.dateRange),
            summary: safeStr(p.description),
            keywords: p.keywords || [],
            url: safeUrl(p.url),
          })),
        },
        languages: {
          name: 'Languages', columns: 2, separateLinks: true, visible: true, id: 'languages',
          items: (localData.languages || []).filter((l: any) => l?.name || typeof l === 'string').map((l: any) => ({
            id: genId(), visible: true,
            name: typeof l === 'string' ? l : safeStr(l.name),
            description: typeof l === 'object' ? safeStr(l.description) : '-',
            level: typeof l === 'object' && l.level ? Number(l.level) : 4,
          })),
        },
        interests: {
          name: 'Interests', columns: 2, separateLinks: true, visible: true, id: 'interests',
          items: ((localData as any).interests || []).filter((i: any) => i?.name).map((i: any) => ({
            id: validId(i.id), visible: true,
            name: s(i.name),
            keywords: Array.isArray(i.keywords) ? i.keywords : [],
          })),
        },
        volunteer: {
          name: 'Volunteer', columns: 1, separateLinks: true, visible: true, id: 'volunteer',
          items: ((localData as any).volunteer || []).filter((v: any) => v.organization).map((v: any) => ({
            id: validId(v.id), visible: true,
            organization: safeStr(v.organization),
            position: safeStr(v.position),
            location: safeStr(v.location),
            date: safeStr(v.date),
            summary: safeStr(v.summary || v.description),
            url: safeUrl(v.website || v.url),
          })),
        },
        publications: {
          name: 'Publications', columns: 1, separateLinks: true, visible: true, id: 'publications',
          items: ((localData as any).publications || []).filter((p: any) => p.name).map((p: any) => ({
            id: validId(p.id), visible: true,
            name: safeStr(p.name || p.title),
            publisher: safeStr(p.publisher),
            date: safeStr(p.date),
            summary: safeStr(p.summary || p.description),
            url: safeUrl(p.url),
          })),
        },
        references: {
          name: 'References', columns: 1, separateLinks: true, visible: true, id: 'references',
          items: ((localData as any).references || []).filter((r: any) => r.name).map((r: any) => ({
            id: validId(r.id), visible: true,
            name: safeStr(r.name),
            description: safeStr(r.description),
            summary: safeStr(r.summary),
            url: safeUrl(r.website || r.url),
          })),
        },
        profiles: {
          name: 'Profiles', columns: 1, separateLinks: true, visible: true, id: 'profiles',
          items: (localData.basics.profiles || []).map(p => ({
            id: genId(), visible: true,
            network: s(p.network),
            username: s(p.username),
            icon: s(p.network?.toLowerCase()),
            url: safeUrl(p.url),
          })),
        },
        custom: {},
      },
      metadata: {
        template: s(localData.templateName?.toLowerCase()) || 'azurill',
        layout: (localData.layout && Array.isArray(localData.layout))
          ? localData.layout
          : [[['summary', 'experience', 'education', 'skills']]],
        css: { value: s(localData.css?.value) || '', visible: localData.css?.visible ?? false },
        page: { margin: 18, format: 'a4', options: { breakLine: true, pageNumbers: true } },
        theme: { background: '#ffffff', text: '#1f2937', primary: '#2563eb' },
        typography: {
          font: { family: 'Inter', subset: 'latin', variants: ['regular', '600'], size: 12 },
          lineHeight: 1.5, hideIcons: false, underlineLinks: true,
        },
        notes: '',
      },
    },
  };
};

const ResumeBuilderScreen = () => {
  const navigation = useNavigation<ResumeBuilderNavigationProp>();
  const route = useRoute<ResumeBuilderRouteProp>();
  const token = useAppSelector(state => state.auth.token);
  const user = useAppSelector(state => state.auth.user);
  const dispatch = useAppDispatch();
  const {hasConsented, saveConsent} = useAIConsent();
  const [showConsentModal, setShowConsentModal] = useState(false);

  const resumeId = route.params?.resumeId;
  const { data: builderSession } = useBuilderSession(true);
  const builderId = (builderSession as any)?.user?.id;
  const templateId = route.params?.templateId || 'azurill';
  const routeSelectedTemplate = (route.params as any)?.selectedTemplate;
  const extractedData = (route.params as any)?.extractedData;
  const extractedText = (route.params as any)?.extractedText;
  const initialTemplate =
    routeSelectedTemplate ||
    getTemplateById(templateId) ||
    RESUME_TEMPLATES[0];

  const [selectedTemplate, setSelectedTemplate] = useState(initialTemplate);

  useEffect(() => {
    const nextTemplate =
      routeSelectedTemplate ||
      getTemplateById(templateId) ||
      RESUME_TEMPLATES[0];

    setSelectedTemplate(nextTemplate);
    setCustomColor(nextTemplate.primaryColor);
    setCustomFont(nextTemplate.fontFamily);
    setResumeData(prev => ({...prev, templateName: nextTemplate.id}));
  }, [routeSelectedTemplate, templateId]);

  // Fetch resume detail from API if resumeId is provided
  const { data: apiResumeData, isLoading: isLoadingResume, isError, error } = useResume(resumeId || '');

  // Mutation hooks for saving
  const updateResumeMutation = useUpdateResume();
  const createResumeMutation = useCreateResume();

  // Use static data as default, will be replaced with API data when loaded or use extracted data if provided
  const getInitialResumeData = (): ResumeData => {
    if (extractedData) {
      return {
        ...STATIC_RESUME_DATA,
        ...extractedData,
        id: resumeId || 'new',
        templateName: selectedTemplate.id,
      } as ResumeData;
    }
    return {
      ...STATIC_RESUME_DATA,
      id: resumeId || 'new',
      templateName: selectedTemplate.id,
    };
  };

  const [resumeData, setResumeData] = useState<ResumeData>(getInitialResumeData());
  const [isDataLoaded, setIsDataLoaded] = useState(!resumeId || !!extractedData); // If no resumeId or extracted data provided, data is already "loaded"

  const [activeTab, setActiveTab] = useState<ResumeBuilderTabId>('basics');
  const [customColor, setCustomColor] = useState(selectedTemplate.primaryColor);
  const [customFont, setCustomFont] = useState<string>(selectedTemplate.fontFamily);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [creditModalMessage, setCreditModalMessage] = useState('');
  const [isCreditAllowed, setIsCreditAllowed] = useState(true);
  const [isCheckingCredits, setIsCheckingCredits] = useState(false);
  const [downloadSuccessModal, setDownloadSuccessModal] = useState({
    visible: false,
    filePath: '',
  });

  // Log extracted text if provided
  useEffect(() => {
    if (extractedText) {
    }
  }, [extractedText]);

  // Effect to transform and set API data when loaded (update/edit flow)
  useEffect(() => {
    if (apiResumeData && resumeId) {
      // In the transform flow, extractedData already has all the content.
      // The API returns a blank resume (just created), so we must NOT overwrite
      // the extracted data with empty API data.
      if (extractedData) {
        setIsDataLoaded(true);
        return;
      }

      // The API may wrap the resume in a `data` envelope, e.g.:
      //   { data: { id, title, data: { basics, sections, metadata } } }
      // We need to unwrap to get the actual resume object:
      //   { id, title, data: { basics, sections, metadata } }
      const raw = apiResumeData as any;
      let resumePayload: any = raw;
      if (
        raw.data &&
        typeof raw.data === 'object' &&
        !Array.isArray(raw.data) &&
        raw.data.data &&
        typeof raw.data.data === 'object' &&
        raw.data.data.basics
      ) {
        // Response is double-wrapped: { data: { id, title, data: { basics, ... } } }
        resumePayload = raw.data;
      }
      const transformedData = transformApiResumeToLocal(resumePayload);
      setResumeData(transformedData);

      // Resolve the template from the resume metadata
      // Account for both wrapped and unwrapped response shapes
      const metadataTemplate =
        resumePayload?.data?.metadata?.template ||
        (raw as any)?.data?.metadata?.template ||
        routeSelectedTemplate?.id ||
        templateId;
      const apiTemplate = getTemplateById(metadataTemplate);
      if (apiTemplate) {
        setCustomColor(apiTemplate.primaryColor);
        setCustomFont(apiTemplate.fontFamily);
        setSelectedTemplate(apiTemplate);
        setResumeData(prev => ({ ...prev, templateName: apiTemplate.id }));
      }

      setIsDataLoaded(true);
    }
  }, [apiResumeData, resumeId, routeSelectedTemplate, templateId]);

  const tabs: ResumeBuilderTab[] = [
    { id: 'basics', label: 'Basics', icon: 'account' },
    { id: 'experience', label: 'Experience', icon: 'briefcase' },
    { id: 'education', label: 'Education', icon: 'school' },
    { id: 'skills', label: 'Skills', icon: 'lightbulb' },
    { id: 'languages', label: 'Languages', icon: 'translate' },
    { id: 'awards', label: 'Awards', icon: 'trophy' },
    { id: 'certifications', label: 'Certifications', icon: 'certificate' },
    { id: 'interests', label: 'Interests', icon: 'star' },
    { id: 'projects', label: 'Projects', icon: 'folder' },
    { id: 'publications', label: 'Publications', icon: 'file-document' },
    { id: 'volunteer', label: 'Volunteering', icon: 'account-heart' },
    { id: 'references', label: 'References', icon: 'account-box' },
    { id: 'customize', label: 'Customize', icon: 'palette' },
  ];


  const updateBasics = (field: string, value: string) => {
    setResumeData(prev => ({
      ...prev,
      basics: { ...prev.basics, [field]: value },
    }));
  };

  const addProfile = () => {
    setResumeData(prev => ({
      ...prev,
      basics: {
        ...prev.basics,
        profiles: [...(prev.basics.profiles || []), { network: '', username: '', url: '' }],
      },
    }));
  };

  const updateProfile = (index: number, field: string, value: string) => {
    setResumeData(prev => {
      const profiles = [...(prev.basics.profiles || [])];
      profiles[index] = { ...profiles[index], [field]: value };
      return { ...prev, basics: { ...prev.basics, profiles } };
    });
  };

  const removeProfile = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      basics: {
        ...prev.basics,
        profiles: (prev.basics.profiles || []).filter((_, i) => i !== index),
      },
    }));
  };

  const addExperience = () => {
    const newExp: ResumeExperience = {
      id: Date.now().toString(),
      company: '',
      position: '',
      location: '',
      website: '',
      dateRange: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    };
    setResumeData(prev => ({
      ...prev,
      experience: [...prev.experience, newExp],
    }));
  };

  const updateExperience = (index: number, field: string, value: any) => {
    setResumeData(prev => {
      const newExperience = [...prev.experience];
      newExperience[index] = { ...newExperience[index], [field]: value };
      return { ...prev, experience: newExperience };
    });
  };

  const removeExperience = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index),
    }));
  };

  const addEducation = () => {
    const newEdu: ResumeEducation = {
      id: Date.now().toString(),
      institution: '',
      degree: '',
      field: '',
      location: '',
      website: '',
      dateRange: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    };
    setResumeData(prev => ({
      ...prev,
      education: [...prev.education, newEdu],
    }));
  };

  const updateEducation = (index: number, field: string, value: any) => {
    setResumeData(prev => {
      const newEducation = [...prev.education];
      newEducation[index] = { ...newEducation[index], [field]: value };
      return { ...prev, education: newEducation };
    });
  };

  const removeEducation = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index),
    }));
  };

  const addSkill = () => {
    const newSkill: ResumeSkill = {
      id: Date.now().toString(),
      name: '',
      level: 'Intermediate',
      levelValue: 2,
      description: '',
      keywords: [],
    };
    setResumeData(prev => ({
      ...prev,
      skills: [...prev.skills, newSkill],
    }));
  };

  const updateSkill = (index: number, field: string, value: any) => {
    setResumeData(prev => {
      const newSkills = [...prev.skills];
      newSkills[index] = { ...newSkills[index], [field]: value };
      return { ...prev, skills: newSkills };
    });
  };

  const removeSkill = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index),
    }));
  };

  const addAward = () => {
    const newAward = {
      id: Date.now().toString(),
      title: '',
      awarder: '',
      date: '',
      website: '',
      summary: '',
    };
    setResumeData(prev => ({ ...prev, awards: [...(prev.awards || []), newAward] }));
  };

  const updateAward = (index: number, field: string, value: string) => {
    setResumeData(prev => {
      const arr = [...(prev.awards || [])];
      arr[index] = { ...arr[index], [field]: value };
      return { ...prev, awards: arr };
    });
  };

  const removeAward = (index: number) => {
    setResumeData(prev => ({ ...prev, awards: (prev.awards || []).filter((_, i) => i !== index) }));
  };

  const addCertification = () => {
    const newCert = {
      id: Date.now().toString(),
      name: '',
      issuer: '',
      date: '',
      url: '',
      summary: '',
    };
    setResumeData(prev => ({ ...prev, certifications: [...(prev.certifications || []), newCert] }));
  };

  const updateCertification = (index: number, field: string, value: string) => {
    setResumeData(prev => {
      const arr = [...(prev.certifications || [])];
      arr[index] = { ...arr[index], [field]: value };
      return { ...prev, certifications: arr };
    });
  };

  const removeCertification = (index: number) => {
    setResumeData(prev => ({ ...prev, certifications: (prev.certifications || []).filter((_, i) => i !== index) }));
  };

  const addInterest = () => {
    const newItem = { id: Date.now().toString(), name: '', keywords: [] };
    setResumeData(prev => ({ ...prev, interests: [...(prev.interests || []), newItem] }));
  };

  const updateInterest = (index: number, field: string, value: any) => {
    setResumeData(prev => {
      const arr = [...(prev.interests || [])];
      if (!arr[index]) return prev;
      arr[index] = { ...arr[index], [field]: value };
      return { ...prev, interests: arr };
    });
  };

  const removeInterest = (index: number) => {
    setResumeData(prev => ({ ...prev, interests: (prev.interests || []).filter((_, i) => i !== index) }));
  };

  const addProject = () => {
    const newProj = {
      id: Date.now().toString(),
      name: '',
      role: '',
      dateRange: '',
      url: '',
      description: '',
      keywords: [],
    };
    setResumeData(prev => ({ ...prev, projects: [...(prev.projects || []), newProj] }));
  };

  const updateProject = (index: number, field: string, value: any) => {
    setResumeData(prev => {
      const arr = [...(prev.projects || [])];
      if (!arr[index]) return prev;
      arr[index] = { ...arr[index], [field]: value };
      return { ...prev, projects: arr };
    });
  };

  const removeProject = (index: number) => {
    setResumeData(prev => ({ ...prev, projects: (prev.projects || []).filter((_, i) => i !== index) }));
  };

  const addPublication = () => {
    const newPub = {
      id: Date.now().toString(),
      name: '',
      publisher: '',
      date: '',
      url: '',
      summary: '',
    };
    setResumeData(prev => ({ ...prev, publications: [...(prev.publications || []), newPub] }));
  };

  const updatePublication = (index: number, field: string, value: string) => {
    setResumeData(prev => {
      const arr = [...(prev.publications || [])];
      if (!arr[index]) return prev;
      arr[index] = { ...arr[index], [field]: value };
      return { ...prev, publications: arr };
    });
  };

  const removePublication = (index: number) => {
    setResumeData(prev => ({ ...prev, publications: (prev.publications || []).filter((_, i) => i !== index) }));
  };

  const addVolunteer = () => {
    const newVol = {
      id: Date.now().toString(),
      organization: '',
      position: '',
      date: '',
      location: '',
      website: '',
      summary: '',
    };
    setResumeData(prev => ({ ...prev, volunteer: [...(prev.volunteer || []), newVol] }));
  };

  const updateVolunteer = (index: number, field: string, value: string) => {
    setResumeData(prev => {
      const arr = [...(prev.volunteer || [])];
      if (!arr[index]) return prev;
      arr[index] = { ...arr[index], [field]: value };
      return { ...prev, volunteer: arr };
    });
  };

  const removeVolunteer = (index: number) => {
    setResumeData(prev => ({ ...prev, volunteer: (prev.volunteer || []).filter((_, i) => i !== index) }));
  };

  const addReference = () => {
    const newRef = {
      id: Date.now().toString(),
      name: '',
      description: '',
      website: '',
      summary: '',
    };
    setResumeData(prev => ({ ...prev, references: [...(prev.references || []), newRef] }));
  };

  const updateReference = (index: number, field: string, value: string) => {
    setResumeData(prev => {
      const arr = [...(prev.references || [])];
      if (!arr[index]) return prev;
      arr[index] = { ...arr[index], [field]: value };
      return { ...prev, references: arr };
    });
  };

  const removeReference = (index: number) => {
    setResumeData(prev => ({ ...prev, references: (prev.references || []).filter((_, i) => i !== index) }));
  };

  const addLanguage = () => {
    // Add an object so we can store name, description and level
    setResumeData(prev => ({
      ...prev,
      languages: [...(prev.languages || []), { name: '', description: '', level: 1 }],
    }));
  };

  const updateLanguage = (index: number, field: 'name' | 'description' | 'level', value: any) => {
    setResumeData(prev => {
      const langs = [...(prev.languages || [])];
      const current = langs[index];
      const item = typeof current === 'string' ? { name: current, description: '', level: 1 } : { ...current };
      (item as any)[field] = value;
      langs[index] = item;
      return { ...prev, languages: langs };
    });
  };

  const removeLanguage = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      languages: (prev.languages || []).filter((_, i) => i !== index),
    }));
  };

  const handleSave = async () => {
    if (!hasConsented) {
      setShowConsentModal(true);
      return;
    }
    try {
      setIsSaving(true);
      const apiPayload = transformLocalToApiFormat(resumeData, undefined, builderId);

      if (resumeId && resumeId !== 'new') {
        await updateResumeMutation.mutateAsync({ id: resumeId, data: apiPayload });
        Toast.show({ type: 'success', text1: 'Success', text2: 'Resume updated successfully!' });
      } else {
        const createResult = await createResumeMutation.mutateAsync(apiPayload);
        const newId = createResult?.data?.id || createResult?.id;
        if (!newId) {
          throw new Error('Failed to create resume — no ID returned');
        }
        Toast.show({ type: 'success', text1: 'Success', text2: 'Resume created successfully!' });
      }
      navigation.goBack();
    } catch (err: any) {
      // errBody shape: { error, status, body: { statusCode, message, errors: [...] } }
      const innerBody = err?.body?.body || err?.body || {};
      const apiMessage = innerBody?.message || err?.message || '';
      const validationErrors: any[] = innerBody?.errors || [];

      let msg = 'Failed to save resume. Please try again.';
      if (apiMessage === 'ResumeSlugAlreadyExists') {
        msg = 'This resume slug already exists. Please rename your resume.';
      } else if (validationErrors.length > 0) {
        msg = validationErrors
          .map((e: any) => {
            const field = Array.isArray(e.path) ? e.path.slice(-2).join('.') : '';
            return field ? `${field}: ${e.message}` : e.message;
          })
          .join('\n');
      } else if (apiMessage) {
        msg = apiMessage;
      }
      Toast.show({ type: 'error', text1: 'Cannot Save Resume', text2: msg, visibilityTime: 6000 });
    } finally {
      setIsSaving(false);
    }
  };

  // Check credits before download and show confirmation modal
  const handleDownloadWithCreditCheck = async () => {
    if (!token) {
      Alert.alert('Authentication Required', 'Please login to download resume');
      return;
    }

    // First show confirmation modal
    setIsCreditAllowed(true);
    const sourceAction = route.params?.sourceAction || 'resume_builder';
    const actionLabel = sourceAction === 'resume_transform' ? 'Resume Transform' : 'Resume Builder';
    setCreditModalMessage(`1 credit will be deducted from your ${actionLabel} balance for this download. Do you want to proceed?`);
    setShowCreditModal(true);
  };

  const handleActualDeductionAndDownload = async () => {
    if (!token) return;

    setIsCheckingCredits(true);
    const sourceAction = route.params?.sourceAction || 'resume_builder';

    try {
      const creditResponse = await apiService.checkCredits(token, sourceAction);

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
        
        // Start the actual download
        handleDownloadPDF(); 
      } else {
        // Failed - Likely no credits
        setIsCreditAllowed(false);
        setCreditModalMessage(creditResponse.message || 'Insufficient resume credits. Please upgrade your plan.');
        setShowCreditModal(true);
      }
    } catch (error: any) {
      Alert.alert('Error', 'Failed to process resume credit. Please try again.');
    } finally {
      setIsCheckingCredits(false);
    }
  };

  const handleActualDownload = () => {
    handleDownloadPDF();
  };

  // Handle credit modal confirmation
  const handleCreditModalConfirm = () => {
    setShowCreditModal(false);
    if (isCreditAllowed) {
      // If it was the initial "Confirm Download" modal
      handleActualDeductionAndDownload();
    } else {
      // If it was an "Insufficient Credits" error modal
      // 🔥 Redirect to Subscription
      navigation.navigate('MainTabs', { screen: 'Subscription' } as any);
    }
  };

  // Handle credit modal cancel
  const handleCreditModalCancel = () => {
    setShowCreditModal(false);
  };

  const handleDownloadPDF = async () => {
    try {
      setIsGeneratingPDF(true);

      const result = await generateResumePDF(
        resumeData,
        selectedTemplate,
        customColor,
        customFont,
      );

      setIsGeneratingPDF(false);

      if (!result.success) {
        Alert.alert('Error', result.error || 'Failed to generate PDF');
        return;
      }

      setDownloadSuccessModal({
        visible: true,
        filePath: result.filePath || '',
      });
    } catch (error) {
      setIsGeneratingPDF(false);
      Alert.alert('Error', 'An unexpected error occurred while generating PDF');
    }
  };

  const handleCloseDownloadSuccess = () => {
    setDownloadSuccessModal(prev => ({...prev, visible: false}));
  };

  const handleOpenDownloadedPDF = async () => {
    if (!downloadSuccessModal.filePath) {
      handleCloseDownloadSuccess();
      return;
    }

    try {
      const fileUri = downloadSuccessModal.filePath.startsWith('content://')
        ? downloadSuccessModal.filePath
        : downloadSuccessModal.filePath.startsWith('file://')
        ? downloadSuccessModal.filePath
        : `file://${downloadSuccessModal.filePath}`;

      await FileViewer.open(fileUri, {
        showOpenWithDialog: true,
        displayName: 'Resume.pdf',
      });
      handleCloseDownloadSuccess();
    } catch (openError) {
      Alert.alert(
        'Cannot Open PDF',
        'No PDF viewer app found. Please install a PDF viewer to open this file.',
        [{text: 'OK'}],
      );
    }
  };

  // Show loading state while fetching resume data
  if (resumeId && (isLoadingResume || !isDataLoaded)) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Resume Builder</Text>
            <Text style={styles.headerSubtitle}>Loading...</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading resume data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show error state if fetching failed
  if (resumeId && isError) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Resume Builder</Text>
            <Text style={styles.headerSubtitle}>Error</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <Icon name="alert-circle-outline" size={64} color={COLORS.error} />
          <Text style={styles.errorText}>Failed to load resume</Text>
          <Text style={styles.errorSubtext}>{(error as Error)?.message || 'An error occurred'}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => navigation.goBack()}>
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Resume Builder</Text>
          <Text style={styles.headerSubtitle}>{selectedTemplate.name} Template</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => {
              navigation.navigate('ResumePreview', {
                resumeData,
                template: selectedTemplate,
                customColor,
                customFont,
              });
            }}
            style={styles.iconButton}
            disabled={isGeneratingPDF}>
            <Icon name="eye" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDownloadWithCreditCheck} style={styles.iconButton} disabled={isGeneratingPDF || isSaving || isCheckingCredits}>
            {isGeneratingPDF || isCheckingCredits ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Icon name="download" size={24} color={COLORS.primary} />
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSave} style={[styles.saveButton, isSaving && styles.saveButtonDisabled]} disabled={isGeneratingPDF || isSaving}>
            {isSaving ? (
              <ActivityIndicator size="small" color={COLORS.textWhite} />
            ) : (
              <Icon name="check" size={24} color={COLORS.textWhite} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tab,
                activeTab === tab.id && styles.tabActive,
              ]}
              onPress={() => setActiveTab(tab.id)}>
              <Icon
                name={tab.icon as any}
                size={20}
                color={activeTab === tab.id ? COLORS.primary : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab.id && styles.tabTextActive,
                ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'basics' && (
          <ResumeBasicsForm
            data={resumeData.basics}
            onChange={updateBasics}
            onAddProfile={addProfile}
            onUpdateProfile={updateProfile}
            onRemoveProfile={removeProfile}
          />
        )}

        {activeTab === 'experience' && (
          <ResumeExperienceForm
            experiences={resumeData.experience}
            onAdd={addExperience}
            onUpdate={updateExperience}
            onRemove={removeExperience}
          />
        )}

        {activeTab === 'education' && (
          <ResumeEducationForm
            education={resumeData.education}
            onAdd={addEducation}
            onUpdate={updateEducation}
            onRemove={removeEducation}
          />
        )}

        {activeTab === 'skills' && (
          <ResumeSkillsForm
            skills={resumeData.skills}
            onAdd={addSkill}
            onUpdate={updateSkill}
            onRemove={removeSkill}
          />
        )}

        {activeTab === 'languages' && (
          <ResumeLanguagesForm
            languages={resumeData.languages || []}
            onAdd={addLanguage}
            onUpdate={updateLanguage}
            onRemove={removeLanguage}
          />
        )}

        {activeTab === 'awards' && (
          <ResumeAwardsForm
            awards={resumeData.awards || []}
            onAdd={addAward}
            onUpdate={updateAward as any}
            onRemove={removeAward}
          />
        )}

        {activeTab === 'certifications' && (
          <ResumeCertificationsForm
            certifications={resumeData.certifications || []}
            onAdd={addCertification}
            onUpdate={updateCertification as any}
            onRemove={removeCertification}
          />
        )}

        {activeTab === 'interests' && (
          <ResumeInterestsForm
            interests={resumeData.interests || []}
            onAdd={addInterest}
            onUpdate={updateInterest as any}
            onRemove={removeInterest}
          />
        )}

        {activeTab === 'projects' && (
          <ResumeProjectsForm
            projects={resumeData.projects || []}
            onAdd={addProject}
            onUpdate={updateProject as any}
            onRemove={removeProject}
          />
        )}

        {activeTab === 'publications' && (
          <ResumePublicationsForm
            publications={resumeData.publications || []}
            onAdd={addPublication}
            onUpdate={updatePublication as any}
            onRemove={removePublication}
          />
        )}

        {activeTab === 'volunteer' && (
          <ResumeVolunteerForm
            volunteer={resumeData.volunteer || []}
            onAdd={addVolunteer}
            onUpdate={updateVolunteer as any}
            onRemove={removeVolunteer}
          />
        )}

        {activeTab === 'references' && (
          <ResumeReferencesForm
            references={resumeData.references || []}
            onAdd={addReference}
            onUpdate={updateReference as any}
            onRemove={removeReference}
          />
        )}

        {activeTab === 'customize' && (
          <View style={styles.customizeSection}>
            <Text style={styles.customizeTitle}>Customize Your Resume</Text>
            <Text style={styles.templatesLabel}>Choose a template</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.templatesScroller}>
              {RESUME_TEMPLATES.map((template) => {
                const isActive = template.id === selectedTemplate.id;
                return (
                  <TouchableOpacity
                    key={template.id}
                    style={[styles.templateThumbWrap, isActive && styles.templateThumbActive]}
                    onPress={() => {
                      setSelectedTemplate(template);
                      setCustomColor(template.primaryColor);
                      setCustomFont(template.fontFamily);
                      setResumeData(prev => ({ ...prev, templateName: template.id }));
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={styles.templateThumb}>
                      <Image source={template.thumbnail} style={styles.templateImage} resizeMode="cover" />
                    </View>
                    <Text
                      style={[styles.templateThumbLabel, isActive && styles.templateThumbLabelActive]}
                      numberOfLines={2}>
                      {template.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <ColorPicker selectedColor={customColor} onSelectColor={setCustomColor} />
            <FontSelector selectedFont={customFont} onSelectFont={setCustomFont} />
            <LayoutEditor
              layout={resumeData.layout || [[['basics'], ['summary', 'experience', 'education', 'skills']]]}
              onChange={(newLayout) => setResumeData(prev => ({ ...prev, layout: newLayout }))}
            />
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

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
              {isCreditAllowed ? 'Confirm Download' : 'Cannot Download'}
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
                    <Text style={styles.creditModalConfirmText}>Download</Text>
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

      <Modal
        visible={downloadSuccessModal.visible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseDownloadSuccess}>
        <View style={styles.downloadModalOverlay}>
          <View style={styles.downloadModalCard}>
            <View style={styles.downloadIconGlow}>
              <View style={styles.downloadIconCircle}>
                <Icon name="file-check-outline" size={38} color={COLORS.textWhite} />
              </View>
            </View>

            <Text style={styles.downloadModalTitle}>Resume Downloaded</Text>
            <Text style={styles.downloadModalMessage}>
              Your resume PDF has been saved successfully.
            </Text>

            <View style={styles.downloadInfoBox}>
              <Icon name="folder-download-outline" size={20} color={COLORS.primary} />
              <View style={styles.downloadInfoTextWrap}>
                <Text style={styles.downloadInfoLabel}>Saved File</Text>
                <Text style={styles.downloadInfoValue} numberOfLines={1}>
                  {downloadSuccessModal.filePath
                    ? downloadSuccessModal.filePath.split('/').pop()
                    : 'Resume.pdf'}
                </Text>
              </View>
            </View>

            <View style={styles.downloadModalActions}>
              <TouchableOpacity
                style={styles.downloadSecondaryButton}
                onPress={handleCloseDownloadSuccess}
                activeOpacity={0.85}>
                <Text style={styles.downloadSecondaryText}>Done</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.downloadPrimaryButton}
                onPress={handleOpenDownloadedPDF}
                activeOpacity={0.85}>
                <Text style={styles.downloadPrimaryText}>Open PDF</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ConsentModal
        isVisible={showConsentModal}
        onAccept={async () => {
          await saveConsent(true);
          setShowConsentModal(false);
          handleSave();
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundGray,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerCenter: {
    flex: 1,
    marginHorizontal: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  iconButton: {
    padding: SPACING.sm,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  tabBar: {
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabsContainer: {
    paddingHorizontal: SPACING.sm,
    gap: SPACING.xs,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    gap: SPACING.xs,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  customizeSection: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  customizeTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  templatesLabel: {
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    fontSize: FONT_SIZES.sm,
  },
  templatesScroller: {
    gap: SPACING.md,
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.xs,
    marginBottom: SPACING.md,
  },
  templateThumbWrap: {
    width: 110,
    alignItems: 'center',
    paddingBottom: SPACING.xs,
  },
  templateThumbActive: {
    transform: [{scale: 1.02}],
  },
  templateThumb: {
    width: 84,
    height: 110,
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingTop: 4,
  },
  templateImage: {
    width: '92%',
    height: '96%',
    alignSelf: 'center',
    borderRadius: BORDER_RADIUS.sm,
  },
  templateThumbLabel: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
    width: '100%',
    lineHeight: 16,
    minHeight: 32,
  },
  templateThumbLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.backgroundGray,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  bottomPadding: {
    height: SPACING.xl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  errorText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.error,
  },
  errorSubtext: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  retryButtonText: {
    color: COLORS.textWhite,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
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
  downloadModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  downloadModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.background,
    borderRadius: 28,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F4D7D9',
    ...Platform.select({
      android: {elevation: 18},
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 24,
        shadowOffset: {width: 0, height: 12},
      },
    }),
  },
  downloadIconGlow: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#F7E8E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  downloadIconCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadModalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  downloadModalMessage: {
    fontSize: FONT_SIZES.md,
    lineHeight: 22,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  downloadInfoBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7F7',
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: '#F3DCDD',
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  downloadInfoTextWrap: {
    flex: 1,
  },
  downloadInfoLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  downloadInfoValue: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  downloadModalActions: {
    width: '100%',
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  downloadSecondaryButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadPrimaryButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      android: {elevation: 4},
      ios: {
        shadowColor: COLORS.primary,
        shadowOpacity: 0.35,
        shadowRadius: 12,
        shadowOffset: {width: 0, height: 6},
      },
    }),
  },
  downloadSecondaryText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  downloadPrimaryText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textWhite,
  },
});

export default ResumeBuilderScreen;
