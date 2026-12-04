import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/index.ts', 'src/types.ts'],
      reporter: ['text-summary', 'text'],
      thresholds: {
        'src/scoring.ts': { branches: 100, lines: 100, functions: 100, statements: 100 },
        'src/pot.ts': { branches: 100, lines: 100, functions: 100, statements: 100 },
      },
    },
  },
});
