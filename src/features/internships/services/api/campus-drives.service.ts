import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import { CampusDrive, CampusDrivesResponse, DriveRegistration } from '../../types/campus-drive.types';

function unwrapPayload(response: any): any {
  if (response?.data?.data !== undefined) return response.data.data;
  if (response?.data !== undefined) return response.data;
  return response;
}

function normalizeDrive(raw: any): CampusDrive {
  const driveDate = raw?.driveDate ?? raw?.startDate ?? raw?.createdAt ?? new Date().toISOString();
  const eligibilityCriteria = raw?.eligibilityCriteria && typeof raw.eligibilityCriteria === 'object'
    ? raw.eligibilityCriteria
    : {};
  const allowedBranches = Array.isArray(eligibilityCriteria.allowedBranches)
    ? eligibilityCriteria.allowedBranches
    : Array.isArray(raw?.branchesAllowed)
      ? raw.branchesAllowed
      : [];
  const allowedYears = Array.isArray(eligibilityCriteria.allowedYears)
    ? eligibilityCriteria.allowedYears
    : Array.isArray(raw?.passoutYears)
      ? raw.passoutYears.map((item: any) => String(item))
      : [];
  const opportunityItems = Array.isArray(raw?.opportunities)
    ? raw.opportunities.map((item: any) => {
        const opportunity = item?.opportunity ?? item;
        return {
          id: String(opportunity?.id ?? item?.opportunityId ?? item?.id ?? ''),
          title: opportunity?.title,
          type: opportunity?.type,
          status: opportunity?.status,
        };
      }).filter((item: any) => item.id)
    : [];
  const instituteItems = Array.isArray(raw?.institutes)
    ? raw.institutes.map((item: any) => {
        const institute = item?.institute ?? item;
        return {
          id: String(institute?.id ?? item?.instituteId ?? item?.id ?? ''),
          name: String(institute?.name ?? item?.name ?? ''),
          city: institute?.city ?? item?.city ?? null,
          state: institute?.state ?? item?.state ?? null,
        };
      }).filter((item: any) => item.id && item.name)
    : [];

  return {
    id: String(raw?.id ?? ''),
    companyId: String(raw?.companyId ?? raw?.company?.id ?? ''),
    company: raw?.company,
    title: String(raw?.title ?? 'Campus drive'),
    description: String(raw?.description ?? ''),
    status: String(raw?.status ?? 'UPCOMING'),
    approvalStatus: raw?.approvalStatus,
    startDate: String(driveDate),
    endDate: String(raw?.endDate ?? driveDate),
    driveDate: String(driveDate),
    registrationDeadline: String(raw?.registrationDeadline ?? ''),
    totalPositions: Number(raw?.totalPositions ?? raw?._count?.registrations ?? 0),
    totalRegistered: Number(raw?.totalRegistered ?? raw?._count?.registrations ?? 0),
    eligibilityCriteria: {
      ...eligibilityCriteria,
      allowedBranches,
      allowedYears,
      otherCriteria: Array.isArray(eligibilityCriteria.otherCriteria) ? eligibilityCriteria.otherCriteria : [],
    },
    opportunities: opportunityItems,
    registrationStatus: raw?.registrationStatus,
    registeredAt: raw?.registeredAt,
    isEligible: raw?.isEligible,
    ineligibilityReason: raw?.ineligibilityReason ?? raw?.ineligibleReason,
    venue: raw?.venue ?? raw?.venueDetails?.address ?? '',
    institutes: instituteItems,
    createdAt: String(raw?.createdAt ?? driveDate),
    updatedAt: String(raw?.updatedAt ?? raw?.createdAt ?? driveDate),
  };
}

class InternCampusDrivesService {
  async getCampusDrives(
    page = 1,
    pageSize = 20,
    options?: { upcoming?: boolean; status?: string; instituteId?: string; companyId?: string },
  ): Promise<CampusDrivesResponse> {
    const response = await internApiClient.get<CampusDrivesResponse>(
      INTERN_API_ENDPOINTS.CAMPUS_DRIVES.LIST,
      {
        params: {
          page,
          limit: pageSize,
          upcoming: options?.upcoming,
          status: options?.status,
          instituteId: options?.instituteId,
          companyId: options?.companyId,
        },
      },
    );
    const payload = unwrapPayload(response) ?? {};
    const data = payload.data ?? payload.items ?? payload ?? [];
    const meta = payload.meta ?? {};
    return {
      data: Array.isArray(data) ? data.map(normalizeDrive) : [],
      total: meta.total ?? payload.total ?? (Array.isArray(data) ? data.length : 0),
      page: meta.page ?? payload.page ?? page,
      pageSize: meta.limit ?? meta.pageSize ?? payload.pageSize ?? pageSize,
      totalPages: meta.totalPages ?? payload.totalPages ?? 1,
    };
  }

  async getDriveDetails(id: string): Promise<CampusDrive> {
    const response = await internApiClient.get<CampusDrive>(
      INTERN_API_ENDPOINTS.CAMPUS_DRIVES.DETAILS(id),
    );
    return normalizeDrive(unwrapPayload(response));
  }

  async registerForDrive(driveId: string): Promise<DriveRegistration> {
    const response = await internApiClient.post<DriveRegistration>(
      INTERN_API_ENDPOINTS.CAMPUS_DRIVES.REGISTER(driveId),
    );
    return unwrapPayload(response);
  }

  async getMyRegistrations(page = 1, pageSize = 20): Promise<{
    data: DriveRegistration[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const response = await internApiClient.get(
      INTERN_API_ENDPOINTS.CAMPUS_DRIVES.MY_REGISTRATIONS,
      { params: { page, limit: pageSize } },
    );
    const payload = unwrapPayload(response) ?? {};
    const data = payload.data ?? payload.items ?? [];
    const meta = payload.meta ?? {};
    return {
      data,
      total: meta.total ?? payload.total ?? data.length,
      page: meta.page ?? payload.page ?? page,
      pageSize: meta.limit ?? meta.pageSize ?? payload.pageSize ?? pageSize,
      totalPages: meta.totalPages ?? payload.totalPages ?? 1,
    };
  }
}

export const internCampusDrivesService = new InternCampusDrivesService();
export default internCampusDrivesService;
