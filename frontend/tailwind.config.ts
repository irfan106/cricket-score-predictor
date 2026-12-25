import type { Config } from "tailwindcss";

// Turf is the brand and interface colour, sun marks the one main action on turf.
// In charts, cherry is the innings you are looking at and willow is past innings.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#13231B",
        slate: "#51625A",
        line: "#D6E0DA",
        wash: "#EFF4F1",
        turf: { DEFAULT: "#16713E", light: "#1A7C45", dark: "#0C4F2A", deep: "#083A1F", tint: "#DDEFE4" },
        sun: { DEFAULT: "#FFC93C", dark: "#F5B81A" },
        cherry: { DEFAULT: "#B5213A", tint: "#FBECEE" },
        willow: { DEFAULT: "#B8892B", mid: "#DDBF7C", tint: "#F6EDD6" },
      },
      fontFamily: {
        sans: ["'Archivo Variable'", "system-ui", "sans-serif"],
      },
      maxWidth: { page: "84rem" },
    },
  },
  plugins: [],
} satisfies Config;
