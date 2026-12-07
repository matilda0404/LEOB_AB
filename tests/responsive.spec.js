// Responsivitetstest: kör samma kontroller i alla brytpunkter som sajten stödjer.
import { test, expect } from '@playwright/test';

// Bredder som täcker mobil (<700), platta (700–899), laptop (900–1199) och desktop (>=1200).
const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

// Under denna bredd visas hamburgarmenyn i stället för länkraden.
const MOBILE_BREAKPOINT = 700;

// Läser bilens aktuella transform (kartmotorn skriver den inline på #car).
const readCarTransform = (page) => page.locator('#car').evaluate((el) => el.style.transform);

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width} px`, () => {
    test.use({ viewport });

    let pageErrors;

    test.beforeEach(async ({ page }) => {
      pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.goto('/');
      // Vänta tills kartmotorn har placerat bilen.
      await expect.poll(() => readCarTransform(page)).not.toBe('');
    });

    test('sidan laddar utan JavaScript-fel', async ({ page }) => {
      await page.waitForTimeout(500);
      expect(pageErrors).toEqual([]);
    });

    test('inget horisontellt överflöde', async ({ page }) => {
      const overflow = await page.evaluate(() => {
        return document.body.scrollWidth - window.innerWidth;
      });
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('headern och logotypen syns', async ({ page }) => {
      await expect(page.locator('header.top')).toBeVisible();
      await expect(page.locator('header.top .brand img')).toBeVisible();
    });

    test('scroll flyttar bilen', async ({ page }) => {
      const before = await readCarTransform(page);
      await page.mouse.move(viewport.width / 2, viewport.height / 2);
      for (let i = 0; i < 6; i++) {
        await page.mouse.wheel(0, 400);
        await page.waitForTimeout(100);
      }
      await expect.poll(() => readCarTransform(page), { timeout: 5_000 }).not.toBe(before);
      expect(pageErrors).toEqual([]);
    });

    test('navigationen fungerar för brytpunkten', async ({ page }) => {
      const burger = page.locator('header.top .burger');
      const links = page.locator('#navLinks a');

      if (viewport.width >= MOBILE_BREAKPOINT) {
        // Bredare skärmar: länkarna syns direkt och hamburgaren är dold.
        await expect(burger).toBeHidden();
        await expect(links.first()).toBeVisible();
        return;
      }

      // Mobil: menyn är stängd, öppnas och stängs med hamburgaren.
      await expect(burger).toBeVisible();
      await expect(burger).toHaveAttribute('aria-expanded', 'false');
      await expect(links.first()).toBeHidden();

      await burger.click();
      await expect(burger).toHaveAttribute('aria-expanded', 'true');
      await expect(links.first()).toBeVisible();

      await burger.click();
      await expect(burger).toHaveAttribute('aria-expanded', 'false');
      await expect(links.first()).toBeHidden();
    });
  });
}
