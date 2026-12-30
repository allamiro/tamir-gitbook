'use strict';

const { test, expect } = require('@playwright/test');

const LONG = 'guides/long-page.html';
const PHONE = { width: 390, height: 844 };

function sidebar(page) {
    return page.locator('.book-summary');
}

function handle(page) {
    return page.getByRole('separator', { name: 'Resize sidebar' });
}

function sidebarWidth(page) {
    return sidebar(page).evaluate((el) => Math.round(el.getBoundingClientRect().width));
}

function guides(page) {
    return sidebar(page).getByRole('button', { name: 'Pages in Guides' });
}

async function dragTo(page, x) {
    const box = await handle(page).boundingBox();
    await page.mouse.move(box.x + box.width / 2, 400);
    await page.mouse.down();
    await page.mouse.move(x - 40, 400);
    await page.mouse.move(x, 400);
    await page.mouse.up();
}

test.describe('collapsible chapters', () => {
    test('a chapter with pages collapses and stays collapsed on the next page', async ({ page }) => {
        await page.goto('getting-started.html');
        const nested = sidebar(page).getByRole('link', { name: 'Duplicate headings' });
        await expect(sidebar(page).locator('.mg-tree-btn')).toHaveCount(1);
        await expect(guides(page)).toHaveAttribute('aria-expanded', 'true');
        await expect(nested).toBeVisible();

        await guides(page).click();
        await expect(guides(page)).toHaveAttribute('aria-expanded', 'false');
        await expect(nested).toBeHidden();
        await expect(page).toHaveURL(/getting-started\.html$/);

        // in-app navigation, then a full reload
        await sidebar(page).getByRole('link', { name: 'Code blocks' }).click();
        await expect(page.locator('.markdown-section h1')).toHaveText('Code blocks');
        await expect(guides(page)).toHaveAttribute('aria-expanded', 'false');
        await page.reload();
        await expect(nested).toBeHidden();
    });

    test('the active page is marked and its chapter starts expanded', async ({ page }) => {
        await page.goto('getting-started.html');
        await guides(page).click();
        await page.goto(LONG);
        await expect(guides(page)).toHaveAttribute('aria-expanded', 'true');
        const current = sidebar(page).locator('a[aria-current="page"]');
        await expect(current).toHaveCount(1);
        await expect(current).toHaveText('Reading a long page');
        await expect(current).toBeVisible();
    });

    test('works with the keyboard', async ({ page }) => {
        await page.goto('getting-started.html');
        await guides(page).focus();
        await page.keyboard.press('Enter');
        await expect(guides(page)).toHaveAttribute('aria-expanded', 'false');
        await page.keyboard.press('Space');
        await expect(guides(page)).toHaveAttribute('aria-expanded', 'true');
    });
});

test.describe('sidebar width', () => {
    test('dragging the edge resizes, clamps and survives a reload', async ({ page }) => {
        await page.goto(LONG);
        await dragTo(page, 400);
        expect(await sidebarWidth(page)).toBe(400);
        expect(await page.locator('.book-body').evaluate((el) => Math.round(el.getBoundingClientRect().left))).toBe(400);

        await page.reload();
        expect(await sidebarWidth(page)).toBe(400);

        await dragTo(page, 700);
        expect(await sidebarWidth(page)).toBe(420);
        await dragTo(page, 60);
        expect(await sidebarWidth(page)).toBe(220);
    });

    test('double-click resets it', async ({ page }) => {
        await page.goto(LONG);
        const initial = await sidebarWidth(page);
        await dragTo(page, 400);
        await handle(page).dblclick();
        expect(await sidebarWidth(page)).toBe(initial);
        await page.reload();
        expect(await sidebarWidth(page)).toBe(initial);
    });

    test('arrow keys change it by 16px and do not turn the page', async ({ page }) => {
        await page.goto(LONG);
        const initial = await sidebarWidth(page);
        await handle(page).focus();
        await page.keyboard.press('ArrowRight');
        expect(await sidebarWidth(page)).toBe(initial + 16);
        await expect(handle(page)).toHaveAttribute('aria-valuenow', String(initial + 16));
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('ArrowLeft');
        expect(await sidebarWidth(page)).toBe(initial - 16);
        await expect(page).toHaveURL(/long-page\.html$/);
    });
});

