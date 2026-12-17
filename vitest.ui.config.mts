import { defineConfig } from 'vitest/config';

// Test giao diện (so với Figma) chạy trên trình duyệt thật bằng Playwright.
// Cần site đang chạy (mặc định http://localhost:3000, đổi bằng UI_BASE_URL) và gói `playwright` cài sẵn trên máy.
// Chạy: npm run test:ui
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/ui/**/*.ui.test.ts'],
    testTimeout: 120_000,
    hookTimeout: 180_000,
    fileParallelism: false,
  },
});
