import { config } from '@/constants/config';
import { authService } from './authService';

export interface TurnDetails {
  id: number;
  patientName: string;
  patientEmail?: string;
  patientPhone?: string;
  startTime: string;
  service?: {
    name: string;
  };
  company?: {
    name: string;
  };
  status?: string;
  queuePosition?: number;
  estimatedWaitTime?: number;
}

class TurnService {
  /**
   * Fetches turn details from the backend
   */
  async getTurnDetails(turnId: number): Promise<TurnDetails> {
    try {
      const authHeader = await authService.getAuthHeader();
      
      const response = await fetch(config.api.endpoints.getTurn(turnId), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Token expired, clear auth data
          await authService.clearAuthData();
          throw new Error('Sesión expirada. Por favor, accede nuevamente.');
        }
        if (response.status === 404) {
          throw new Error('Turno no encontrado');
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
}

export const turnService = new TurnService();
