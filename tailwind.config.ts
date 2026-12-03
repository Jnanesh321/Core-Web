import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      bg: "var(--bg)",
      bg2: "var(--bg2)",
      card: "var(--card)",
      "card-hover": "var(--card-hover)",
      elev: "var(--elev)",
      fg: "var(--text)",
      fg2: "var(--text2)",
      fg3: "var(--text3)",
      div: "var(--div)",
      line: "var(--line)",
      "line-strong": "var(--line-strong)",
      accent: "var(--accent)",
      "accent-contrast": "var(--accent-contrast)",
      btn: "var(--btn-primary-bg)",
      "btn-text": "var(--btn-primary-text)",
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "Arial", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "monospace"],
        display: ["var(--font-display)", "Pixelify Sans", "sans-serif"],
      },
      transitionTimingFunction: {
        standard: "cubic-bezier(0.4, 0, 0.2, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
