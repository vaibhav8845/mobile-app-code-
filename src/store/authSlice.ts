import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {REHYDRATE} from 'redux-persist';

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  credits: string;
  free_interview_limit: number;
  is_profile_updated: string;
  first_login: number;
  resume_builder_access: number;
  resume_builder?: number;
  resume_modifier?: number;
  resume_transform?: number;
  quiz_game?: number;
  default_interview?: number;
  custom_interview?: number;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  userPassword: string | null; // Store for builder auth (hashed)
}

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  userPassword: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    loginSuccess: (state, action: PayloadAction<{user: User; token: string; password?: string}>) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.isLoading = false;
      if (action.payload.password) {
        state.userPassword = action.payload.password;
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.userPassword = null;
    },
    updateUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },
    setToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload;
      state.isAuthenticated = true;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(REHYDRATE, (state, action: any) => {
      // When app restarts and redux-persist rehydrates the state
      if (action.payload?.auth) {
        const {token, user, isAuthenticated, userPassword} = action.payload.auth;
        // Restore authentication if token exists
        if (token && token !== '') {
          state.token = token;
          state.user = user;
          state.isAuthenticated = true;
          state.userPassword = userPassword || null;
        } else {
          state.isAuthenticated = false;
          state.token = null;
          state.user = null;
          state.userPassword = null;
        }
      }
    });
  },
});

export const {setLoading, loginSuccess, logout, updateUser, setToken} = authSlice.actions;
export default authSlice.reducer;