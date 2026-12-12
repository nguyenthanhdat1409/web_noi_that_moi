import { describe, expect, it } from 'vitest';
import { csrfOrigins } from './csrfOrigins';

describe('csrfOrigins', () => {
  it('local: chỉ serverURL', () => {
    expect(csrfOrigins('http://localhost:3000', {})).toEqual(['http://localhost:3000']);
  });

  it('Vercel: thêm domain production / deploy / nhánh (không có https:// trong biến)', () => {
    expect(
      csrfOrigins('http://localhost:3000', {
        VERCEL_PROJECT_PRODUCTION_URL: 'linhfurniture.vercel.app',
        VERCEL_URL: 'web-noi-that-moi-abc123.vercel.app',
        VERCEL_BRANCH_URL: 'web-noi-that-moi-git-main.vercel.app',
      }),
    ).toEqual([
      'http://localhost:3000',
      'https://linhfurniture.vercel.app',
      'https://web-noi-that-moi-abc123.vercel.app',
      'https://web-noi-that-moi-git-main.vercel.app',
    ]);
  });

  it('Netlify + CSRF_ORIGINS, bỏ trùng, bỏ giá trị rỗng / sai, chỉ lấy origin', () => {
    expect(
      csrfOrigins('https://linhfurniture.com/', {
        URL: 'https://webnoithatmoi.netlify.app',
        DEPLOY_PRIME_URL: 'https://deploy-preview-56--webnoithatmoi.netlify.app',
        CSRF_ORIGINS: ' https://linhfurniture.com , www.linhfurniture.com,, http://[bad',
        VERCEL_URL: '',
      }),
    ).toEqual([
      'https://linhfurniture.com',
      'https://webnoithatmoi.netlify.app',
      'https://deploy-preview-56--webnoithatmoi.netlify.app',
      'https://www.linhfurniture.com',
    ]);
  });
});
