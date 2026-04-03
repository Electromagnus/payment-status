/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        status: {
          available: '#ffffff',
          unavailable: '#6b7280',
          down: '#ef4444',
          issues: '#f97316',
        }
      }
    },
  },
  plugins: [],
}