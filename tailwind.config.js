/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Medisend brand — TRUST_BLUE (#0072CE)
        primary: {
          50: '#eaf5fd',
          100: '#cfe9fa',
          200: '#a3d5f5',
          300: '#6ebcee',
          400: '#2f9ce0',
          500: '#0d82ca',
          600: '#0072ce',
          700: '#0060ae',
          800: '#005190',
          900: '#004375',
        },
        // Admin console — σκούρο navy για το sidebar και τα headers
        ink: {
          50: '#f4f6fb',
          100: '#e6eaf3',
          200: '#c8d1e2',
          300: '#9aa9c4',
          400: '#66799c',
          500: '#465a7d',
          600: '#324360',
          700: '#243149',
          800: '#151f33',
          900: '#0b1220',
          950: '#070c17',
        },
      },
      fontFamily: {
        sans: ['var(--font-geologica)', 'Geologica', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 1px 2px rgba(11, 18, 32, 0.04), 0 8px 24px -12px rgba(11, 18, 32, 0.18)',
      },
    },
  },
  plugins: [],
};
