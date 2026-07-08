import axios from 'axios';

// API Base URLs
// NOTE: Make sure these URLs are accessible from your device/emulator
// For local development on Android emulator, use: http://10.0.2.2:PORT
// For local development on physical device, use your machine's IP address
const BASE_URL = 'https://www.interviewaxis.com/api';
const RESUME_BASE_URL = 'https://builder.interviewaxis.com/api';
const BUILDER_AUTH_URL = 'https://builder.interviewaxis.com/api/auth';
const INTERVIEW_BOT_BASE_URL = 'https://api.interviewaxis.com';
const WEBHOOK_URL = 'https://flow.interviewaxis.com/webhook/0c0c4faf-52c4-4199-bc35-27a37f1df4fe';

export interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  errors?: Record<string, string[]> | string;
  data?: T;
}

export interface AuthResponse {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    credits: string;
    free_interview_limit: number;
    is_profile_updated: string;
    first_login: number;
    resume_builder_access: number;
    created_at?: string;
    updated_at?: string;
  };
  token: string;
  chack_credits: boolean;
  redirect_to: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface GoogleLoginRequest {
  google_id: string;
  name: string;
  email: string;
  avatar: string;
}

export interface LinkedInLoginRequest {
  linkedin_id: string;
  name: string;
  email: string;
  avatar: string;
}

export interface AppleLoginRequest {
  apple_id: string;
  name: string;
  email: string;
  identityToken: string;
}

export interface BuilderLoginRequest {
  identifier: string;
  password: string;
}

export interface BuilderAuthResponse {
  status: string;
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    picture: string | null;
    username: string;
    locale: string;
    provider: string;
    twoFactorEnabled: boolean;
    createdAt: string;
    updatedAt: string;
  };
}

