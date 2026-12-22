import type { Config } from "tailwindcss";

// Design tokens reverse-engineered from the client's approved static mockups
// (Trendora Athletics — dark, technical-athletic aesthetic). Do not "improve"
// these toward a generic light/SaaS palette — this *is* the approved identity.
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#121415",
        surface: "#121415",
        "surface-dim": "#121415",
        "surface-bright": "#38393a",
        "surface-container-lowest": "#0c0e0f",
        "surface-container-low": "#1a1c1d",
        "surface-container": "#1e2021",
        "surface-container-high": "#282a2b",
        "surface-container-highest": "#333536",
        "surface-variant": "#333536",
        "on-surface": "#e2e2e3",
        "on-surface-variant": "#c5c6c9",
        outline: "#8f9194",
        "outline-variant": "#45474a",
        // Accent — the lime/chartreuse used for CTAs, prices, live states
        accent: "#d2f000",
        "accent-dim": "#b8d300",
        "on-accent": "#191e00",
        "accent-container": "#2c3400",
        "on-accent-container": "#5d6b00",
        primary: "#c7c6c7",
        "on-primary": "#303031",
        error: "#ffb4ab",
        "error-container": "#93000a",
        "on-error": "#690005",
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "sans-serif"],
        body: ["var(--font-hanken-grotesk)", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "0.125rem",
        sm: "0.125rem",
        md: "0.25rem",
        lg: "0.25rem",
        xl: "0.5rem",
        full: "0.75rem",
      },
      spacing: {
        "gutter-mobile": "0.75rem",
        "margin-mobile": "1.25rem",
        gutter: "1.5rem",
        margin: "3rem",
        "space-xs": "0.25rem",
        "space-sm": "0.5rem",
        "space-md": "1rem",
        "space-lg": "1.5rem",
        "space-xl": "3rem",
      },
      maxWidth: {
        content: "1400px",
      },
    },
  },
  plugins: [],
};

export default config;
