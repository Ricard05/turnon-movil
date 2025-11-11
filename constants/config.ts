/**
 * Configuration file for API endpoints and app settings
 * You can override the API URL using environment variables
 */

const API_BASE_URL = 'https://b883c4e2684f.ngrok-free.app';

export const config = {
  api: {
    baseUrl: API_BASE_URL,
    endpoints: {
      verifyMagicLink: `${API_BASE_URL}/api/auth/magic-link/verify`,
      getTurn: (turnId: number) => `${API_BASE_URL}/api/turns/${turnId}`,
    },
  },
  storage: {
    authToken: 'authToken',
    turnId: 'turnId',
    patientData: 'patientData',
  },
};
