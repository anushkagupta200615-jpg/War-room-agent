/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        warroom: {
          dark: '#0f172a',
          panel: '#1e293b',
          text: '#f8fafc',
          accent: '#ef4444', // Red for alarms
          green: '#22c55e', // Terminal green
        }
      }
    },
  },
  plugins: [],
}
