import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import { internTokenService } from './token.service';
import { normalizeAssetUrl } from '../../utils/asset-url';
import {
  Opportunity,
  SearchOpportunitiesRequest,
  OpportunitiesResponse,
} from '../../types/opportunity.types';

function normalizeOpportunity(item: any): any {
  const toTextArray = (value: any): string[] => {
    if (Array.isArray(value)) {
      return value
        .map(entry => {
          if (typeof entry === 'string') return entry.trim();
          if (entry == null) return '';
          return String(entry).trim();
        })
        .filter(Boolean);
    }

    if (typeof value === 'string') {
      return value
        .split(/\r?\n|[•·]|,(?=\s*[A-Z0-9])/)
        .map(entry => entry.replace(/^[-*\s]+/, '').trim())
        .filter(Boolean);
    }

    return [];
  };

  const toLocationLabel = (location: any): string => {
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
  };

  const locations = Array.isArray(item?.locations)
    ? item.locations.map((location: any) => toLocationLabel(location)).filter((location: string) => Boolean(location))
    : item?.location
      ? [toLocationLabel(item.location)]
      : [];

  const skills = Array.isArray(item?.skills)
    ? item.skills.map((skill: any) => ({
        id: skill?.id ?? skill?.skill?.id,
        name: skill?.name ?? skill?.skill?.name ?? skill?.skillName ?? '',
      })).filter((skill: any) => Boolean(skill.name))
    : [];

  return {
    ...item,
    company: item?.company
      ? {
          ...item.company,
          logoUrl: normalizeAssetUrl(item.company.logoUrl ?? item.company.logo),
        }
      : undefined,
    locations,
    skills,
    isRemote: item?.isRemote ?? (item?.workMode === 'REMOTE' || item?.isWfh),
    stipendAmount: item?.stipendAmount != null ? Number(item.stipendAmount) : item?.stipendAmount,
    salaryMin: item?.salaryMin != null ? Number(item.salaryMin) : item?.salaryMin,
    salaryMax: item?.salaryMax != null ? Number(item.salaryMax) : item?.salaryMax,
    duration: item?.duration ?? item?.durationUnit,
    applicationDeadline: item?.applicationDeadline ?? item?.deadline,
    postedDate: item?.postedDate ?? item?.publishedAt ?? item?.createdAt ?? item?.updatedAt,
    requirements: toTextArray(item?.requirements),
    responsibilities: toTextArray(item?.responsibilities),
    perks: toTextArray(item?.perks ?? item?.benefits),
  };
}

function normalizeListResponse(response: any, fallbackPage = 1, fallbackPageSize = 20): OpportunitiesResponse {
  const payload = response?.data ?? response ?? {};
  const data = Array.isArray(payload)
    ? payload
    : payload.data ?? payload.items ?? [];
  const meta = payload.meta ?? {};
  const total = meta.total ?? payload.total ?? data.length;
  const page = meta.page ?? payload.page ?? fallbackPage;
  const pageSize = meta.limit ?? meta.pageSize ?? payload.pageSize ?? fallbackPageSize;
  const totalPages = meta.totalPages ?? payload.totalPages ?? Math.max(1, Math.ceil(total / pageSize));

  return {
    data: data.map(normalizeOpportunity),
    total,
    page,
    pageSize,
    totalPages,
    meta: {
      total,
      page,
      limit: pageSize,
      totalPages,
      unreadCount: meta.unreadCount,
    } as any,
  } as OpportunitiesResponse;
}

function unwrapPayload(response: any): any {
  if (response?.data?.data !== undefined) return response.data.data;
  if (response?.data !== undefined) return response.data;
  return response;
}

function toComparableId(value: any): string {
  if (value == null) return '';
  return String(value).trim();
}

async function enrichSavedState(items: any[]): Promise<any[]> {
  if (!Array.isArray(items) || items.length === 0) return items;

  try {
    const token = await internTokenService.getUsableAccessToken();
    if (!token) return items;

    const response = await internApiClient.get(INTERN_API_ENDPOINTS.OPPORTUNITIES.SAVED, {
      params: { page: 1, limit: 200 },
    });
    const payload = response?.data as any;
    const savedItems = Array.isArray(payload)
      ? payload
      : payload?.data ?? payload?.items ?? [];

    const savedIds = new Set(
      savedItems
        .map((entry: any) => entry?.opportunity?.id ?? entry?.opportunityId ?? entry?.id)
        .filter(Boolean),
    );

    return items.map(item => ({
      ...item,
      isSaved: savedIds.has(item.id) || Boolean(item.isSaved),
    }));
  } catch {
    return items;
  }
}

