import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/communication/**/*.spec.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
    sequence: {
      concurrent: false,
    },
  },
});