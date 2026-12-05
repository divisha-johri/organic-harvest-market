/** @type {import('tailwindcss').Config} */
export default {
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
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
