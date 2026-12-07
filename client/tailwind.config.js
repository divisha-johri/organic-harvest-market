/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F3',
        linen: '#F3EFE6',
        forest: {
          DEFAULT: '#1B4332',
          light: '#2D6A4F',
          dark: '#122D21',
        },
        sage: {
          DEFAULT: '#52B788',
          soft: '#D8F3DC',
        },
        harvest: {
          DEFAULT: '#D97706',
          light: '#FEF3C7',
        },
        bark: '#3B2F2F',
        night: {
          bg: '#0F1A14',
          surface: '#16241C',
          elevated: '#1D3025',
          border: '#2B4235',
          text: '#E8EFE9',
          muted: '#9DB0A3',
          accent: '#6EE7B7',
        },
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
