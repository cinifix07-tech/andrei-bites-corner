import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const tunnelClientPort = Number(env.VITE_HMR_CLIENT_PORT);
  const hmrConfig = Number.isFinite(tunnelClientPort) && tunnelClientPort > 0 ? { clientPort: tunnelClientPort } : undefined;
  const configuredDevHost = String(env.VITE_DEV_HOST ?? "").trim();
  const resolvedDevHost = configuredDevHost || "localhost";
  const configuredBasePath = String(env.VITE_BASE_PATH ?? "").trim();
  const resolvedBasePath = configuredBasePath || "/ANDREI-BITES-CORNER/";
  const isProductionBuild =
    mode === "production" ||
    process.env.NODE_ENV === "production" ||
    process.env.npm_lifecycle_event === "build";

  return {
    base: isProductionBuild ? resolvedBasePath : "/",
      base:"/andrei-bites-corner",
    plugins: [react()],
  
    server: {
      // Bind to a single adapter/IP to avoid duplicate network URLs from virtual adapters.
      host: resolvedDevHost,
      port: 5173,
      allowedHosts: true,
      hmr: hmrConfig,
    },
    preview: {
      host: resolvedDevHost,
      port: 4173,
      allowedHosts: true,
    },
  };
});
