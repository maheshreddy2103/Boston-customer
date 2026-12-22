import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/Boston-customer/",
  server: {
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
});
