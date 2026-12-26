import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: '/harbor/',
  css: {
    modules: {
      generateScopedName: command === 'serve' ? 'dev_[local]_[hash:base64:5]' : 'c_[hash:base64:7]'
    }
  },
  build: { manifest: true, cssCodeSplit: true }
}));
