import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import {
  InternCandidateProfile,
  InternEducation,
  InternExperience,
} from '../../types/auth.types';
import { normalizeProfileImageUrl } from '../../utils/profile-image';

function buildEmptyProfile(): InternCandidateProfile {
  const now = new Date().toISOString();
  return {
    id: 'main-app-profile',
    userId: 'main-app-user',
    firstName: '',
    lastName: '',
    isOpenToWork: true,
    createdAt: now,
    updatedAt: now,
  };
}

function mapMainProfileToCandidateProfile(payload: any, fallbackUser?: any): InternCandidateProfile {
  const raw = payload?.candidateProfile ?? payload?.data ?? payload ?? {};
  const profile = buildEmptyProfile();
  const name = String(
    raw?.name ??
    raw?.full_name ??
    [raw?.firstName ?? raw?.first_name, raw?.lastName ?? raw?.last_name].filter(Boolean).join(' ') ??
    fallbackUser?.name ??
    '',
  ).trim();
  const [firstName = '', ...lastParts] = name.split(/\s+/).filter(Boolean);
  const lastName = lastParts.join(' ');
  const normalizedAvatar = normalizeProfileImageUrl(
    raw?.avatarUrl ??
    raw?.avatar_url ??
    raw?.profileImage ??
    raw?.profile_image ??
    raw?.image,
  );

  return {
    ...profile,
    id: String(raw?.id ?? fallbackUser?.id ?? profile.id),
    userId: String(fallbackUser?.id ?? raw?.user_id ?? raw?.id ?? profile.userId),
    firstName: raw?.firstName ?? raw?.first_name ?? firstName,
    lastName: raw?.lastName ?? raw?.last_name ?? lastName,
    headline: raw?.headline ?? raw?.current_job_title ?? raw?.job_title ?? '',
    bio: raw?.bio ?? '',
    avatarUrl: normalizedAvatar,
    profileImage: normalizedAvatar,
    careerScore: Number(raw?.careerScore ?? 0),
    isOpenToWork: raw?.isOpenToWork ?? true,
    location: raw?.location ?? raw?.city ?? raw?.address ?? '',
    currentLocation: raw?.currentLocation ?? raw?.city ?? raw?.address ?? '',
    experience: Array.isArray(raw?.experience) ? raw.experience : [],
    yearsOfExperience:
      raw?.yearsOfExperience != null
        ? Number(raw.yearsOfExperience)
        : raw?.years_of_experience != null
          ? Number(raw.years_of_experience)
          : raw?.experience != null && !Array.isArray(raw.experience)
            ? Number(raw.experience)
            : undefined,
    linkedinUrl: raw?.linkedinUrl ?? '',
    githubUrl: raw?.githubUrl ?? '',
    portfolioUrl: raw?.portfolioUrl ?? '',
    websiteUrl: raw?.websiteUrl ?? '',
    skills: Array.isArray(raw?.skills_and_proficiencies)
      ? raw.skills_and_proficiencies
      : typeof raw?.skills_and_proficiencies === 'string' && raw.skills_and_proficiencies.trim()
        ? raw.skills_and_proficiencies.split(',').map((skill: string, index: number) => ({
            id: `${index}`,
            candidateId: String(fallbackUser?.id ?? raw?.id ?? 'main-app-user'),
            skillId: `${index}`,
            skillName: skill.trim(),
            level: 'INTERMEDIATE',
            endorsementCount: 0,
            createdAt: raw?.updated_at ?? raw?.updatedAt ?? profile.updatedAt,
          }))
        : Array.isArray(raw?.skills)
          ? raw.skills
          : [],
    education: Array.isArray(raw?.education) ? raw.education : [],
    socialLinks: Array.isArray(raw?.socialLinks) ? raw.socialLinks : [],
    projects: Array.isArray(raw?.projects) ? raw.projects : [],
    certifications: Array.isArray(raw?.certifications) ? raw.certifications : [],
    createdAt: raw?.created_at ?? raw?.createdAt ?? profile.createdAt,
    updatedAt: raw?.updated_at ?? raw?.updatedAt ?? profile.updatedAt,
  };
}

