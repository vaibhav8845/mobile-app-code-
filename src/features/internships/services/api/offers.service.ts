import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';

function unwrapPayload(response: any): any {
  if (response?.data?.data !== undefined) return response.data.data;
  if (response?.data !== undefined) return response.data;
  return response;
}

class InternOffersService {
  async getOfferByToken(token: string): Promise<any> {
    const response = await internApiClient.get(INTERN_API_ENDPOINTS.OFFERS.BY_TOKEN(token));
    return unwrapPayload(response);
  }

  async respondToOffer(token: string, data: { accept: boolean; reason?: string }): Promise<any> {
    const response = await internApiClient.post(INTERN_API_ENDPOINTS.OFFERS.RESPOND(token), data);
    return unwrapPayload(response);
  }

  async getMyOnboardings(): Promise<any[]> {
    const response = await internApiClient.get(INTERN_API_ENDPOINTS.OFFERS.MY_ONBOARDINGS);
    const payload = unwrapPayload(response);
    return Array.isArray(payload) ? payload : payload?.data ?? [];
  }

  async getMyOnboardingDetails(id: string): Promise<any> {
    const response = await internApiClient.get(INTERN_API_ENDPOINTS.OFFERS.MY_ONBOARDING_DETAILS(id));
    return unwrapPayload(response);
  }
}

export const internOffersService = new InternOffersService();
export default internOffersService;
