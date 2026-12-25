import { test, expect } from '@playwright/test';

async function openApp(page) {
  const runtimeErrors = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  await page.goto('/');
  await expect(page).toHaveTitle('OIKOS');
  await expect(page.locator('.brand-name')).toHaveText('OIKOS');
  expect(runtimeErrors).toEqual([]);
}

async function navigate(page, destination) {
  await page.locator('.nav-button[data-page="' + destination + '"]').click();
}

test('boots with the existing starting balance and OIKOS branding', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('.page-title')).toHaveText('Overview');
  await expect(page.locator('.metric-value').first()).toHaveText('$144.54');
  await expect(page.locator('.bottom-nav')).toHaveCSS('position', 'fixed');
});

test('creates a goal and keeps its payment history isolated', async ({ page }) => {
  await openApp(page);
  await navigate(page, 'goals');
  await page.locator('#goalsAdd').click();
  await expect(page.locator('#goalDialog')).toBeVisible();
  await page.locator('#goalName').fill('QA Goal');
  await page.locator('#goalTarget').fill('500');
  await page.locator('#goalRate').fill('20');
  await page.locator('#goalForm button[type="submit"]').click();
  await expect(page.locator('#goalDialog')).toBeHidden();

  const qaGoalCard = page.locator('.goal-card').filter({ hasText: 'QA Goal' });
  await qaGoalCard.locator('[data-open-goal]').click();
  await expect(page.locator('.page-title')).toHaveText('QA Goal');
  await page.locator('#goalAddPayment').click();
  await expect(page.locator('#entryDialog')).toBeVisible();
  await page.locator('#duration').fill('120');
  await page.locator('#durationUnit').selectOption('minutes');
  await page.locator('#reward').fill('5');
  await expect(page.locator('#saveEntry')).toBeEnabled();
  await page.locator('#entryForm button[type="submit"]').click();
  await expect(page.locator('#entryDialog')).toBeHidden();

  await page.getByRole('button', { name: 'Payment history', exact: true }).click();
  const history = page.locator('.entry-list');
  await expect(history).toContainText('120 minutes');
  await expect(history.locator('.entry-amount')).toContainText('$45.00');
  await expect(history).not.toContainText('Starting balance');

  await navigate(page, 'goals');
  const originalGoal = page.locator('.goal-card').filter({ hasText: 'Outlier Project - 1' });
  await originalGoal.locator('[data-open-goal]').click();
  await page.getByRole('button', { name: 'Payment history', exact: true }).click();
  await expect(page.locator('.entry-list')).toContainText('Starting balance');
  await expect(page.locator('.entry-list')).not.toContainText('120 minutes');
});

test('records and displays a completed work session', async ({ page }) => {
  await openApp(page);
  await navigate(page, 'activity');
  await page.locator('#startSession').click();
  await expect(page.locator('#stopSession')).toBeVisible();
  await page.waitForTimeout(1_150);
  await page.locator('#stopSession').click();
  await expect(page.locator('.activity-summary .summary-tile').first()).toContainText('1');
  const storedSessions = await page.evaluate(() => JSON.parse(localStorage.getItem('earnSessions') || '[]'));
  expect(storedSessions).toHaveLength(1);
  expect(storedSessions[0].endedAt).toBeTruthy();
  expect(storedSessions[0].durationMs).toBeGreaterThanOrEqual(1_000);
});

test('switches activity between hours, week and month selectors', async ({ page }) => {
  await openApp(page);
  await navigate(page, 'activity');

  await expect(page.locator('#activityMonth')).toBeVisible();
  await page.locator('[data-period="week"]').click();
  await expect(page.locator('#activityWeek')).toBeVisible();
  await page.locator('[data-period="hours"]').click();
  await expect(page.locator('#activityDate')).toBeVisible();
  await page.locator('[data-period="month"]').click();
  await expect(page.locator('#activityMonth')).toBeVisible();
});

test('horizontal touch swipe navigates from overview to goals', async ({ page }) => {
  test.skip(!await page.evaluate(() => navigator.maxTouchPoints > 0), 'Touch gesture test runs on mobile emulation.');
  await openApp(page);
  await expect(page.locator('.page-title')).toHaveText('Overview');

  await page.evaluate(() => {
    const view = document.querySelector('#view');
    const touch = (x, y) => new Touch({
      identifier: 17,
      target: view,
      clientX: x,
      clientY: y
    });
    const start = touch(260, 260);
    const end = touch(150, 263);
    view.dispatchEvent(new TouchEvent('touchstart', {
      bubbles: true,
      cancelable: true,
      touches: [start]
    }));
    view.dispatchEvent(new TouchEvent('touchmove', {
      bubbles: true,
      cancelable: true,
      touches: [end]
    }));
    view.dispatchEvent(new TouchEvent('touchend', {
      bubbles: true,
      cancelable: true,
      touches: [],
      changedTouches: [end]
    }));
  });

  await expect(page.locator('.page-title')).toHaveText('Goals');
  await expect(page.locator('.nav-button[data-page="goals"]')).toHaveClass(/active/);
});

test('keeps the update prompt available and preserves saved goals and earnings after reload', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#updateNotice')).toHaveCount(1);
  await navigate(page, 'goals');
  await page.locator('#goalsAdd').click();
  await page.locator('#goalName').fill('Persistence QA Goal');
  await page.locator('#goalTarget').fill('250');
  await page.locator('#goalRate').fill('15');
  await page.locator('#goalForm button[type="submit"]').click();

  const beforeReload = await page.evaluate(() => ({
    goals: localStorage.getItem('earnGoals'),
    entries: localStorage.getItem('earnEntries'),
    sessions: localStorage.getItem('earnSessions')
  }));
  expect(beforeReload.goals).toContain('Persistence QA Goal');
  expect(beforeReload.entries).toContain('seed-14454');
  expect(beforeReload.sessions).not.toBeNull();

  await page.reload();
  await expect(page.locator('.page-title')).toHaveText('Overview');
  const afterReload = await page.evaluate(() => ({
    goals: localStorage.getItem('earnGoals'),
    entries: localStorage.getItem('earnEntries'),
    sessions: localStorage.getItem('earnSessions')
  }));
  expect(afterReload).toEqual(beforeReload);
  await expect(page.locator('.goal-card').filter({ hasText: 'Persistence QA Goal' })).toBeVisible();
});

test('generates and applies a five-colour theme palette that persists after reload', async ({ page }) => {
  await openApp(page);
  await navigate(page, 'settings');
  await expect(page.locator('.palette-swatch')).toHaveCount(5);
  const activeName = await page.locator('#paletteName').innerText();
  await page.locator('#generatePalette').click();
  await expect(page.locator('.palette-swatch')).toHaveCount(5);
  const draftName = await page.locator('#paletteName').innerText();
  expect(draftName).not.toBe(activeName);
  await page.locator('#applyPalette').click();
  const storedPalette = await page.evaluate(() => JSON.parse(localStorage.getItem('oikosThemePalette') || 'null'));
  expect(storedPalette).not.toBeNull();
  expect(Object.keys(storedPalette.colors)).toEqual(['background', 'surface', 'primary', 'text', 'gold']);
  const primary = await page.locator('html').evaluate(el => getComputedStyle(el).getPropertyValue('--green').trim());
  expect(primary.toUpperCase()).toBe(storedPalette.colors.primary.toUpperCase());
  await page.reload();
  const restoredPrimary = await page.locator('html').evaluate(el => getComputedStyle(el).getPropertyValue('--green').trim());
  expect(restoredPrimary.toUpperCase()).toBe(storedPalette.colors.primary.toUpperCase());
});
