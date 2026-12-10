import apiClient from './client';
import type { User } from '../types';

export interface AuthResponse {
  user: User;
  token: string;
}

export const register = async (payload: {
  name: string;
  email: string;
  password: string;
  role?: 'USER' | 'ADMIN';
}): Promise<AuthResponse> => {
  const res = await apiClient.post<AuthResponse>('/auth/register', payload);
  return res.data;
};

export const login = async (payload: { email: string; password: string }): Promise<AuthResponse> => {
  const res = await apiClient.post<AuthResponse>('/auth/login', payload);
  return res.data;
};
