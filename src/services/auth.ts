import { apiClient } from './api';
import { sessionService } from './session';

interface AuthResponse {
  accessToken: string;
}

interface AuthCredentials {
  email: string;
  password: string;
}

export const authService = {
  async register(credentials: AuthCredentials): Promise<AuthResponse> {
    return authenticate('/auth/register', credentials);
  },

  async login(credentials: AuthCredentials): Promise<AuthResponse> {
    return authenticate('/auth/login', credentials);
  },

  async loginWithGoogle(idToken: string): Promise<AuthResponse> {
    return authenticate('/auth/google', { idToken });
  },

  async reactivate(credentials: AuthCredentials): Promise<AuthResponse> {
    return authenticate('/auth/reactivate', credentials);
  },

  logout(): void {
    sessionService.signOut();
  },

  getToken(): string | null {
    return sessionService.getToken();
  },

  isAuthenticated(): boolean {
    return sessionService.isAuthenticated();
  },

  getUser() {
    return sessionService.getCurrentUser();
  },
};

/**
 * The current session stays until the new one arrives, so a mistyped password
 * signs nobody out, here or in another tab.
 */
async function authenticate(endpoint: string, data: unknown): Promise<AuthResponse> {
  const response = await apiClient.postAnonymous<AuthResponse>(endpoint, data);

  if (response.accessToken) {
    sessionService.setToken(response.accessToken);
  }

  return response;
}
