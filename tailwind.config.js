/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1f2528',
        paper: '#f3eee4',
        cream: '#e5ddcd',
        signal: '#9f2d24',
        smoke: '#6d716d',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        mono: ['"Courier Prime"', 'monospace'],
      },
      boxShadow: {
        dossier: '0 28px 80px rgba(22, 27, 28, 0.18)',
      },
    },
  },
  plugins: [],
}
