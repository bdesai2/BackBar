/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Bar-themed palette
        'bar-dark': '#0f0f0f',
        'bar-darker': '#050505',
        'bar-gold': '#d4af37',
        'bar-amber': '#c17a2b',
      },
    },
  },
  plugins: [],
}
