/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          DEFAULT: '#0A0A0F',
          50: '#F5F5F7',
          100: '#E8E8EE',
          200: '#C8C8D8',
          300: '#9898B0',
          400: '#68688A',
          500: '#3C3C5C',
          600: '#1E1E3A',
          700: '#131328',
          800: '#0D0D1E',
          900: '#0A0A0F',
        },
        gold: {
          DEFAULT: '#D4A843',
          light: '#F0C96A',
          dark: '#A8832E',
        },
        jade: {
          DEFAULT: '#2ECC8A',
          light: '#4EDBA0',
          dark: '#1A9E65',
        },
        crimson: {
          DEFAULT: '#E84560',
          light: '#FF6B82',
          dark: '#B82E47',
        }
      }
    },
  },
  plugins: [],
}
