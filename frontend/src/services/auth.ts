import { api } from './api';
import type { AuthResponse, User } from '../types';

export async function loginRequest(email: string, password: string): Promise<AuthResponse> { return (await api.post<AuthResponse>('/auth/login', { email, password })).data; }
export async function registerRequest(name: string, email: string, password: string): Promise<AuthResponse> { return (await api.post<AuthResponse>('/auth/register', { name, email, password })).data; }
export async function meRequest(): Promise<User> { return (await api.get<{ user: User }>('/auth/me')).data.user; }
