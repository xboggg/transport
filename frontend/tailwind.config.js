/** @type {import("tailwindcss").Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#f0f5ff",
          100: "#e0eaff",
          500: "#1e3a5f",
          600: "#152d4a",
          700: "#0f2035",
          800: "#0a1525",
          900: "#050a12",
        },
        ghana: {
          red: "#ce1126",
          yellow: "#fcd116",
          green: "#006b3f",
        },
        cagd: {
          gold: "#d4a017",
          green: "#006b3f",
        }
      },
    },
  },
  plugins: [],
}