function normalizeCandidateProfile(payload: any): InternCandidateProfile {
  return mapMainProfileToCandidateProfile(payload, null);
}

function unwrapPayload(response: any): any {
  if (response?.data?.data !== undefined) return response.data.data;
  if (response?.data !== undefined) return response.data;
  return response;
}

class InternUserService {
  async getProfile(): Promise<InternCandidateProfile> {
    const response = await internApiClient.get<InternCandidateProfile>(
      INTERN_API_ENDPOINTS.USER.PROFILE,
    );
    return normalizeCandidateProfile(response.data);
  }

  async updateProfile(data: Partial<InternCandidateProfile>): Promise<InternCandidateProfile> {
    const response = await internApiClient.put<InternCandidateProfile>(
      INTERN_API_ENDPOINTS.USER.UPDATE_PROFILE,
      data,
    );
    return normalizeCandidateProfile(response.data);
  }

  async updateProfileImage(imageUrl: string): Promise<InternCandidateProfile> {
    return this.updateProfile({ avatarUrl: imageUrl });
  }

  async getStats(): Promise<{ applications: number; savedJobs: number; profileViews: number }> {
    const response = await internApiClient.get(INTERN_API_ENDPOINTS.USER.STATS);
    return response.data?.data ?? response.data;
  }

  async getDashboard(): Promise<{ upcomingInterviews?: any[] }> {
    const response = await internApiClient.get(INTERN_API_ENDPOINTS.USER.DASHBOARD);
    return response.data?.data ?? response.data;
  }

  async getRecommendations(): Promise<{
    matchedSkills: string[];
    assessments: any[];
    learning: any[];
    profileSignals?: any;
  }> {
    const response = await internApiClient.get(INTERN_API_ENDPOINTS.USER.RECOMMENDATIONS);
    const payload = unwrapPayload(response) ?? {};
    return {
      matchedSkills: Array.isArray(payload?.matchedSkills) ? payload.matchedSkills : [],
      assessments: Array.isArray(payload?.assessments) ? payload.assessments : [],
      learning: Array.isArray(payload?.learning) ? payload.learning : [],
      profileSignals: payload?.profileSignals,
    };
  }

  async issueLearningCertificate(courseId: string): Promise<any> {
    const response = await internApiClient.post(
      INTERN_API_ENDPOINTS.USER.LEARNING_CERTIFICATES,
      { courseId },
    );
    return unwrapPayload(response);
  }

  async addEducation(data: Partial<InternEducation>): Promise<InternEducation> {
    const response = await internApiClient.post(
      INTERN_API_ENDPOINTS.USER.EDUCATION,
      data,
    );
    return response.data?.data ?? response.data;
  }

  async updateEducation(id: string, data: Partial<InternEducation>): Promise<InternEducation> {
    const response = await internApiClient.put(
      INTERN_API_ENDPOINTS.USER.EDUCATION_BY_ID(id),
      data,
    );
    return response.data?.data ?? response.data;
  }

  async deleteEducation(id: string): Promise<void> {
    await internApiClient.delete(INTERN_API_ENDPOINTS.USER.EDUCATION_BY_ID(id));
  }

  async addExperience(data: Partial<InternExperience>): Promise<InternExperience> {
    const response = await internApiClient.post(
      INTERN_API_ENDPOINTS.USER.EXPERIENCE,
      data,
    );
    return response.data?.data ?? response.data;
  }

  async updateExperience(id: string, data: Partial<InternExperience>): Promise<InternExperience> {
    const response = await internApiClient.put(
      INTERN_API_ENDPOINTS.USER.EXPERIENCE_BY_ID(id),
      data,
    );
    return response.data?.data ?? response.data;
  }

  async deleteExperience(id: string): Promise<void> {
    await internApiClient.delete(INTERN_API_ENDPOINTS.USER.EXPERIENCE_BY_ID(id));
  }
}

export const internUserService = new InternUserService();
export default internUserService;
