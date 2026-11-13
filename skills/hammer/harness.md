# The harness

The catalogue says what to do to the feature. This says what is watching while you
do it.

Most UI bugs don't announce themselves with a failed assertion. A console error, a
second POST, a spinner with no end, a raw translation key, a page that scrolls
sideways on a 320px phone — a test that asserts only what the scenario was about
walks straight past every one of them. So the watching is a fixture, not a habit:
it is attached to every test in the file, and a test that triggered any of it fails
whether or not its own assertion passed.

Put this in the repo's fixture folder — `e2e/fixtures/hammer.ts`, or wherever the
repo already keeps its fixtures. One file, imported by every abuse spec.

## The fixture

```ts
import { test as base, expect, type Locator, type Page } from '@playwright/test'

const MUTATIONS = ['POST', 'PUT', 'PATCH', 'DELETE']

export type Watch = {
  consoleErrors: string[]
  pageErrors: string[]
  badResponses: string[]
  mutations: Map<string, number>
  allow: (pattern: RegExp) => void
}

export type Shoot = (label: string) => Promise<void>

export const test = base.extend<{ watch: Watch; shoot: Shoot }>({
  watch: async ({ page, baseURL }, use) => {
    const allowed: RegExp[] = []
    const watch: Watch = {
      consoleErrors: [],
      pageErrors: [],
      badResponses: [],
      mutations: new Map(),
      allow: (pattern) => allowed.push(pattern),
    }
    const ours = (url: string) => (baseURL ? url.startsWith(baseURL) : true)

    page.on('console', (message) => {
      if (message.type() === 'error') watch.consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => watch.pageErrors.push(error.message))
    page.on('requestfailed', (request) => {
      if (!ours(request.url())) return
      watch.badResponses.push(`${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`)
    })
    page.on('response', (response) => {
      if (response.status() < 400 || !ours(response.url())) return
      watch.badResponses.push(`${response.status()} ${response.request().method()} ${response.url()}`)
    })
    page.on('request', (request) => {
      if (!MUTATIONS.includes(request.method()) || !ours(request.url())) return
      const key = `${request.method()} ${new URL(request.url()).pathname}`
      watch.mutations.set(key, (watch.mutations.get(key) ?? 0) + 1)
    })

    await use(watch)

    const kept = (lines: string[]) => lines.filter((line) => !allowed.some((pattern) => pattern.test(line)))
    expect(
      {
        pageErrors: kept(watch.pageErrors),
        consoleErrors: kept(watch.consoleErrors),
        badResponses: kept(watch.badResponses),
      },
      'the page misbehaved while this test ran',
    ).toEqual({ pageErrors: [], consoleErrors: [], badResponses: [] })
  },

  shoot: async ({ page }, use, testInfo) => {
    let index = 0
    await use(async (label) => {
      index += 1
      const slug = label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()
      const name = `${String(index).padStart(2, '0')}-${slug}.png`
      const path = testInfo.outputPath(name)
      await page.screenshot({ path, animations: 'disabled' })
      await testInfo.attach(name, { path, contentType: 'image/png' })
    })
  },
})

export { expect }
```

One assertion at teardown, holding all three lists, so a failure names every one of
them at once instead of stopping at the first.

`watch.allow(/…/)` is the escape hatch, and it has exactly two legitimate uses.
A third-party script that logs an error nobody can fix. And a case that asked for
the failure on purpose — half of family D stubs a 500 or a 403, and the fixture
would otherwise fail the test for the thing the test is about:

```ts
watch.allow(/^500 GET .*\/api\/map\/units/)
```

A pattern narrow enough to name the one call, written in the spec beside the stub
that causes it. Never a blanket disable, and never a `.*` — an allow that swallows
the next bug too is worse than no fixture.

## The checks

```ts
export function expectOneMutation(watch: Watch, endpoint: string) {
  expect(watch.mutations.get(endpoint) ?? 0, `${endpoint} should fire exactly once`).toBe(1)
}

export async function expectNoRawKeys(page: Page, namespaces: string[]) {
  const found = await page.evaluate((prefixes) => {
    const pattern = new RegExp(`^(${prefixes.join('|')})\\.[a-zA-Z0-9_.]+$`)
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const keys: string[] = []
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent?.trim() ?? ''
      if (text && pattern.test(text)) keys.push(text)
    }
    return keys
  }, namespaces)
  expect(found, 'raw translation keys rendered on screen').toEqual([])
}

export async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement
    return root.scrollWidth - root.clientWidth
  })
  expect(overflow, 'horizontal overflow in pixels').toBeLessThanOrEqual(1)
}

export async function expectSettled(page: Page) {
  await expect(page.locator('[aria-busy="true"], [role="progressbar"]')).toHaveCount(0)
}

export async function expectFocusInside(page: Page, testId: string) {
  const inside = await page.evaluate((id) => {
    const container = document.querySelector(`[data-testid="${id}"]`)
    return Boolean(container && document.activeElement && container.contains(document.activeElement))
  }, testId)
  expect(inside, `focus should be inside ${testId}`).toBe(true)
}
```

`expectNoRawKeys` takes the top-level keys of the locale file — `search`, `booking`,
`common` — not a general pattern. A general one flags `gathern.com` and every file
name on the page, and a check that cries wolf gets deleted in a fortnight.

## The tools for the abuse itself

```ts
export async function spam(target: Locator, times: number) {
  await target.scrollIntoViewIfNeeded()
  for (let index = 0; index < times; index += 1) {
    await target.dispatchEvent('click')
  }
}

export async function stall(page: Page, url: string, ms: number) {
  await page.route(url, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, ms))
    await route.continue()
  })
}

export async function slowNetwork(page: Page) {
  const session = await page.context().newCDPSession(page)
  await session.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 400,
    downloadThroughput: (400 * 1024) / 8,
    uploadThroughput: (400 * 1024) / 8,
  })
}
```

Three things about these that decide whether the race cases find anything.

**`spam` dispatches the event, it doesn't click.** `locator.click()` waits for
actionability first — so against a button that disables itself on the first click,
ten `click()` calls queue up politely and the race you came to test never happens.
`dispatchEvent('click')` fires into the DOM regardless of whether the element is
disabled, covered or mid-animation, which is exactly what a real double-click on a
slow phone does. It is also why a passing `spam` test is worth something: it proves
the guard is in the handler, not only in the `disabled` attribute.

**`stall` is what makes a race deterministic.** Double-clicking against a 40 ms
local API reproduces nothing and then fails once a month in CI. Hold the response
for 1500 ms and the window is wide open every single run. Every case in family A
and family F stalls the endpoint first.

**`slowNetwork` is Chromium only.** On WebKit and Firefox projects, use `stall` on
the route instead, and say which project the case ran on.

## The config

```ts
use: {
  testIdAttribute: 'data-testid',
  trace: 'retain-on-failure',
  video: 'retain-on-failure',
  screenshot: 'only-on-failure',
}
```

The `shoot` fixture is on top of this, not instead of it: `screenshot:
'only-on-failure'` gives one picture of the end, and the abuse cases need the
before, the during and the after of a thing that took four steps to go wrong.

## Two kinds of screenshot

Keep these apart, because confusing them is how a suite becomes a suite nobody
trusts.

| | Evidence — `shoot('label')` | Assertion — `toHaveScreenshot()` |
| --- | --- | --- |
| What it does | Attaches a picture to the report | Compares against a committed baseline and fails on a difference |
| When it fails the test | Never | On any pixel outside the mask and the threshold |
| Use it for | Every step of every case — before, in flight, after | Layout, direction, the longest-content frame, "is this even the right component" |
| Volatile content | Doesn't matter | Masked, or the case is flaky forever |

Shoot generously; baseline narrowly. A baseline over a price feed or a map tile
fails every morning and teaches everyone to re-record baselines without looking,
which is worse than having none.

```ts
await expect(page.getByTestId('search-results-list')).toHaveScreenshot('results-rtl.png', {
  mask: [page.getByTestId('property-card-price'), page.getByTestId('search-map-canvas')],
  maxDiffPixelRatio: 0.01,
  animations: 'disabled',
})
```

Baselines are per project already, so an Arabic mobile picture is never compared
against an English desktop one.

## What a case looks like with all of it on

```ts
test('@abuse books once when the confirm button is double-clicked', async ({ page, watch, shoot }) => {
  await stall(page, '**/api/bookings', 1500)
  await page.goto('/booking/summary')
  await shoot('summary')

  const confirm = page.getByTestId('booking-summary-confirm')
  await spam(confirm, 3)
  await shoot('in-flight')

  await expect(page.getByTestId('booking-confirmation-reference')).toBeVisible()
  await shoot('confirmed')

  expectOneMutation(watch, 'POST /api/bookings')
  await expectSettled(page)
  await expectNoOverflow(page)

  await page.reload()
  await expect(page.getByTestId('booking-list-row')).toHaveCount(1)
})
```

Seven lines of assertion, five of them from the harness rather than from the
scenario. The reload at the end is case 120 — the one that separates a screen that
looked right from a server that is right.
