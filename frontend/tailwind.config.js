/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ems: {
          bg: 'var(--ems-bg)',
          panel: 'var(--ems-panel)',
          border: 'var(--ems-border)',
          text: 'var(--ems-text)',
          muted: 'var(--ems-muted)',
          primary: 'var(--ems-primary)',
          'primary-hover': 'var(--ems-primary-hover)',
          success: 'var(--ems-success)',
          warning: 'var(--ems-warning)',
          danger: 'var(--ems-danger)',
        },
      },
    },
  },
  plugins: [],
};
