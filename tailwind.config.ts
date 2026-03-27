import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: "#0a0a0f",
        "dark-card": "#12121a",
        "dark-border": "#1e1e2e",
        accent: "#7c3aed",
        "accent-light": "#a78bfa",
        "accent-glow": "#8b5cf6",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        glow: "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        glow: {
          "0%": { boxShadow: "0 0 5px #7c3aed, 0 0 20px rgba(124,58,237,0.3)" },
          "100%": { boxShadow: "0 0 10px #7c3aed, 0 0 40px rgba(124,58,237,0.5)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
