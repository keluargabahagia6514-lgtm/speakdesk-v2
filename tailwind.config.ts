import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#1D4ED8", 50: "#EFF6FF" },
        recording: "#DC2626",
        success: "#16A34A",
        warning: "#D97706",
      },
    },
  },
  plugins: [],
};
export default config;
