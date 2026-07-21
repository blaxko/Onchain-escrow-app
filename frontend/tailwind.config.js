/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0E1512",
        surface: "#161F1B",
        raised: "#1D2822",
        line: "#2A3630",
        brass: "#C9A46A",
        verdigris: "#4FA88A",
        rust: "#B5563C",
        paper: "#EDEAE2",
        muted: "#93A199",
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
      backgroundImage: {
        grain: "radial-gradient(circle at 1px 1px, rgba(237,234,226,0.04) 1px, transparent 0)",
      },
    },
  },
  plugins: [],
};
