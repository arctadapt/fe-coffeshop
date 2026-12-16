import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readMenuConfig } from './src/config';

export default defineConfig(({ mode, command }) => {
  const settings = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
  readMenuConfig(settings, command === 'build' && Boolean(process.env.VERCEL));
  return {
    plugins: [react()],
    define: { 'import.meta.env.VITE_MENU_PROXY': JSON.stringify(process.env.VERCEL ? '1' : '0') },
    server: { port: 5173 },
  };
});
