import type { Config } from "tailwindcss";

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        'brand-bg': '#EAE6DE',
        'brand-card': '#F6F4EF',
        'brand-ink': '#332F2A',
        'brand-dark': '#3B372F',
        'brand-taupe': '#8C8377',
        'brand-taupe-soft': '#B7AFA1',
        'brand-line': '#DBD5C8',
        'brand-green': '#7C8471',
        'brand-accent': '#C97B4E',
      },
      gridTemplateColumns: {
        'tracker': '300px minmax(0, 1fr) 230px',
      }
    },
  },
  plugins: [],
} satisfies Config;
