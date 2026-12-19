import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        crewx: {
          black: '#111111',
          orange: '#FF6B2C',
          orangeDark: '#E85A1E',
          bg: '#F7F8FA',
          text: '#222222',
          success: '#16A34A',
          warning: '#F59E0B',
          error: '#DC2626',
        },
      },
    },
  },
  plugins: [],
};

export default config;
