import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { LoginInput, RegisterInput, UserDto } from "@curriculo/shared";
import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { getMeRequest, loginRequest, logoutRequest, registerRequest } from "../auth";
import { SESSION_EXPIRED_EVENT } from "../client";

interface AuthContextValue {
  user: UserDto | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const me = await getMeRequest();
        setUser(me);
      } catch (error) {
        // API fora do ar: mantem os tokens para a proxima tentativa; so limpa se o servidor rejeitou.
        if (!(axios.isAxiosError(error) && !error.response)) {
          await logoutRequest();
        }
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    void bootstrap();
  }, []);

  useEffect(() => {
    const handleExpired = () => {
      queryClient.clear();
      setUser(null);
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, [queryClient]);

  const login = useCallback(async (input: LoginInput) => {
    const response = await loginRequest(input);
    setUser(response.user);
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const response = await registerRequest(input);
    setUser(response.user);
  }, []);

  const logout = useCallback(() => {
    void logoutRequest();
    // Evita que o proximo usuario veja curriculos em cache do anterior.
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout
    }),
    [login, loading, logout, register, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }

  return context;
};