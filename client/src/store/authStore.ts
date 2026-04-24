import { create } from 'zustand';
import { User, LoginCredentials, RegisterData } from '../types';
import { toast } from 'react-toastify';
import api from '../lib/api';

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  loading: false,

  login: async (credentials) => {
    try {
      set({ loading: true });

      const response = await api.post('/api/auth/login', {
        email: credentials.email,
        password: credentials.password,
      });

      const { user: userData, token } = response.data.data;

      const user: User = {
        id: userData.id.toString(),
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        institution: userData.institution,
        createdAt: new Date(userData.createdAt),
        updatedAt: new Date(userData.createdAt),
      };

      localStorage.setItem('token', token);
      localStorage.setItem('userId', userData.id.toString());

      set({ user, token, loading: false });
      toast.success('Login successful!');
    } catch (error: any) {
      set({ loading: false });
      const message = error.response?.data?.error || error.message || 'Login failed';
      toast.error(message);
      throw error;
    }
  },

  register: async (data) => {
    try {
      set({ loading: true });

      const response = await api.post('/api/auth/register', {
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        institution: data.institution,
      });

      const { user: userData, token } = response.data.data;

      const user: User = {
        id: userData.id.toString(),
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        institution: userData.institution,
        createdAt: new Date(userData.createdAt),
        updatedAt: new Date(userData.createdAt),
      };

      localStorage.setItem('token', token);
      localStorage.setItem('userId', userData.id.toString());

      set({ user, token, loading: false });
      toast.success('Registration successful!');
    } catch (error: any) {
      set({ loading: false });
      const message = error.response?.data?.error || error.message || 'Registration failed';
      toast.error(message);
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    set({ user: null, token: null });
    toast.info('Logged out');
  },

  checkAuth: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ user: null, token: null });
      return;
    }

    try {
      const response = await api.get('/api/auth/me');
      const userData = response.data.data;

      const user: User = {
        id: userData.id.toString(),
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        institution: userData.institution,
        createdAt: new Date(userData.createdAt),
        updatedAt: new Date(userData.createdAt),
      };

      set({ user, token });
    } catch (error) {
      localStorage.removeItem('token');
      localStorage.removeItem('userId');
      set({ user: null, token: null });
    }
  },
}));
