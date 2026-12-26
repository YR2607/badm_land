import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const pages = JSON.parse(readFileSync('src/lib/seo-pages.json', 'utf-8'));

// People search "badminton chisinau" / "бадминтон кишинев": the city has to be in what Google reads.
const city = { ro: /Chișinău/, ru: /Кишин[её]в/, en: /Chi[sș]in[aă]u/ };
const searched = ['', '/services', '/gyms', '/badminton-copii', '/badminton-adulti', '/antrenamente-individuale', '/inchiriere-teren', '/schedule'];

for (const lang of ['ro', 'ru', 'en'] as const) {
  test(`${lang}: titles name badminton and the city and fit the search result`, () => {
    for (const path of searched) {
      const { title } = pages[lang][path];
      expect(title, path).toMatch(/badminton|бадминтон/i);
      expect(title, path).toMatch(city[lang]);
      expect(title.length, title).toBeLessThanOrEqual(65);
    }
  });

  test(`${lang}: the visible home heading names badminton, the club and the city`, async ({ page }) => {
    await page.goto(`/${lang}`);
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText(pages[lang][''].h1);
    await expect(h1).toContainText(city[lang]);
    await expect(h1).toContainText('Altius');
    await expect(h1.locator('.court-label')).toBeVisible();
  });
}

test('structured data points at the club on the map and its Instagram', async ({ page }) => {
  const html = readFileSync('index.html', 'utf-8');
  const club = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1])).find((s) => s['@id'] === 'https://altius.md/#club');
  // Position of the club's Google Maps listing.
  expect(club.geo.latitude).toBeCloseTo(47.03556, 3);
  expect(club.geo.longitude).toBeCloseTo(28.81161, 3);
  expect(club.hasMap).toContain('cid=');
  const instagram = 'https://www.instagram.com/altius.badminton/';
  expect(club.sameAs).toContain(instagram);
  await page.goto('/ro');
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')]
    .map((el) => JSON.parse(el.textContent || '{}')).find((x) => x['@type'] === 'SportsOrganization')?.sameAs || []))
    .toContain(instagram);
});
