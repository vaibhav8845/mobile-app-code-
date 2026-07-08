import { internApiClient } from './api-client';
import { INTERN_API_ENDPOINTS } from '../../constants/api.constants';
import { UploadResponse } from '../../types/api.types';

class InternUploadService {
  private unwrapPayload(response: any): any {
    if (response?.data?.data !== undefined) return response.data.data;
    if (response?.data !== undefined) return response.data;
    return response;
  }

  async uploadFile(uri: string, fileName: string, mimeType = 'application/octet-stream'): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', { uri, name: fileName, type: mimeType } as any);
    const response = await internApiClient.post<UploadResponse>(
      INTERN_API_ENDPOINTS.UPLOAD.FILE,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return this.unwrapPayload(response);
  }

  async uploadImage(uri: string, fileName: string): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', { uri, name: fileName, type: 'image/jpeg' } as any);
    const response = await internApiClient.post<UploadResponse>(
      INTERN_API_ENDPOINTS.UPLOAD.IMAGE,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return this.unwrapPayload(response);
  }

  async uploadResume(uri: string, fileName: string, mimeType = 'application/pdf'): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', { uri, name: fileName, type: mimeType } as any);
    formData.append('name', fileName.replace(/\.[^/.]+$/, ''));
    const response = await internApiClient.post<UploadResponse>(
      INTERN_API_ENDPOINTS.UPLOAD.RESUME,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return this.unwrapPayload(response);
  }

  async uploadDocument(uri: string, fileName: string, mimeType = 'application/octet-stream'): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', { uri, name: fileName, type: mimeType } as any);
    const response = await internApiClient.post<UploadResponse>(
      INTERN_API_ENDPOINTS.UPLOAD.DOCUMENT,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return this.unwrapPayload(response);
  }
}

export const internUploadService = new InternUploadService();
export default internUploadService;
