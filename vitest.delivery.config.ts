import { defineConfig } from 'vitest/config';
import base from './vitest.config';

// Explicit opt-in. Regular unit tests do not need PostgreSQL.
export default defineConfig({
  resolve: base.resolve,
  test: { include: ['tests/delivery/**/*.test.ts'], testTimeout: 30000 },
});
