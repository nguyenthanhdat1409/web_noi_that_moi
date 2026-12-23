import { it, expect } from 'vitest';
import { homepageFaq, reviewSource } from './socialProof';
it('renders complete Q&A only when explicitly enabled', () => {
  const questions = [{ q: 'q', a: 'a' }, { q: 'Incomplete', a: ' ' }];
  expect(homepageFaq({ questions })).toEqual([]);
  expect(homepageFaq({ questions, showFaq: true })).toEqual(questions.slice(0, 1));
});
it('accepts Google Maps sources only', () => {
  expect(reviewSource('https://maps.app.goo.gl/abcd')).toBe(true);
  expect(reviewSource('https://www.google.com/maps/reviews/test')).toBe(true);
  for (const url of ['https://google.com/url?q=test', 'https://maps.app.goo.gl.fake.invalid/x', 'https://user@maps.app.goo.gl/test', 'data:text/plain,x']) expect(reviewSource(url)).toBe(false);
});
