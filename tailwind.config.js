/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: { 950: '#050b1f', 900: '#0a1430', 800: '#11204a', 700: '#1a2d63' },
        gold: { 300: '#f3d98b', 400: '#e8c264', 500: '#d4a63a', 600: '#b0862a' },
        sky: { 300: '#9fd8f0', 400: '#6cc3e8' },
        cream: { 50: '#fbf6ea', 100: '#f4ead2', 200: '#e9d9b2' },
        walnut: { 400: '#a7774b', 500: '#8a5a33', 600: '#6b4423', 700: '#4d3018' },
      },
      fontFamily: {
        sans: ['Montserrat', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        glow: '0 0 40px -8px rgba(232,194,100,.55)',
      },
    },
  },
  plugins: [],
};
