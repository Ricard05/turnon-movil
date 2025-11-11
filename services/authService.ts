import { config } from '@/constants/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface MagicLinkVerifyResponse {
  token: string;
  turnId: number;
  patientName: string;
  patientEmail?: string;
  patientPhone?: string;
  message?: string;
  startTime?: string;
  endTime?: string;
  status?: string;
  serviceName?: string;
  companyName?: string;
  queuePosition?: number;
  estimatedWaitTime?: number;
}

export interface PatientData {
  name: string;
  email?: string;
  phone?: string;
}

class AuthService {
  /**
   * Verifies a magic link token with the backend
   */
  async verifyMagicLink(token: string): Promise<MagicLinkVerifyResponse> {
    try {
      const response = await fetch(config.api.endpoints.verifyMagicLink, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 404) {
          throw new Error('Token inválido o expirado');
        }
        throw new Error(`Error del servidor: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Error de conexión. Por favor, verifica tu internet.');
    }
  }

  /**
   * Saves authentication data to AsyncStorage
   */
  async saveAuthData(data: MagicLinkVerifyResponse): Promise<void> {
    try {
      await AsyncStorage.setItem(config.storage.authToken, data.token);
      await AsyncStorage.setItem(config.storage.turnId, data.turnId.toString());
      
      const patientData: PatientData = {
        name: data.patientName,
        email: data.patientEmail,
        phone: data.patientPhone,
      };
      await AsyncStorage.setItem(
        config.storage.patientData,
        JSON.stringify(patientData)
      );
    } catch (error) {
      console.error('Error saving auth data:', error);
      throw new Error('Error al guardar los datos de autenticación');
    }
  }

  /**
   * Gets the stored authentication token
   */
  async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(config.storage.authToken);
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  /**
   * Gets the stored turn ID
   */
  async getTurnId(): Promise<number | null> {
    try {
      const turnId = await AsyncStorage.getItem(config.storage.turnId);
      return turnId ? parseInt(turnId, 10) : null;
    } catch (error) {
      console.error('Error getting turn ID:', error);
      return null;
    }
  }

  /**
   * Gets the stored patient data
   */
  async getPatientData(): Promise<PatientData | null> {
    try {
      const data = await AsyncStorage.getItem(config.storage.patientData);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting patient data:', error);
      return null;
    }
  }

  /**
   * Checks if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    const token = await this.getAuthToken();
    return token !== null;
  }

  /**
   * Clears all authentication data
   */
  async clearAuthData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        config.storage.authToken,
        config.storage.turnId,
        config.storage.patientData,
      ]);
    } catch (error) {
      console.error('Error clearing auth data:', error);
    }
  }

  /**
   * Gets the authorization header for API requests
   */
  async getAuthHeader(): Promise<{ Authorization: string } | {}> {
    const token = await this.getAuthToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}

export const authService = new AuthService();
