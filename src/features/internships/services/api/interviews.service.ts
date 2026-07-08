import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import { normalizeAssetUrl } from '../../utils/asset-url';
import {
  InternInterview,
  InternInterviewsResponse,
  ScheduleInternInterviewRequest,
  InternInterviewFeedback,
} from '../../types/interview.types';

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

function toNumber(value: any): number | undefined {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function pickFirstString(...values: any[]): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return undefined;
}

function isInterviewResponsePending(item: any, latestAction?: string, candidateResponseNote?: string): boolean {
  const explicitPending = item?.isResponsePending ?? item?.pendingResponse ?? item?.awaitingCandidateResponse;
  if (explicitPending !== undefined && explicitPending !== null) {
    return Boolean(explicitPending);
  }

  const normalizedStatus = String(item?.status ?? '').toUpperCase();
  const normalizedAction = String(latestAction ?? '').toUpperCase();
  const hasCandidateReply = Boolean(
    candidateResponseNote ||
    item?.candidateNotes ||
    item?.respondedAt ||
    item?.responded_at ||
    item?.candidateRespondedAt ||
    item?.responseAt ||
    item?.candidateAcceptedAt ||
    item?.candidateDeclinedAt ||
    item?.acceptedAt ||
    item?.declinedAt ||
    item?.confirmedByCandidate ||
    item?.candidateConfirmed ||
    item?.candidateAccepted
  );

  if (['ACCEPT', 'ACCEPTED', 'DECLINE', 'DECLINED', 'RESCHEDULE', 'RESCHEDULED', 'CONFIRM', 'CONFIRMED'].includes(normalizedAction)) {
    return false;
  }

  if (hasCandidateReply) {
    return false;
  }

  if (normalizedStatus === 'CONFIRMED') {
    return false;
  }

  return ['SCHEDULED', 'CONFIRMED', 'RESCHEDULED'].includes(normalizedStatus);
}

