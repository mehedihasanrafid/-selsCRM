/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        crm: {
          sidebar: '#172348',
          primary: '#6558DC',
          'primary-hover': '#5649CB',
          background: '#F6F7FC',
          surface: '#FFFFFF',
          border: '#DCE1EE',
          text: '#18213D',
          muted: '#667085',
          success: '#28A76A',
          warning: '#E3A02B',
          danger: '#DB5867',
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
