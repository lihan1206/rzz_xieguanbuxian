/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        canvas: {
          bg: '#1b2838',
          grid: '#263545',
          gridLine: '#2e4055',
        },
        panel: {
          bg: '#243447',
          border: '#3a5068',
          hover: '#2e4458',
          active: '#37536e',
        },
        accent: {
          cyan: '#22d3a7',
          cyanDark: '#17a882',
          orange: '#ff7a45',
          orangeDark: '#e5622a',
        },
        text: {
          primary: '#f0f4f8',
          secondary: '#a0b4c8',
          muted: '#6e8498',
        },
      },
    },
  },
  plugins: [],
};