test.describe('drawer', () => {
    test.use({ viewport: PHONE });

    test('opens with focus inside, closes with Esc and gives focus back', async ({ page }) => {
        await page.goto(LONG);
        const menu = page.locator('#mg-menu');
        await expect(menu).toBeVisible();
        await expect(menu).toHaveAttribute('aria-expanded', 'false');
        await expect(sidebar(page)).toBeHidden();

        await menu.click();
        await expect(menu).toHaveAttribute('aria-expanded', 'true');
        await expect(sidebar(page)).toBeVisible();
        await expect.poll(() => page.evaluate(() =>
            document.querySelector('.book-summary').contains(document.activeElement))).toBe(true);
        // the page behind cannot be reached
        await expect(page.locator('.book-body')).toHaveJSProperty('inert', true);

        await page.keyboard.press('Escape');
        await expect(menu).toHaveAttribute('aria-expanded', 'false');
        await expect(sidebar(page)).toBeHidden();
        await expect(menu).toBeFocused();
    });

    test('closes from its button and from the scrim', async ({ page }) => {
        await page.goto(LONG);
        await page.locator('#mg-menu').click();
        await page.getByRole('button', { name: 'Close navigation' }).click();
        await expect(sidebar(page)).toBeHidden();
        await expect(page.locator('#mg-menu')).toBeFocused();

        await page.locator('#mg-menu').click();
        await expect(sidebar(page)).toBeVisible();
        await page.mouse.click(380, 500);
        await expect(sidebar(page)).toBeHidden();
    });

    test('choosing a page closes it and shows that page', async ({ page }) => {
        await page.goto(LONG);
        await page.locator('#mg-menu').click();
        await sidebar(page).getByRole('link', { name: 'Code blocks' }).click();
        await expect(page.locator('.markdown-section h1')).toHaveText('Code blocks');
        await expect(sidebar(page)).toBeHidden();
        await expect(page.locator('.book-body')).toHaveJSProperty('inert', false);
        expect(await page.locator('.book-body').evaluate((el) => el.getBoundingClientRect().left)).toBe(0);
    });

    test('there is one menu button and no sideways scroll', async ({ page }) => {
        for (const url of ['index.html', LONG, 'code.html', 'components.html']) {
            await page.goto(url);
            await expect(page.locator('.book-header .fa-align-justify')).toBeHidden();
            await expect(handle(page)).toBeHidden();
            const wide = await page.evaluate(() => ['.book-body', '.body-inner'].map((s) => {
                const el = document.querySelector(s);
                return el.scrollWidth - el.clientWidth;
            }).concat(document.documentElement.scrollWidth - window.innerWidth));
            expect(Math.max(...wide), url).toBeLessThanOrEqual(0);
        }
    });

    test('widening the window closes it', async ({ page }) => {
        await page.goto(LONG);
        await page.locator('#mg-menu').click();
        await page.setViewportSize({ width: 1300, height: 900 });
        await expect(page.locator('.book-body')).toHaveJSProperty('inert', false);
        await expect(page.locator('.mg-scrim')).toBeHidden();
    });
});

test('a tablet gets the drawer too', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1100 });
    await page.goto(LONG);
    await expect(sidebar(page)).toBeHidden();
    await expect(page.locator('#mg-menu')).toBeVisible();
    expect(await page.locator('.book-body').evaluate((el) => el.getBoundingClientRect().left)).toBe(0);
});

test.describe('focus mode', () => {
    test('hides the sidebar and the TOC; Esc leaves it', async ({ page }) => {
        await page.goto(LONG);
        const button = page.locator('#mg-focus');
        await button.click();
        await expect(button).toHaveAttribute('aria-pressed', 'true');
        await expect(sidebar(page)).toBeHidden();
        await expect(page.locator('.mg-toc')).toBeHidden();
        await expect(handle(page)).toBeHidden();
        expect(await page.locator('.book-body').evaluate((el) => el.getBoundingClientRect().left)).toBe(0);

        await page.keyboard.press('Escape');
        await expect(button).toHaveAttribute('aria-pressed', 'false');
        await expect(sidebar(page)).toBeVisible();
        await expect(page.locator('.mg-toc')).toBeVisible();
    });

    test('starts from the TOC and stays on for the next page', async ({ page }) => {
        await page.goto(LONG);
        await page.locator('.mg-toc').getByRole('button', { name: 'Focus mode' }).click();
        await expect(page.locator('#mg-focus')).toBeFocused();
        await page.locator('.mg-pager .mg-next').click();
        await expect(page.locator('.markdown-section h1')).toHaveText('Duplicate headings');
        await expect(sidebar(page)).toBeHidden();
        await expect(page.locator('#mg-focus')).toHaveAttribute('aria-pressed', 'true');
    });

    test('Esc closes the search dialog first', async ({ page }) => {
        await page.goto(LONG);
        await page.locator('#mg-focus').click();
        await page.keyboard.press('Control+k');
        await expect(page.locator('.mg-search-dialog')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('.mg-search-dialog')).toBeHidden();
        await expect(page.locator('#mg-focus')).toHaveAttribute('aria-pressed', 'true');
    });
});

test('font settings saved by another theme do not leak in', async ({ page }) => {
    await page.addInitScript(() => {
        try {
            const key = Object.keys(localStorage).find((k) => /fontState/.test(k));
            if (key) localStorage.setItem(key, JSON.stringify({ size: 4, family: 0, theme: 2 }));
        } catch (e) { /* no storage */ }
    });
    await page.goto(LONG);
    await page.evaluate(() => window.gitbook.storage.set('fontState', { size: 4, family: 0, theme: 2 }));
    await page.reload();
    await expect.poll(() => page.locator('.book').getAttribute('class')).not.toMatch(/color-theme-|font-size-|font-family-/);
});

test('on a phone the brand has a name and the breadcrumbs are finger-sized', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('guides/long-page.html');
    await expect(page.getByRole('link', { name: 'Modern Gradient Fixture, Theme test book' })).toBeVisible();
    for (const link of await page.locator('.mg-crumbs a').all()) {
        const box = await link.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
    }
});
