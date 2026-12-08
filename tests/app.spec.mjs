// Regression tests for the coach program builder.
// Every feature that works today gets a test here, so a change in one place
// cannot quietly break another. Add a test for each new feature or fixed bug.
import { test, expect } from '@playwright/test';
import { watchErrors, compareBaseline } from './helpers.mjs';

// The app runs inside Claude, whose page adds "[hidden]{display:none}". Do the same here,
// otherwise the hidden pop-up layer covers the screen.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = '[hidden]{display:none!important}';
    document.head.appendChild(s);
  }));
});

async function newTrainee(page, name) {
  await page.locator('[data-act="newT"]').first().click();
  await page.locator('#t-name').fill(name);
  await page.locator('#t-name').press('Enter');
  await expect(page.locator('#modal')).toBeHidden();
}

test.describe('app basics', () => {
  test('loads with no JavaScript errors and shows all exercise groups', async ({ page }) => {
    const err = watchErrors(page);
    await page.goto('/coach-builder.html');
    for (const g of ['רגליים', 'גב', 'חזה', 'כתפיים', 'ידיים', 'בטן וליבה', 'פונקציונלי', 'מוביליטי'])
      await expect(page.locator('#groups')).toContainText(g);
    await expect(page.locator('#lib .exb').first()).toBeVisible();
    err.check();
  });

  test('search finds exercises, and an unknown word shows the empty message', async ({ page }) => {
    await page.goto('/coach-builder.html');
    await page.locator('#q').fill('סקוואט');
    await expect(page.locator('#lib .exb').first()).toBeVisible();
    await expect(page.locator('#lib')).toContainText('סקוואט');
    await page.locator('#q').fill('zzzzqq');
    await expect(page.locator('#lib .empty')).toBeVisible();
  });
});

test.describe('trainees and programs', () => {
  test('create a trainee, add an exercise, and both are still there after reopening', async ({ page }) => {
    const err = watchErrors(page);
    await page.goto('/coach-builder.html');
    await newTrainee(page, 'מתאמן בדיקה');
    await expect(page.locator('#trainees')).toContainText('מתאמן בדיקה');

    const plus = page.locator('#lib .plus').first();
    const name = (await plus.getAttribute('aria-label')).split(': ')[1];
    const id = await plus.getAttribute('data-id');
    await plus.click();
    await expect(plus).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#panel')).toContainText(name);

    await page.reload();
    await expect(page.locator('#trainees')).toContainText('מתאמן בדיקה');
    const saved = page.locator(`#lib .plus[data-id="${id}"]`).first();
    if ((await saved.getAttribute('aria-pressed')) !== 'true')
      await page.locator('#trainees').getByText('מתאמן בדיקה').click(); // reopen the trainee
    await expect(saved).toHaveAttribute('aria-pressed', 'true');
    err.check();
  });

  test('pressing + again removes the exercise from the program', async ({ page }) => {
    await page.goto('/coach-builder.html');
    await newTrainee(page, 'מתאמן בדיקה');
    const plus = page.locator('#lib .plus').first();
    await plus.click();
    await expect(plus).toHaveAttribute('aria-pressed', 'true');
    await plus.click();
    await expect(plus).toHaveAttribute('aria-pressed', 'false');
  });
});

test.describe('exercise info and 3D', () => {
  test('info opens, and the 3D play / pause button works', async ({ page }) => {
    const err = watchErrors(page);
    await page.goto('/coach-builder.html');
    // first exercise that has an animation
    const id = await page.evaluate(() => EX.find(e => { try { return ILLV.zframes(e); } catch (_) { return false; } }).id);
    await page.locator(`#lib .exb[data-id="${id}"]`).first().click().catch(async () => {
      await page.evaluate(i => openInfo(i), id);
    });
    await expect(page.locator('#modal')).toBeVisible();
    const msg = page.locator('#tdhost .tdmsg');
    await expect(msg).not.toHaveText('טוען הדמיה…', { timeout: 20000 });
    if ((await msg.textContent()).trim()) {
      // the 3D library comes from the internet; on CI it must load
      expect(process.env.CI ? 'no 3D on CI: ' + (await msg.textContent()) : '').toBe('');
      test.skip(true, '3D library unreachable from this machine');
    }
    const play = page.locator('#tdhost .tdplay');
    await expect(play).toHaveText('⏸ עצירה');
    await play.click();
    await expect(play).toHaveText('▶ הפעלה');
    await play.click();
    await expect(play).toHaveText('⏸ עצירה');
    err.check();
  });
});

test.describe('nothing changed by accident', () => {
  // Every exercise in the library with all its texts. Catches content that got deleted or overwritten.
  test('exercise library', async ({ page }) => {
    await page.goto('/coach-builder.html');
    const data = await page.evaluate(() => {
      const o = {};
      for (const e of BASE) {
        const t = {};
        for (const [k, v] of Object.entries(e)) if (typeof v !== 'object' && typeof v !== 'function') t[k] = v;
        if (typeof HOW !== 'undefined' && HOW[e.en]) t.how = HOW[e.en];
        o[`${e.id} ${e.en || e.he}`] = t;
      }
      return o;
    });
    compareBaseline('exercise-library', data);
  });

  // Every exercise's animation keyframes. When one animation is fixed, this shows
  // whether any other exercise's movement changed too.
  test('exercise animations', async ({ page }) => {
    await page.goto('/coach-builder.html');
    const data = await page.evaluate(() => {
      const o = {};
      for (const e of BASE) {
        let fr = null;
        try { fr = ILLV.zframes(e); } catch (_) { fr = 'ERROR'; }
        if (fr) o[`${e.id} ${e.en || e.he}`] = fr;
      }
      return JSON.parse(JSON.stringify(o));
    });
    compareBaseline('exercise-animations', data);
  });
});