class ApiService {
  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {},
    baseUrl: string = BASE_URL,
  ): Promise<ApiResponse<T>> {
    const url = `${baseUrl}${endpoint}`;

    const isFormData = options.body instanceof FormData;

    const config: RequestInit = {
      headers: isFormData
        ? {
          // Do NOT set Content-Type for FormData – fetch sets it automatically with boundary
          ...options.headers,
        }
        : {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      ...options,
    };

    console.log('🚀 API Request:', {
      url,
      method: config.method || 'GET',
      headers: config.headers,
      body: config.body,
    });

    try {
      const response = await fetch(url, config);
      const contentType = response.headers.get('content-type');
      
      let data;
      const responseText = await response.text();
      
      if (contentType && contentType.includes('application/json')) {
        try {
          data = JSON.parse(responseText);
        } catch (e) {
          throw { 
            status: response.status, 
            message: 'Invalid JSON response from server', 
            body: responseText.substring(0, 500) 
          };
        }
      } else {
        throw { 
          status: response.status, 
          message: `Server returned ${contentType || 'unknown content type'} instead of JSON`,
          body: responseText.substring(0, 500)
        };
      }

      console.log('📥 API Response:', {
        url,
        status: response.status,
        statusText: response.statusText,
        data: data,
      });

      // Check HTTP status first
      if (!response.ok) {
        const error = {
          status: response.status,
          message: data.message || 'An error occurred',
          errors: data.errors || {},
          statusCode: data.statusCode || response.status,
        };
        throw error;
      }

      // Also check for statusCode in response body (API sometimes returns 200 with error in body)
      if (data.statusCode && data.statusCode >= 400) {
        const error = {
          status: data.statusCode,
          message: data.message || 'An error occurred',
          errors: data.errors || {},
          statusCode: data.statusCode,
        };
        throw error;
      }

      return data;
    } catch (error: any) {
      if (error.status) {
        // This is our custom error from above
        throw error;
      } else {
        // This is a network error
        throw {
          status: 0,
          message: 'Network error occurred',
          errors: {},
        };
      }
    }
  }

  async register(data: RegisterRequest): Promise<ApiResponse<AuthResponse>> {
    return this.makeRequest<AuthResponse>('/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async login(data: LoginRequest): Promise<ApiResponse<AuthResponse>> {
    return this.makeRequest<AuthResponse>('/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async googleLogin(data: GoogleLoginRequest): Promise<ApiResponse<AuthResponse>> {
    return this.makeRequest<AuthResponse>('/google-login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async linkedinLogin(data: LinkedInLoginRequest): Promise<ApiResponse<AuthResponse>> {
    return this.makeRequest<AuthResponse>('/linkedin-login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async appleLogin(data: AppleLoginRequest): Promise<ApiResponse<AuthResponse>> {
    return this.makeRequest<AuthResponse>('/apple-login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async forgotPassword(email: string): Promise<ApiResponse<any>> {
    return this.makeRequest<any>('/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async verifyOTP(email: string, otp: string): Promise<ApiResponse<any>> {
    return this.makeRequest<any>('/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  }

  async resetPassword(
    email: string,
    otp: string,
    password: string,
    password_confirmation: string,
  ): Promise<ApiResponse<any>> {
    return this.makeRequest<any>('/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, password, password_confirmation }),
    });
  }

  async logout(token: string): Promise<ApiResponse<null>> {
    return this.makeRequest<null>('/logout', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getProfile(token: string): Promise<ApiResponse<{ user: AuthResponse['user'] }>> {
    return this.makeRequest<{ user: AuthResponse['user'] }>('/profile', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getUserProfile(token: string): Promise<ApiResponse<any>> {

    return this.makeRequest<any>('/v1/user-profile', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    }, BASE_URL);
  }

  async getDashboard(token: string): Promise<ApiResponse<{
    user: {
      id: number;
      name: string;
      email: string;
      credits: string;
      profile_image: string;
    };
    total_interviews: number;
    total_resume_built: string;
    total_subscription: number;
    success_rate: string;
  }>> {
    return this.makeRequest<any>('/v1/dashboard', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    }, BASE_URL);
  }

  async updateProfile(token: string, data: {
    name?: string;
    mobile?: string;
    dob?: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    current_job_title?: string;
    current_employer?: string;
    years_of_experience?: string;
    industry?: string;
    skills_and_proficiencies?: string;
    highest_degree_earned?: string;
    field_of_study?: string;
    college_name?: string;
    graduation_year?: string;
    preferred_industries?: string;
    desired_job_titles?: string;
    profile_image?: {
      uri: string;
      type: string;
      name: string;
    };
  }): Promise<ApiResponse<any>> {

    const formData = new FormData();

    const textFields: Array<keyof Omit<typeof data, 'profile_image'>> = [
      'name', 'mobile', 'dob', 'address', 'city', 'state', 'country',
      'current_job_title', 'current_employer', 'years_of_experience', 'industry',
      'skills_and_proficiencies', 'highest_degree_earned', 'field_of_study',
      'college_name', 'graduation_year', 'preferred_industries', 'desired_job_titles',
    ];

    textFields.forEach(field => {
      const value = data[field];
      if (value !== undefined && value !== null && value !== '') {
        formData.append(field, value as string);
      }
    });

    if (data.profile_image) {
      formData.append('profile_image', data.profile_image as any);
    }

    return this.makeRequest<any>('/v1/update-profile', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    }, BASE_URL);
  }

  async changePassword(token: string, data: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  }): Promise<ApiResponse<any>> {
    console.log('🔐 Change Password Data (sanitized):', {
      current_password: '***',
      new_password: '***',
      confirm_password: '***',
    });
    return this.makeRequest<any>('/v1/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }, BASE_URL);
  }

  async verifyCoupon(token: string, couponCode: string): Promise<ApiResponse<any>> {

    return this.makeRequest<any>('/v1/verify-coupon', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ coupon_code: couponCode }),
    }, BASE_URL);
  }

  async addCredits(token: string, data: {
    razorpay_payment_id: string;
    plan_name: string;
    coupon?: string;
  }): Promise<ApiResponse<any>> {

    return this.makeRequest<any>('/v1/payment/add-credits', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }, BASE_URL);
  }

  async getResumes(token: string): Promise<any[]> {

    const response = await this.makeRequest<any>('/v1/resumes', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }, BASE_URL);

    // The API returns { success: true, resumes: [...] }
    const responseData = response as any;
    if (responseData.success && responseData.resumes) {
      return responseData.resumes;
    }
    // Fallback for other response formats
    return Array.isArray(response) ? response : (response.data || []);
  }

  async getResumeById(resumeId: string, token: string): Promise<any> {
    const response = await this.makeRequest<any>(`/v1/resumes/${resumeId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }, BASE_URL);

    // The API returns the resume object directly with id, title, slug, data, etc.
    // Return the full response object, not just response.data
    return response;
  }

  async deleteResume(resumeId: string, token: string): Promise<void> {
    await this.makeRequest<void>(`/v1/resumes/${resumeId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }, BASE_URL);
  }

  async createResume(data: any, token: string): Promise<any> {

    try {
      const response = await axios.post(`${BASE_URL}/v1/resumes`, data, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error: any) {
      const errBody = error.response?.data;
      const apiError = new Error(errBody?.message || 'Create resume failed');
      (apiError as any).status = errBody?.statusCode || error.response?.status;
      (apiError as any).errors = errBody?.errors || {};
      (apiError as any).body = errBody;
      throw apiError;
    }
  }

  async updateResume(resumeId: string, data: any, token: string): Promise<any> {

    try {
      const response = await axios.patch(`${BASE_URL}/v1/resumes/${resumeId}`, data, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error: any) {
      const errBody = error.response?.data;
      const apiError = new Error(errBody?.message || 'Update resume failed');
      (apiError as any).status = errBody?.statusCode || error.response?.status;
      (apiError as any).errors = errBody?.errors || {};
      (apiError as any).body = errBody;
      throw apiError;
    }
  }

  async downloadResume(resumeId: string, token: string): Promise<any> {
    // Assuming the endpoint returns a PDF URL or blob
    return await this.makeRequest<any>(`/v1/resumes/${resumeId}/print`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }, BASE_URL);
  }

  // Builder Authentication Methods (separate from main auth)
  async builderLogin(data: BuilderLoginRequest): Promise<BuilderAuthResponse> {
    console.log('🔑 FULL CREDENTIALS FOR TESTING:', {
      identifier: data.identifier,
      password: data.password,
      passwordLength: data.password.length
    });

    const response = await this.makeRequest<BuilderAuthResponse>('/login', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: {
        'Content-Type': 'application/json',
      },
    }, BUILDER_AUTH_URL);

    // The API returns the user data directly, not wrapped in ApiResponse
    return response as unknown as BuilderAuthResponse;
  }

  async builderLogout(): Promise<void> {

    try {
      await this.makeRequest<void>('/logout', {
        method: 'POST',
      }, BUILDER_AUTH_URL);
    } catch (error) {
    }
  }

  async builderCheckSession(): Promise<BuilderAuthResponse> {

    const response = await this.makeRequest<BuilderAuthResponse>('/check-session', {
      method: 'GET',
    }, BUILDER_AUTH_URL);

    // The API returns the user data directly, not wrapped in ApiResponse
    return response as unknown as BuilderAuthResponse;
  }

  // Interview Bot API Methods
  async fetchCategories(): Promise<any> {
    const response = await this.makeRequest<any>('/v1/category', {
      method: 'POST',
    });
    return response.data || [];
  }

  async fetchSubcategories(categoryId: number): Promise<any> {
    const response = await this.makeRequest<any>('/v1/subcategory', {
      method: 'POST',
      body: JSON.stringify({ category_id: categoryId }),
    });
    return response.data || [];
  }

  async fetchChildCategories(subcategoryId: string): Promise<any> {
    const response = await this.makeRequest<any>('/v1/childcategory', {
      method: 'POST',
      body: JSON.stringify({ subcategory_id: subcategoryId }),
    });
    return response.data || [];
  }

  async fetchQuestions(subcategoryName: string | string[], levelType: string): Promise<any> {

    // Handle both single string and array of strings
    const sub_category = Array.isArray(subcategoryName) ? subcategoryName : [subcategoryName];

    const response = await this.makeRequest<any>('/interviewbot/question', {
      method: 'POST',
      body: JSON.stringify({
        sub_category: sub_category,
        level_type: levelType
      }),
    }, INTERVIEW_BOT_BASE_URL);

    // Log response without stringifying (to avoid truncating large audio data)

    // The response is the array itself, not nested under 'user-data'
    const userData = Array.isArray(response) ? response : ((response as any)['user-data'] || []);

    // Log questions without audio data for readability
    if (userData.length > 0) {
      console.log('❓ Questions (without audio):', userData.map((q: any) => ({
        question: q.question,
        questionNumber: q.questionNumber,
        hasAudio: !!q.audio,
        audioLength: q.audio ? q.audio.length : 0
      })));
    }

    return userData;
  }

  // Get video questions with pre-generated video URLs
  async getVideoQuestions(): Promise<{
    status: number;
    data: Array<{
      question: string;
      video: string;
    }>;
  }> {

    const response = await axios.get(`${BASE_URL}/video-question`, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000, // 30 seconds timeout
    });
    return response.data;
  }

  // Auto-generate video interview questions using AI (Google Veo + GPT/Gemini)
  async autoGenerateInterview(tech: string, level: string): Promise<any> {

    return this.makeRequest<any>('/auto-generate-interview', {
      method: 'POST',
      body: JSON.stringify({ tech, level }),
    }, BASE_URL);
  }

  // Check status of a specific video question
  async checkVideoStatus(id: number): Promise<any> {
    return this.makeRequest<any>(`/check-video-status?id=${id}`, {
      method: 'GET',
    }, BASE_URL);
  }

  // Trigger generation for the next video in the sequence
  async triggerNextVideo(id: number): Promise<any> {
    return this.makeRequest<any>('/trigger-next-video', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }, BASE_URL);
  }

  // COMMENTED OUT: Previous webhook flow - can be used later
  // async sendWebhook(question: string): Promise<any> {
  //   console.log('🔗 Sending Webhook:', { question, url: WEBHOOK_URL });
  //   
  //   const response = await axios.post(WEBHOOK_URL, { 
  //     question
  //   }, {
  //     headers: {
  //       'Content-Type': 'application/json',
  //     },
  //     timeout: 300000, // 5 minutes timeout to handle long video generation
  //   });
  //
  //   console.log('🔗 Webhook Response:', JSON.stringify(response.data, null, 2));
  //   return response.data;
  // }

  async sendWebhook(question: string): Promise<any> {

    const response = await axios.post(WEBHOOK_URL, {
      question
    }, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 300000, // 5 minutes timeout to handle long video generation
    });
    return response.data;
  }

  // Submit answer for evaluation
  async submitAnswer(data: {
    user_answer: string;
    question: string;
    correct_answer?: string;
  }): Promise<{
    similarity_score: number;
    explanation: string;
    question: string;
    user_answer: string;
  }> {
    // Log the exact payload being sent for debugging clarity
    try {
      const payloadString = JSON.stringify(data);
    } catch (e) {
    }

    // Use the internal makeRequest to keep consistent logging (and to ensure we do not add extra fields)
    const response = await this.makeRequest<any>('/interviewbot/answer', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: {
        'Content-Type': 'application/json',
      },
    }, INTERVIEW_BOT_BASE_URL);
    // Normalize response - some APIs return wrapped data in .data
    const respObj = (response && (response as any).data) ? (response as any).data : (response as any);

    // Response should contain similarity and explanation; log concise version
    console.log('📝 Answer Response (short):', {
      similarity_score: respObj?.similarity_score,
      explanationLength: respObj?.explanation?.length || 0,
    });
    return respObj;
  }

  // Post complete interview data at the end
  async postInterviewData(data: {
    aggregate_score: number;
    allquestions: any[];
    individual_scores: {
      QA: Record<string, number>;
    };
    questions_skipped: number;
    time_taken_per_question: Record<string, string | number>;
    total_time_taken: number;
    user_id: number;
    user_name: string;
    user_role: string;
    experience?: string;
    industry: string;
    interview_type: string;
    level_selected: string;
    technologies_selected: number[];
  }, token: string): Promise<{
    status: number;
    message: string;
    data: {
      id: number;
      interview_id: string;
      aggregate_score: number;
      questions_skipped: number;
      total_time_taken: number;
      created_at: string;
      updated_at: string;
    };
  }> {
    console.log('📊 Posting Interview Data:', {
      aggregate_score: data.aggregate_score,
      questions_count: data.allquestions.length,
      questions_skipped: data.questions_skipped,
      total_time_taken: data.total_time_taken,
      token_present: !!token,
      token_length: token?.length,
    });

    // const response = await axios.post(`${BASE_URL}/v1/interviews`, data, {
    const response = await axios.post(`${BASE_URL}/v1/minterviews`, data, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    return response.data;
  }

  // Interview Reports API Methods
  async getAllInterviews(token: string): Promise<{
    status: number;
    total: number;
    data: Array<{
      interview_id: string;
      user_id: number;
      user_name: string;
      aggregate_score: string;
      created_at: string;
    }>;
  }> {

    const response = await axios.get(`${BASE_URL}/v1/allinterviews`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  }

  async getInterviewReport(interviewId: string, token: string): Promise<{
    status: number;
    data: {
      interview: {
        id: number;
        interview_id: string;
        user_id: number;
        user_name: string;
        email: string | null;
        experience: string;
        interview_type: string;
        industry: string;
        technologies_selected: string;
        level_selected: string;
        individual_scores: string;
        aggregate_score: string;
        questions_skipped: number;
        allquestions: string;
        time_taken_per_question: string;
        total_time_taken: string;
        previous_interviews: any;
        course_suggestion: any;
        credits_left: any;
        credits_used: any;
        user_role: string;
        created_at: string;
        updated_at: string;
      };
      technologies: Array<{
        id: number;
        category_id: number;
        subcategory_id: number;
        name: string;
        childcatimage: string;
        status: string;
      }>;
      category: {
        id: number;
        name: string;
      };
      scores: {
        QA: Record<string, number>;
      };
    };
  }> {
    const fullUrl = `${BASE_URL}/v1/report/${interviewId}`;

    const response = await axios.get(fullUrl, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  }

  async checkCredits(token: string, action_type?: string): Promise<{ status: number; message: string; credit?: any; current_credits?: string; allowed?: boolean }> {
    try {
      const payload = action_type ? { action_type } : {};
      const response = await axios.post(`${BASE_URL}/v1/checkCredit`, payload, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data) {
        throw {
          status: error.response.data.status || error.response.status,
          message: error.response.data.message || 'Failed to check credits',
          errors: error.response.data.errors || {},
        };
      }
      throw error;
    }
  }

  async processResumeComplete(file: any, token: string, jobDescription?: string): Promise<{
    status: number;
    message: string;
    extracted_text: string;
    data: any;
  }> {

    try {
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        type: file.type || 'application/pdf',
        name: file.name || 'resume.pdf',
      } as any);

      // Add job_description if provided
      if (jobDescription && jobDescription.trim()) {
        formData.append('job_description', jobDescription.trim());
      }

      const response = await axios.post(
        `${BASE_URL}/v1/process-resume-complete`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${token}`,
          },
        }
      );
      return response.data;
    } catch (error: any) {
      if (error.response?.data) {
        throw {
          status: error.response.data.status || error.response.status,
          message: error.response.data.message || 'Failed to process resume',
          errors: error.response.data.errors || {},
        };
      }
      throw error;
    }
  }
  async getPlans(): Promise<ApiResponse<any[]>> {
    return this.makeRequest<any[]>('/plans', {
      method: 'GET',
    }, BASE_URL);
  }
}

export const apiService = new ApiService();
