/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
            colors: {
        bg: {
          primary: "#171a21",
          secondary: "#1b2838",
        },
        surface: {
          DEFAULT: "#1b2838",
          elevated: "#2a475e",
        },
        border: {
          DEFAULT: "#3a4a5c",
        },
        accent: {
          DEFAULT: "#66c0f4",
          hover: "#8ed4fb",
          gold: "#F5A623",
        },
        text: {
          primary: "#e5e9ec",
          secondary: "#9aa8b5",
          muted: "#6b7c8d",
        },
        status: {
          online: "#22C55E",
          ingame: "#8B5CF6",
          away: "#F59E0B",
          dnd: "#EF4444",
          offline: "#5c6b7a",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      borderRadius: {
        card: "10px",
      },
      transitionDuration: {
        route: "200ms",
        hover: "150ms",
        modal: "250ms",
      },
      backdropBlur: {
        glass: "16px",
      },
    },
  },
  plugins: [],
};
