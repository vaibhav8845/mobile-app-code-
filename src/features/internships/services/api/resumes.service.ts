import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import {
  InternResume,
  InternResumesResponse,
  CreateInternResumeRequest,
  UpdateInternResumeRequest,
} from '../../types/resume.types';

function unwrapPayload(response: any): any {
  if (response?.data?.data !== undefined) return response.data.data;
  if (response?.data !== undefined) return response.data;
  return response;
}

class InternResumesService {
  async getMyResumes(page = 1, pageSize = 20): Promise<InternResumesResponse> {
    const response = await internApiClient.get<InternResumesResponse>(
      INTERN_API_ENDPOINTS.RESUMES.LIST,
      { params: { page, limit: pageSize } },
    );
    const payload = unwrapPayload(response) ?? {};
    const candidateProfile = payload?.candidateProfile ?? payload?.data?.candidateProfile ?? payload;
    const resumes = Array.isArray(candidateProfile?.resumes)
      ? candidateProfile.resumes
      : Array.isArray(payload?.resumes)
        ? payload.resumes
        : Array.isArray(payload?.data?.resumes)
          ? payload.data.resumes
          : [];

    return {
      data: resumes,
      total: resumes.length,
      page,
      pageSize,
      totalPages: 1,
    } as InternResumesResponse;
  }

  async getResumeDetails(id: string): Promise<InternResume> {
    const response = await internApiClient.get<InternResume>(
      INTERN_API_ENDPOINTS.RESUMES.DETAILS(id),
    );
    const payload = unwrapPayload(response) ?? {};
    const candidateProfile = payload?.candidateProfile ?? payload;
    const resumes = Array.isArray(candidateProfile?.resumes)
      ? candidateProfile.resumes
      : Array.isArray(payload?.resumes)
        ? payload.resumes
        : [];
    const resume = resumes.find((item: any) => item.id === id);

    if (!resume) {
      throw new Error('Resume not found');
    }

    return resume;
  }

  async createResume(data: CreateInternResumeRequest): Promise<InternResume> {
    const response = await internApiClient.post<InternResume>(
      INTERN_API_ENDPOINTS.RESUMES.CREATE,
      data,
    );
    return unwrapPayload(response);
  }

  async updateResume(id: string, data: UpdateInternResumeRequest): Promise<InternResume> {
    const response = await internApiClient.patch<InternResume>(
      INTERN_API_ENDPOINTS.RESUMES.UPDATE(id),
      data,
    );
    return unwrapPayload(response);
  }

  async deleteResume(id: string): Promise<{ success: boolean }> {
    const response = await internApiClient.delete(INTERN_API_ENDPOINTS.RESUMES.DELETE(id));
    return unwrapPayload(response) ?? { success: true };
  }

  async downloadResume(id: string): Promise<{ url: string }> {
    const response = await internApiClient.get(INTERN_API_ENDPOINTS.RESUMES.DOWNLOAD(id));
    return unwrapPayload(response);
  }

  async setDefaultResume(id: string): Promise<{ success: boolean }> {
    const response = await internApiClient.patch(INTERN_API_ENDPOINTS.RESUMES.SET_DEFAULT(id));
    return unwrapPayload(response) ?? { success: true };
  }
}

export const internResumesService = new InternResumesService();
export default internResumesService;
