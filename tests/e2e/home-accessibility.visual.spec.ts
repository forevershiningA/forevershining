import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const theme of ['day', 'dark']) {
  test(
    'homepage contrast and visible link names in ' + theme + ' mode',
    async ({ page }) => {
      await page.addInitScript(
        (mode) => localStorage.setItem('fs_ui_theme', mode),
        theme,
      );
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.locator('footer')).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withRules(['color-contrast', 'label-content-name-mismatch'])
        .analyze();
      expect(
        results.violations.flatMap((rule) =>
          rule.nodes.map((node) => [rule.id, node.target, node.failureSummary]),
        ),
      ).toEqual([]);
    },
  );
}
