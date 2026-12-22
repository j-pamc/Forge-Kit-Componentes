import { test } from '@playwright/test';

test('inspect copy button dark rules', async ({ page }) => {
  await page.goto('http://localhost:3200/docs/components/button', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'dark'));
  const info = await page.evaluate(() => {
    const el = document.querySelector('.site-import__copy') as HTMLElement;
    const found: Array<{ selector: string; color: string; href: string }> = [];
    for (const sheet of [...document.styleSheets]) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      const walk = (list: CSSRuleList) => {
        for (const rule of [...list]) {
          if (rule instanceof CSSStyleRule) {
            try {
              if (el.matches(rule.selectorText)) {
                const color = rule.style.getPropertyValue('color');
                if (color) found.push({ selector: rule.selectorText, color, href: sheet.href ?? 'inline' });
              }
            } catch {
              /* invalid selector */
            }
          } else if ('cssRules' in rule) {
            walk((rule as CSSGroupingRule).cssRules);
          }
        }
      };
      walk(rules);
    }
    const cs = getComputedStyle(el);
    return { color: cs.color, found };
  });
  console.log('COPY RULES', JSON.stringify(info, null, 2));
});
