/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1B3A4B',
          light: '#254d63',
          dark: '#122838',
        },
        gold: {
          DEFAULT: '#C9A84C',
          light: '#d9bc74',
          dark: '#a8872e',
        },
        forest: {
          DEFAULT: '#2D6A4F',
          light: '#3a8a66',
          dark: '#1f4d38',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
