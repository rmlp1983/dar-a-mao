/** Unit tests: plain TypeScript logic, without a browser (tests/unit). */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
