import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, requests to /api go to the FastAPI server on port 8000.
// So the browser only talks to one address (no CORS problems while coding).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        ws: true, // also forward the video-call WebSocket
      },
    },
  },
});
