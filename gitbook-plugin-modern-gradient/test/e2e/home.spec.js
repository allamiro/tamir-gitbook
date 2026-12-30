'use strict';

const { test, expect } = require('@playwright/test');

function overflow(page) {
    return page.evaluate(() => ['.book-body', '.body-inner'].map((s) => {
        const el = document.querySelector(s);
        return el.scrollWidth - el.clientWidth;
    }).concat(document.documentElement.scrollWidth - window.innerWidth));
}

test.describe('home layout', () => {
    test('has one title, taken from the page', async ({ page }) => {
        await page.goto('');
        await expect(page.locator('.markdown-section h1')).toHaveCount(1);
        await expect(page.locator('.mg-hero h1')).toHaveText('Theme fixture for every part');
        await expect(page.locator('.mg-hero-pill')).toHaveText('New Home layout');
        await expect(page.locator('.mg-crumbs, .mg-pager, .mg-home-lead .mg-anchor')).toHaveCount(0);
        await expect(page.locator('.mg-toc')).toBeHidden();
        // the page's own Markdown follows
        await expect(page.getByRole('heading', { name: 'Reading', exact: true })).toBeVisible();
    });

    test('hero search opens the dialog and gives focus back', async ({ page }) => {
        await page.goto('');
        const search = page.locator('.mg-hero-search');
        await search.click();
        await expect(page.locator('.mg-search-dialog')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('.mg-search-dialog')).toBeHidden();
        await expect(search).toBeFocused();
    });

    test('category cards link to their chapters', async ({ page }) => {
        await page.goto('');
        const cards = page.locator('.mg-card');
        await expect(cards.locator('h3')).toHaveText(['Getting started', 'Code blocks', 'Components', 'Guides']);
        await expect(cards.first().locator('p')).toHaveText('Install it and look around.');
        await expect(cards.last().locator('.mg-card-count')).toHaveText('4 pages');
        await cards.last().click();
        await expect(page).toHaveURL(/\/docs\/guides\/$/);
        await expect(page.locator('.markdown-section h1')).toHaveText('Guides');
        await expect(page.locator('.mg-crumbs')).toBeVisible();
    });

    test('quick links and featured pages open the right place', async ({ page }) => {
        await page.goto('');
        await expect(page.locator('.mg-quick a').first()).toHaveAttribute('href', 'getting-started.html#install');
        const feature = page.locator('.mg-feature');
        await expect(feature.locator('.mg-feature-eyebrow')).toHaveText(/^Guide · \d+ min$/);
        await feature.click();
        await expect(page.locator('.markdown-section h1')).toHaveText('Reading a long page');
    });

    test('phone: cards stack in one column without sideways scroll', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('');
        const lefts = await page.locator('.mg-card').evaluateAll((els) =>
            els.map((el) => Math.round(el.getBoundingClientRect().left)));
        expect(new Set(lefts).size).toBe(1);
        expect(Math.max(...await overflow(page))).toBeLessThanOrEqual(0);
    });

    test('no sideways scroll at other widths', async ({ page }) => {
        for (const width of [320, 768, 1000, 1240, 1728]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('');
            expect(Math.max(...await overflow(page)), String(width)).toBeLessThanOrEqual(0);
        }
    });

    test.describe('without JavaScript', () => {
        test.use({ javaScriptEnabled: false });

        test('shows everything but the search button', async ({ page }) => {
            await page.goto('');
            await expect(page.locator('.mg-hero h1')).toBeVisible();
            await expect(page.locator('.mg-card').first()).toBeVisible();
            await expect(page.locator('.mg-hero-search')).toBeHidden();
        });
    });
});