function normalizeInterview(item: any): any {
  const opportunity = item?.application?.opportunity ?? item?.opportunity;
  const normalizedLocations = Array.isArray(opportunity?.locations)
    ? opportunity.locations.map((location: any) => toLocationLabel(location)).filter(Boolean)
    : opportunity?.location
      ? [toLocationLabel(opportunity.location)].filter(Boolean)
      : [];
  const roundName = pickFirstString(
    item?.roundLabel,
    item?.roundName,
    item?.round?.label,
    item?.round?.name,
    item?.stageName,
    typeof item?.round === 'string' ? item.round : undefined,
  );
  const roundNumber = toNumber(item?.roundNumber ?? item?.round?.number ?? item?.round_no);
  const round = roundName ?? (roundNumber ? `Round ${roundNumber}` : undefined);
  const meetingLink = pickFirstString(item?.meetingLink, item?.meetingUrl, item?.meetingURL, item?.link);
  const scheduledAt = pickFirstString(
    item?.scheduledAt,
    item?.dateTime,
    item?.date_time,
    item?.startTime,
    item?.start_time,
    item?.interviewDate,
  );
  const proposedScheduledAt = pickFirstString(
    item?.proposedScheduledAt,
    item?.proposedDateTime,
    item?.proposed_date_time,
  );
  const employerNote = pickFirstString(
    item?.employerNote,
    item?.recruiterNote,
    item?.recruiter_note,
    item?.note,
    item?.notes,
    item?.description,
  );
  const candidateResponseNote = pickFirstString(
    item?.candidateResponseNote,
    item?.candidateNotes,
    item?.responseNote,
    item?.response_note,
    item?.candidateNote,
    item?.candidate_note,
    item?.rescheduleReason,
  );
  const locationDetails = pickFirstString(
    item?.locationDetails,
    toLocationLabel(item?.location),
    toLocationLabel(item?.venue),
    normalizedLocations[0],
  );
  const interviewerName = pickFirstString(
    item?.interviewerName,
    item?.interviewer?.name,
    [item?.interviewer?.firstName, item?.interviewer?.lastName].filter(Boolean).join(' '),
  );
  const recruiterName = pickFirstString(
    item?.recruiterName,
    item?.recruiter?.name,
    [item?.recruiter?.firstName, item?.recruiter?.lastName].filter(Boolean).join(' '),
  );
  const latestAction = pickFirstString(item?.latestAction, item?.candidateAction, item?.responseStatus);

  return {
    ...item,
    scheduledAt: scheduledAt ?? item?.scheduledAt,
    proposedScheduledAt,
    meetingLink,
    locationDetails,
    timezone: pickFirstString(item?.timezone, item?.timeZone),
    mode: pickFirstString(item?.mode, item?.interviewMode, item?.type),
    round,
    roundNumber,
    interviewerName,
    recruiterName,
    employerNote,
    candidateResponseNote,
    latestAction,
    isResponsePending: isInterviewResponsePending(item, latestAction, candidateResponseNote),
    estimatedDuration: toNumber(item?.estimatedDuration ?? item?.duration ?? item?.durationMinutes),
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

class InternInterviewsService {
  async getMyInterviews(page = 1, pageSize = 20): Promise<InternInterviewsResponse> {
    const response = await internApiClient.get<InternInterviewsResponse>(
      INTERN_API_ENDPOINTS.INTERVIEWS.LIST,
      { params: { page, limit: pageSize } },
    );
    const payload = unwrapPayload(response) ?? {};
    return {
      data: (payload.data ?? payload.items ?? payload ?? []).map(normalizeInterview),
      total: payload.meta?.total ?? payload.total ?? 0,
      page: payload.meta?.page ?? payload.page ?? page,
      pageSize: payload.meta?.limit ?? payload.pageSize ?? pageSize,
      totalPages: payload.meta?.totalPages ?? payload.totalPages ?? 1,
      meta: payload.meta,
    } as InternInterviewsResponse;
  }

  async getInterviewDetails(id: string): Promise<InternInterview> {
    try {
      const response = await internApiClient.get<InternInterview>(
        INTERN_API_ENDPOINTS.INTERVIEWS.DETAILS(id),
      );
      return normalizeInterview(unwrapPayload(response));
    } catch (error: any) {
      const listResponse = await this.getMyInterviews(1, 100);
      const interview = (listResponse.data ?? []).find(item => item.id === id);

      if (!interview) {
        throw error ?? new Error('Interview not found');
      }

      return interview;
    }
  }

  async scheduleInterview(data: ScheduleInternInterviewRequest): Promise<InternInterview> {
    const response = await internApiClient.post<InternInterview>(
      INTERN_API_ENDPOINTS.INTERVIEWS.SCHEDULE,
      data,
    );
    return normalizeInterview(unwrapPayload(response));
  }

  async rescheduleInterview(id: string, scheduledAt: string): Promise<InternInterview> {
    const response = await internApiClient.patch<InternInterview>(
      INTERN_API_ENDPOINTS.INTERVIEWS.RESCHEDULE(id),
      { scheduledAt },
    );
    return normalizeInterview(unwrapPayload(response));
  }

  async cancelInterview(id: string, reason?: string): Promise<{ success: boolean }> {
    const response = await internApiClient.post(
      INTERN_API_ENDPOINTS.INTERVIEWS.CANCEL(id),
      { reason },
    );
    return unwrapPayload(response);
  }

  async submitFeedback(id: string, feedback: InternInterviewFeedback): Promise<InternInterview> {
    const response = await internApiClient.patch<InternInterview>(
      INTERN_API_ENDPOINTS.INTERVIEWS.FEEDBACK(id),
      feedback,
    );
    return unwrapPayload(response);
  }

  async respondToInterview(
    id: string,
    payload: {
      action: 'ACCEPT' | 'DECLINE' | 'RESCHEDULE';
      note?: string;
      proposedScheduledAt?: string;
    },
  ): Promise<InternInterview> {
    const response = await internApiClient.patch(
      INTERN_API_ENDPOINTS.APPLICATIONS.INTERVIEW_RESPOND(id),
      payload,
    );
    const normalized = normalizeInterview(unwrapPayload(response));
    return {
      ...normalized,
      message: response?.data?.message ?? response?.message,
    } as InternInterview;
  }

  async completeInterview(id: string): Promise<InternInterview> {
    const response = await internApiClient.patch(
      INTERN_API_ENDPOINTS.APPLICATIONS.INTERVIEW_COMPLETE(id),
    );
    const normalized = normalizeInterview(unwrapPayload(response));
    return {
      ...normalized,
      message: response?.data?.message ?? response?.message,
    } as InternInterview;
  }
}

export const internInterviewsService = new InternInterviewsService();
export default internInterviewsService;