async function enrichCandidateState(items: any[]): Promise<any[]> {
  if (!Array.isArray(items) || items.length === 0) return items;

  try {
    const token = await internTokenService.getUsableAccessToken();
    if (!token) return items;

    const [savedResponse, applicationsResponse] = await Promise.allSettled([
      internApiClient.get(INTERN_API_ENDPOINTS.OPPORTUNITIES.SAVED),
      internApiClient.get(INTERN_API_ENDPOINTS.APPLICATIONS.LIST, {
        params: { page: 1, limit: 200 },
      }),
    ]);

    const savedItems = savedResponse.status === 'fulfilled'
      ? (Array.isArray(savedResponse.value?.data)
        ? savedResponse.value.data
        : savedResponse.value?.data?.data ?? savedResponse.value?.data?.items ?? [])
      : [];

    const applicationItems = applicationsResponse.status === 'fulfilled'
      ? (Array.isArray(applicationsResponse.value?.data)
        ? applicationsResponse.value.data
        : applicationsResponse.value?.data?.data ?? applicationsResponse.value?.data?.items ?? [])
      : [];

    const savedIds = new Set(
      savedItems
        .map((entry: any) => toComparableId(entry?.opportunity?.id ?? entry?.opportunityId ?? entry?.id))
        .filter(Boolean),
    );

    const appliedIds = new Set(
      applicationItems
        .map((entry: any) => toComparableId(
          entry?.opportunityId
          ?? entry?.opportunity?.id
          ?? entry?.jobId
          ?? entry?.internshipId,
        ))
        .filter(Boolean),
    );

    return items.map(item => ({
      ...item,
      isSaved: savedIds.has(toComparableId(item.id)) || Boolean(item.isSaved),
      hasApplied: appliedIds.has(toComparableId(item.id)) || Boolean(item.hasApplied ?? item.isApplied),
      isApplied: appliedIds.has(toComparableId(item.id)) || Boolean(item.isApplied ?? item.hasApplied),
    }));
  } catch {
    return items;
  }
}

class InternOpportunitiesService {
  async getOpportunities(page = 1, pageSize = 20): Promise<OpportunitiesResponse> {
    const response = await internApiClient.get<OpportunitiesResponse>(
      INTERN_API_ENDPOINTS.OPPORTUNITIES.LIST,
      { params: { page, limit: pageSize } },
    );
    const normalized = normalizeListResponse(response, page, pageSize);
    return {
      ...normalized,
      data: await enrichCandidateState(normalized.data),
    };
  }

  async searchOpportunities(params: SearchOpportunitiesRequest): Promise<OpportunitiesResponse> {
    const { query, pageSize, limit, experience, ...rest } = params as any;
    const effectivePageSize = pageSize ?? limit ?? 20;
    const searchParams = {
      ...rest,
      ...(query ? { search: query } : {}),
      ...(experience != null ? { experienceMin: experience, experienceMax: experience } : {}),
      page: params.page ?? 1,
      limit: effectivePageSize,
    };
    const response = await internApiClient.get<OpportunitiesResponse>(
      INTERN_API_ENDPOINTS.OPPORTUNITIES.SEARCH,
      { params: searchParams },
    );
    const normalized = normalizeListResponse(response, params.page ?? 1, effectivePageSize);
    return {
      ...normalized,
      data: await enrichCandidateState(normalized.data),
    };
  }

  async getOpportunityDetails(id: string): Promise<Opportunity> {
    const response = await internApiClient.get<Opportunity>(
      INTERN_API_ENDPOINTS.OPPORTUNITIES.DETAILS(id),
    );
    const enriched = await enrichCandidateState([normalizeOpportunity(unwrapPayload(response))]);
    return enriched[0] as Opportunity;
  }

  async getTrendingOpportunities(limit = 10): Promise<OpportunitiesResponse> {
    const response = await internApiClient.get<OpportunitiesResponse>(
      INTERN_API_ENDPOINTS.OPPORTUNITIES.TRENDING,
      { params: { limit } },
    );
    const normalized = normalizeListResponse(response, 1, limit);
    return {
      ...normalized,
      data: await enrichCandidateState(normalized.data),
    };
  }

  async getRecommendedOpportunities(limit = 10): Promise<OpportunitiesResponse> {
    const response = await internApiClient.get<OpportunitiesResponse>(
      INTERN_API_ENDPOINTS.OPPORTUNITIES.RECOMMENDED,
      { params: { limit } },
    );
    const normalized = normalizeListResponse(response, 1, limit);
    return {
      ...normalized,
      data: await enrichCandidateState(normalized.data),
    };
  }

  async saveOpportunity(id: string): Promise<{ success: boolean }> {
    await internApiClient.post(INTERN_API_ENDPOINTS.OPPORTUNITIES.SAVE(id));
    return { success: true };
  }

  async unsaveOpportunity(id: string): Promise<{ success: boolean }> {
    await internApiClient.delete(INTERN_API_ENDPOINTS.OPPORTUNITIES.UNSAVE(id));
    return { success: true };
  }

  async getSavedOpportunities(page = 1, pageSize = 20): Promise<OpportunitiesResponse> {
    const response = await internApiClient.get<OpportunitiesResponse>(
      INTERN_API_ENDPOINTS.OPPORTUNITIES.SAVED,
      { params: { page, limit: pageSize } },
    );
    const payload = response.data as any;
    const savedItems = Array.isArray(payload)
      ? payload
      : payload?.data ?? payload?.items ?? [];
    const opportunities = savedItems.map((item: any) => ({
      ...normalizeOpportunity(item?.opportunity ?? item),
      isSaved: true,
    }));
    const total = opportunities.length;

    return {
      data: await enrichCandidateState(opportunities),
      total,
      page,
      pageSize: opportunities.length || pageSize,
      totalPages: 1,
      meta: {
        total,
        page,
        limit: opportunities.length || pageSize,
        totalPages: 1,
      } as any,
    } as OpportunitiesResponse;
  }
}

export const internOpportunitiesService = new InternOpportunitiesService();
export default internOpportunitiesService;
