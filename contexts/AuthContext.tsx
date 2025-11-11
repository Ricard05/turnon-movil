import { authService, MagicLinkVerifyResponse } from '@/services/authService';
import { router } from 'expo-router';
import React, {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useEffect,
    useState,
} from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  turnId: number | null;
  verifyMagicLink: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [turnId, setTurnId] = useState<number | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const authenticated = await authService.isAuthenticated();
        if (authenticated) {
          const storedTurnId = await authService.getTurnId();
          setIsAuthenticated(true);
          setTurnId(storedTurnId);
          // Redirect to turn details screen
          router.replace('/misturnos');
        } else {
          setIsAuthenticated(false);
          setTurnId(null);
        }
      } catch (error) {
        console.error('Error checking auth:', error);
        setIsAuthenticated(false);
        setTurnId(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const verifyMagicLink = useCallback(async (token: string) => {
    try {
      const data: MagicLinkVerifyResponse = await authService.verifyMagicLink(token);
      await authService.saveAuthData(data);
      setIsAuthenticated(true);
      setTurnId(data.turnId);
      // Redirect to turn details screen
      router.replace('/misturnos');
    } catch (error) {
      console.error('Error verifying magic link:', error);
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.clearAuthData();
      setIsAuthenticated(false);
      setTurnId(null);
      router.replace('/');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        turnId,
        verifyMagicLink,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
