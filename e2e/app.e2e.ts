import { expect, test, type Page } from '@playwright/test'

// Nothing here touches the real database: every request to it is answered by this file.
type Row = { id: number; data: unknown; deleted: boolean }
type Cloud = { rows: Map<number, Row>; fail: string | null }

const KEY = 'workout-tracker-v1'
const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toLocaleDateString('en-CA')
const bench = (id: number, date: string, weight = 135, reps = 5) =>
  ({ id, date, routine: 'push', unit: 'lb', exercises: [{ name: 'Bench press', sets: [{ weight, reps }] }] })
const stored = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), KEY)

async function fakeCloud(page: Page): Promise<Cloud> {
  const cloud: Cloud = { rows: new Map(), fail: null }
  const user = { id: '00000000-0000-0000-0000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'test@example.test' }
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
  await page.route('**/*.supabase.co/**', async (route) => {
    const request = route.request()
    const url = request.url()
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    if (url.includes('/auth/v1/token')) {
      const exp = Math.floor(Date.now() / 1000) + 3600
      const token = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: user.id, exp })}.${part('x')}`
      return route.fulfill({ headers, json: { access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'fake', user } })
    }
    if (url.includes('/rest/v1/workouts')) {
      if (cloud.fail) return route.fulfill({ status: 500, headers, json: { message: cloud.fail, code: 'X', details: null, hint: null } })
      if (request.method() === 'GET') return route.fulfill({ headers, json: [...cloud.rows.values()] })
      for (const row of request.postDataJSON() as Row[]) cloud.rows.set(row.id, { id: row.id, data: row.data, deleted: row.deleted })
      return route.fulfill({ status: 201, headers, body: '' })
    }
    return route.fulfill({ headers, json: {} })
  })
  return cloud
}

/** Opens the app past the sign-in screen, with these workouts on the device. */
async function open(page: Page, workouts: unknown[] = [], extra = {}) {
  await fakeCloud(page)
  await page.addInitScript(([key, value]) => {
    if (localStorage.getItem(key)) return
    localStorage.setItem('workout-tracker-signed-in', '1')
    localStorage.setItem(key, value)
  }, [KEY, JSON.stringify({ unit: 'lb', draft: null, workouts, linked: true, ...extra })] as const)
  await page.goto('/')
}
const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click()

let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
})
test.afterEach(() => expect(errors).toEqual([]))

test('one unreadable workout does not cost the others', async ({ page }) => {
  await open(page, [bench(1, day(3)), bench(2, '12026-12-22')])
  await tab(page, 'History')
  await expect(page.getByText('1 saved')).toBeVisible()
  await page.reload()
  expect((await stored(page)).workouts).toHaveLength(1)
  await tab(page, 'Settings')
  await expect(page.getByRole('button', { name: 'Download 1 entry' })).toBeVisible()
})

test('logs from last time, rests, and saves only ticked sets', async ({ page }) => {
  await open(page, [{ ...bench(1, day(3)), exercises: [{ name: 'Bench press', sets: [{ weight: 135, reps: 8 }, { weight: 135, reps: 8 }] }] }])
  await page.getByRole('button', { name: /^Push/ }).click()
  await expect(page.getByLabel('Set 1 weight (lb)')).toHaveValue('135')
  await page.getByRole('button', { name: /Try 140 lb × 6/ }).click()
  await expect(page.getByLabel('Set 2 weight (lb)')).toHaveValue('140')
  await page.getByRole('button', { name: 'Plus 5 lb' }).click()
  await expect(page.getByLabel('Set 1 weight (lb)')).toHaveValue('145')
  await page.getByRole('button', { name: 'Set 1 done' }).click()
  await expect(page.getByRole('timer')).toHaveText(/1:(30|29)/)
  await page.reload()
  await expect(page.getByRole('timer')).toBeVisible()
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('1 set isn’t ticked')
  await page.getByRole('button', { name: 'Save ticked sets only' }).click()
  await expect(page.getByRole('heading', { name: 'Workout complete' })).toBeVisible()
  expect((await stored(page)).workouts[1].exercises[0].sets).toEqual([{ weight: 145, reps: 6 }])
})

test('opens one exercise at a time and moves on when it is complete', async ({ page }) => {
  const sets = [{ weight: 100, reps: 8 }, { weight: 100, reps: 8 }]
  await open(page, [{ ...bench(1, day(3)), exercises: ['Bench press', 'Overhead press', 'Lateral raise'].map((name) => ({ name, sets })) }])
  await page.getByRole('button', { name: /^Push/ }).click()
  const card = (name: string) => page.locator(`[data-exercise="${name}"]`)
  const expectOpen = async (name: string | null) => {
    for (const n of ['Bench press', 'Overhead press', 'Lateral raise']) {
      await expect(card(n)).toHaveAttribute('aria-expanded', String(n === name))
    }
    // The previous one has finished closing.
    await expect(page.getByRole('button', { name: 'Add set' })).toHaveCount(name ? 1 : 0)
  }
  await expectOpen('Bench press')
  await page.getByRole('button', { name: 'Complete exercise' }).click()
  await expectOpen('Overhead press')
  await expect(card('Bench press')).toContainText('2 of 2 sets done')
  await expect(page.getByText('1 of 3 exercises done')).toBeVisible()
  await expect(card('Overhead press')).toBeInViewport()

  // Skipping leaves the rest unticked, and comes back to it at the end.
  await page.getByRole('button', { name: 'Set 1 done' }).click()
  await page.getByRole('button', { name: 'Skip the remaining set' }).click()
  await expectOpen('Lateral raise')
  await page.getByRole('button', { name: 'Complete exercise' }).click()
  await expectOpen('Overhead press')
  await page.getByRole('button', { name: 'Complete exercise' }).click()
  await expectOpen(null)
  await expect(page.getByRole('button', { name: 'Finish workout' })).toBeInViewport()
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page.getByRole('heading', { name: 'Workout complete' })).toBeVisible()
  expect((await stored(page)).workouts[1].exercises.map((e: { sets: unknown[] }) => e.sets.length)).toEqual([2, 2, 2])
})

test('stops a future date and asks about missing reps', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /^Push/ }).click()
  await page.getByRole('button', { name: 'Bench press', exact: true }).click()
  await page.getByLabel('Set 1 weight (lb)').fill('135')
  await page.getByLabel('Set 1 reps').fill('5')
  await page.getByRole('button', { name: 'Add set' }).click()
  await page.getByLabel('Set 2 reps').fill('')
  await page.getByLabel('Workout date').fill(day(-30))
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page.getByRole('alert')).toHaveText('The date is in the future.')
  await page.getByLabel('Workout date').fill(day(0))
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('set 2 has no reps')
  await page.getByRole('button', { name: 'Go back' }).click()
  expect((await stored(page)).workouts).toHaveLength(0)
})

test('edits, searches, deletes and undoes', async ({ page }) => {
  await open(page, Array.from({ length: 30 }, (_, i) => bench(i + 1, day(i + 1), 100 + i)))
  await tab(page, 'History')
  await expect(page.getByRole('button', { name: 'Show more (10 left)' })).toBeVisible()
  await page.getByRole('button', { name: /^Edit Push/ }).first().click()
  await page.getByLabel('Set 1 weight (lb)').fill('105')
  await page.getByLabel('Workout note').fill('Felt easy')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByLabel('Search workouts').fill('easy')
  await expect(page.getByText('1 of 30')).toBeVisible()
  await expect(page.getByText('105 lb × 5')).toBeVisible()
  await page.getByRole('button', { name: /^Delete Push/ }).click()
  await expect(page.getByText('No workouts match.')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('105 lb × 5')).toBeVisible()
})

test('shows progress and keeps a goal', async ({ page }) => {
  await open(page, [bench(1, day(20)), bench(2, day(12), 140), bench(3, day(4), 145)])
  await tab(page, 'Trends')
  await expect(page.getByRole('img', { name: /Muscle balance.*Chest [\d.]+.*Back 0/ })).toBeVisible()
  const cutOff = await page.getByRole('img', { name: /Muscle balance/ }).evaluate((svg) => {
    const box = svg.getBoundingClientRect()
    return [...svg.querySelectorAll('text')].filter((t) => {
      const r = t.getBoundingClientRect()
      return r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom
    }).map((t) => t.textContent)
  })
  expect(cutOff).toEqual([])
  const balance = page.getByRole('group', { name: 'Muscle balance period' })
  await balance.getByRole('button', { name: '7 days' }).click()
  await expect(page.getByRole('img', { name: /total sets: Chest 1,/ })).toBeVisible()
  await balance.getByRole('button', { name: '3 months' }).click()
  await expect(page.getByText(/^Average sets a week, /)).toBeVisible()
  await page.getByRole('button', { name: /^Bench press/ }).click()
  await page.getByRole('button', { name: 'Set a goal' }).click()
  await page.getByLabel('Goal in lb').fill('200')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('169.2 of 200 lb')).toBeVisible()
  expect((await stored(page)).goals).toEqual({ 'bench press': { value: 200, unit: 'lb' } })
})

test('signs in, then syncs adds, edits, deletes and failures', async ({ page }) => {
  const cloud = await fakeCloud(page)
  cloud.rows.set(1, { id: 1, data: bench(1, day(5)), deleted: false })
  await page.goto('/')
  await page.getByLabel('Email').fill('test@example.test')
  await page.getByLabel('Password').fill('not-a-real-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await tab(page, 'History')
  await expect(page.getByText('1 saved')).toBeVisible()

  await page.getByRole('button', { name: /^Edit Push/ }).click()
  await page.getByLabel('Set 1 reps').fill('7')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect.poll(() => JSON.stringify(cloud.rows.get(1))).toContain('"reps":7')

  await page.getByRole('button', { name: /^Delete Push/ }).click()
  await expect.poll(() => cloud.rows.get(1)?.deleted).toBe(true)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect.poll(() => cloud.rows.get(1)?.deleted).toBe(false)

  cloud.fail = 'database is paused'
  await tab(page, 'Settings')
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(page.getByText(/Syncing failed: database is paused/)).toBeVisible()
  cloud.fail = null
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('All workouts are synced')).toBeVisible()
})

test('says so when the sign-in has expired', async ({ page }) => {
  await open(page, [bench(1, day(2))])
  await tab(page, 'Settings')
  await page.getByRole('button', { name: 'Sign in again' }).click()
  await expect(page.getByLabel('Password')).toBeVisible()
  expect((await stored(page)).workouts).toHaveLength(1)
})

test('fits a phone, with targets big enough to tap', async ({ page }) => {
  await open(page, [bench(1, day(20)), bench(2, day(12), 140), bench(3, day(4), 145)])
  for (const name of ['Workout', 'History', 'Trends', 'Settings']) {
    await tab(page, name)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.waitForTimeout(400)
    const problems = await page.evaluate(() => {
      const small = [...document.querySelectorAll('button, input')].filter((e) => {
        const { width, height } = e.getBoundingClientRect()
        return width > 0 && (width < 40 || height < 40)
      }).map((e) => e.getAttribute('aria-label') ?? e.textContent)
      return { small, overflow: document.documentElement.scrollWidth - innerWidth }
    })
    expect(problems, name).toEqual({ small: [], overflow: 0 })
  }
})

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' })
  test('opens every tab with no connection', async ({ page, context }) => {
    await page.addInitScript(() => localStorage.setItem('workout-tracker-signed-in', '1'))
    await page.goto('/')
    await page.evaluate(() => navigator.serviceWorker.ready)
    await expect.poll(() => page.evaluate(async () => {
      const names = await caches.keys()
      return (await Promise.all(names.map(async (n) => (await (await caches.open(n)).keys()).length))).reduce((a, b) => a + b, 0)
    })).toBeGreaterThan(10)
    await context.setOffline(true)
    await page.reload()
    for (const name of ['History', 'Trends', 'Settings']) {
      await tab(page, name)
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    }
  })
})
