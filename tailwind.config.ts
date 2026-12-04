import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        heebo: ['var(--font-heebo)', 'sans-serif'],
      },
      colors: {
        brand: {
          indigo: '#1c2340',
          teal:   '#1e8c8c',
          amber:  '#c97b2a',
        },
      },
    },
  },
  plugins: [],
}

export default config
