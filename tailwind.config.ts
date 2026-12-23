import type { Config } from "tailwindcss";

// Vertex Vintage: black and off-white with muted greys. Olive is the only
// accent and is kept for small live states. The green in the logo stays in the
// logo. Token names are carried over from the original build.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0a0a0a",
        "ink-raised": "#1b1b1a",
        "ink-line": "#363634",
        bone: "#f4f4f1",
        "bone-muted": "#a9a9a3",
        background: "#f4f4f1",
        "surface-container-lowest": "#ffffff",
        "surface-container-low": "#ebebe7",
        "surface-container": "#e4e4df",
        "surface-container-high": "#dadad4",
        "on-surface": "#0a0a0a",
        "on-surface-variant": "#5a5a55",
        outline: "#85857f",
        "outline-variant": "#cbcbc4",
        accent: "#4f5a2c",
        "accent-light": "#b3bf86",
        "on-accent": "#ffffff",
        error: "#9a1b1b",
        "error-container": "#f5dcd9",
      },
      fontFamily: {
        // Headlines share the logo's high-contrast serif; everything else is plain.
        headline: ["var(--font-bodoni)", "Didot", "Times New Roman", "serif"],
        display: ["var(--font-hanken)", "Arial", "sans-serif"],
        body: ["var(--font-hanken)", "Arial", "sans-serif"],
        widths: ["var(--font-archivo)", "Arial", "sans-serif"],
      },
      spacing: {
        "margin-mobile": "1.25rem",
        margin: "3rem",
      },
      maxWidth: { content: "1440px" },
    },
  },
  plugins: [],
};

export default config;
