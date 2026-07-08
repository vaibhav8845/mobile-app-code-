import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import { normalizeAssetUrl } from '../../utils/asset-url';
import {
  Application,
  ApplicationsResponse,
  SubmitApplicationRequest,
  ApplicationTimeline,
} from '../../types/application.types';

function unwrapPayload(response: any): any {
  if (response?.data?.data !== undefined) return response.data.data;
  if (response?.data !== undefined) return response.data;
  return response;
}

function toLocationLabel(location: any): string {
  if (typeof location === 'string') return location.trim();
  if (!location || typeof location !== 'object') return '';
  return [
    location?.label,
    location?.location,
    location?.city,
    location?.state,
    location?.country,
    location?.name,
  ]
    .filter((part, index, parts) => Boolean(part) && parts.indexOf(part) === index)
    .join(', ')
    .trim();
}

function normalizeApplication(item: any): any {
  const opportunity = item?.opportunity;
  const normalizedLocations = Array.isArray(opportunity?.locations)
    ? opportunity.locations.map((location: any) => toLocationLabel(location)).filter(Boolean)
    : opportunity?.location
      ? [toLocationLabel(opportunity.location)].filter(Boolean)
      : [];

  return {
    ...item,
    opportunity: opportunity
      ? {
          ...opportunity,
          locations: normalizedLocations,
          company: opportunity.company
            ? {
                ...opportunity.company,
                logoUrl: normalizeAssetUrl(opportunity.company.logoUrl ?? opportunity.company.logo),
              }
            : undefined,
        }
      : opportunity,
  };
}

function normalizeApplicationsResponse(response: any, fallbackPage = 1, fallbackPageSize = 20): ApplicationsResponse {
  const payload = unwrapPayload(response) ?? {};
  const data = (Array.isArray(payload) ? payload : payload.data ?? payload.items ?? []).map(normalizeApplication);
  const meta = payload.meta ?? {};
  const total = meta.total ?? payload.total ?? data.length;
  const page = meta.page ?? payload.page ?? fallbackPage;
  const pageSize = meta.limit ?? meta.pageSize ?? payload.pageSize ?? fallbackPageSize;
  const totalPages = meta.totalPages ?? payload.totalPages ?? Math.max(1, Math.ceil(total / pageSize));

  return {
    data,
    total,
    page,
    pageSize,
    totalPages,
    meta: {
      total,
      page,
      limit: pageSize,
      totalPages,
    } as any,
  } as ApplicationsResponse;
}

class InternApplicationsService {
  async getMyApplications(page = 1, pageSize = 20): Promise<ApplicationsResponse> {
    const response = await internApiClient.get<ApplicationsResponse>(
      INTERN_API_ENDPOINTS.APPLICATIONS.LIST,
      { params: { page, limit: pageSize } },
    );
    return normalizeApplicationsResponse(response, page, pageSize);
  }

  async hasAppliedToOpportunity(opportunityId: string): Promise<boolean> {
    const response = await this.getMyApplications(1, 1000);
    const targetId = String(opportunityId).trim();

    return response.data.some((entry: any) => {
      const appliedId = String(
        entry?.opportunityId
        ?? entry?.opportunity?.id
        ?? entry?.jobId
        ?? entry?.internshipId
        ?? '',
      ).trim();

      return Boolean(appliedId) && appliedId === targetId;
    });
  }

  async getApplicationDetails(id: string): Promise<Application> {
    const response = await internApiClient.get<Application>(
      INTERN_API_ENDPOINTS.APPLICATIONS.DETAILS(id),
    );
    return normalizeApplication(unwrapPayload(response));
  }

  async submitApplication(data: SubmitApplicationRequest): Promise<Application> {
    const response = await internApiClient.post<Application>(
      INTERN_API_ENDPOINTS.APPLICATIONS.SUBMIT,
      data,
    );
    return normalizeApplication(unwrapPayload(response));
  }

  async withdrawApplication(id: string, reason?: string): Promise<{ success: boolean }> {
    const response = await internApiClient.patch(
      INTERN_API_ENDPOINTS.APPLICATIONS.WITHDRAW(id),
      { reason },
    );
    return normalizeApplication(unwrapPayload(response));
  }

  async getApplicationTimeline(id: string): Promise<ApplicationTimeline[]> {
    const response = await internApiClient.get<ApplicationTimeline[]>(
      INTERN_API_ENDPOINTS.APPLICATIONS.TIMELINE(id),
    );
    return unwrapPayload(response);
  }
}

export const internApplicationsService = new InternApplicationsService();
export default internApplicationsService;
