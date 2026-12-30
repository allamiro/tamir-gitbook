'use strict';

const { test, expect } = require('@playwright/test');

// Private modes and strict cookie settings make every localStorage access throw
test('mode, tabs and sidebar width work for the session without localStorage', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {
            configurable: true,
            get() { throw new DOMException('Access is denied', 'SecurityError'); }
        });
    });
    await page.goto('components.html');

    const mode = () => page.locator('html').getAttribute('data-tg-mode');
    const before = await mode();
    await page.locator('#mg-mode').click();
    expect(await mode()).not.toBe(before);

    const group = page.locator('.mg-tabs').first();
    const second = group.locator('.mg-tab').nth(1);
    await second.click();
    await expect(second).toHaveAttribute('aria-selected', 'true');

    const handle = page.getByRole('separator', { name: 'Resize sidebar' });
    await handle.focus();
    const width = () => page.locator('.book-summary').evaluate((el) => Math.round(el.getBoundingClientRect().width));
    const initial = await width();
    await page.keyboard.press('ArrowRight');
    expect(await width()).toBe(initial + 16);

    // still there after in-app navigation
    await page.locator('.book-summary').getByRole('link', { name: 'Code blocks' }).click();
    await expect(page.locator('.markdown-section h1')).toHaveText('Code blocks');
    expect(await width()).toBe(initial + 16);
    expect(await mode()).not.toBe(before);
    expect(errors).toEqual([]);
});
