/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        crm: {
          'sidebar': 'var(--color-sidebar)',
          'primary': 'var(--color-primary)',
          'primary-hover': 'var(--color-primary-hover)',
          'background': 'var(--color-background)',
          'surface': 'var(--color-surface)',
          'border': 'var(--color-border)',
          'text': 'var(--color-text)',
          'muted': 'var(--color-muted)',
          'success': 'var(--color-success)',
          'warning': 'var(--color-warning)',
          'danger': 'var(--color-danger)',
          info: '#3B82F6',
        },
      },
      borderRadius: {
        card: '6px',
        input: '5px',
        dialog: '8px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      spacing: {
        'sidebar': '224px',
        'topbar': '64px',
        'mobile-topbar': '56px',
      },
      screens: {
        'xs': '480px',
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
        '2xl': '1440px',
      },
    },
  },
  plugins: [],
}
