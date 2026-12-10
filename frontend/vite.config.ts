import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // API_PROXY_TARGET fica no frontend/.env (sem prefixo VITE_, nao vai para o navegador).
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };

  return {
    plugins: [react()],
    server: {
      port: 3001,
      strictPort: true,
      // Acesso por tunel (ngrok). O Vite bloqueia hosts que nao conhece.
      allowedHosts: [".ngrok-free.app", ".ngrok-free.dev", ".ngrok.app", ".ngrok.io"],
      // Com VITE_API_URL=/api o front chama a API pelo proprio endereco do Vite:
      // um tunel so serve front e API, sem CORS.
      proxy: {
        "/api": {
          target: env.API_PROXY_TARGET || "http://localhost:3333",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, "")
        }
      }
    }
  };
});
