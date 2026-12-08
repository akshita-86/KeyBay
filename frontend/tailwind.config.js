/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        kb: {
          navy: "#1A2730",
          graphite: "#424048",
          steel: "#45586C",
          ice: "#B0CEE2",
          rust: "#A63E1B",
          orange: "#E95D2C",
        },
      },
    },
  },
  plugins: [],
};
