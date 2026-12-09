import axios from "axios";
import { API_URL } from "./config";
import { clearTokens, getTokens, setTokens } from "./token-storage";

const baseURL = API_URL;

/** Disparado quando a sessao expira de vez (refresh falhou): o AuthProvider desloga o usuario. */
export const SESSION_EXPIRED_EVENT = "curriculo:session-expired";

const expireSession = () => {
  clearTokens();
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
};

/** Troca a mensagem generica do axios pela mensagem enviada pela API (ex.: "Credenciais invalidas"). */
const withServerMessage = (error: unknown): unknown => {
  if (!axios.isAxiosError(error)) {
    return error;
  }

  if (!error.response) {
    error.message = `Não foi possível conectar à API em ${baseURL}. Ela está rodando?`;
    return error;
  }

  const data = error.response.data as { message?: unknown } | undefined;
  if (typeof data?.message === "string") {
    error.message = data.message;
  }

  return error;
};

export const api = axios.create({
  baseURL
});

let refreshingPromise: Promise<string | null> | null = null;

api.interceptors.request.use((config) => {
  const tokens = getTokens();
  if (tokens?.accessToken) {
    config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (typeof error.config & { _retry?: boolean }) | undefined;

    // /public/ responde 401 quando o link pede senha: nao tem nada a ver com a sessao do usuario.
    const isAuthEndpoint =
      typeof originalRequest?.url === "string" &&
      (originalRequest.url.startsWith("/auth/") || originalRequest.url.startsWith("/public/"));

    if (!originalRequest || originalRequest._retry || isAuthEndpoint || error.response?.status !== 401) {
      throw withServerMessage(error);
    }

    const tokens = getTokens();
    if (!tokens?.refreshToken) {
      expireSession();
      throw withServerMessage(error);
    }

    originalRequest._retry = true;

    if (!refreshingPromise) {
      refreshingPromise = axios
        .post(`${baseURL}/auth/refresh`, {
          refreshToken: tokens.refreshToken
        })
        .then((response) => {
          const nextTokens = response.data as { accessToken: string; refreshToken: string };
          setTokens(nextTokens);
          return nextTokens.accessToken;
        })
        .catch(() => {
          expireSession();
          return null;
        })
        .finally(() => {
          refreshingPromise = null;
        });
    }

    const accessToken = await refreshingPromise;

    if (!accessToken) {
      throw withServerMessage(error);
    }

    originalRequest.headers.Authorization = `Bearer ${accessToken}`;
    return api.request(originalRequest);
  }
);

