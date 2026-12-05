/**
 * Screenshots, walkthrough video and cover images.
 *   BASE_URL=https://baton-ai-whatsapp-assistant.vercel.app pnpm shots
 * Defaults to http://localhost:3200.
 */
import { chromium, type Browser, type Page } from "@playwright/test"
import { mkdir, readdir, rename, rm, copyFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { execFileSync } from "node:child_process"

const BASE = process.env.BASE_URL ?? "http://localhost:3200"
const ROOT = process.cwd()
const OUT = path.join(ROOT, "screenshots")
const UPWORK = path.join(ROOT, "upwork")
const HIDE = `section[aria-label*="Notifications"], [data-slot="toast-region"], nextjs-portal { display: none !important; } * { caret-color: transparent !important; }`

async function go(page: Page, url: string) {
  for (let i = 1; ; i++) {
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 })
      return
    } catch (e) {
      if (i >= 3) throw e
      console.log(`  … retrying ${url}`)
    }
  }
}

async function prep(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 60_000 }).catch(() => {})
  await page.addStyleTag({ content: HIDE })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
}

const shot = async (page: Page, name: string, fullPage = false) => {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage })
  console.log("  ✓", name)
}

async function say(page: Page, text: string, slow = false) {
  const n = await page.locator('[data-testid="sim-thread"] [data-role="ai"]').count()
  const input = page.getByLabel("Message Hollis & Vane")
  if (slow) await input.pressSequentially(text, { delay: 35 })
  else await input.fill(text)
  await page.getByRole("button", { name: "Send" }).click()
  await page.locator('[data-testid="sim-thread"] [data-role="ai"]').nth(n).waitFor()
}

async function desktop(browser: Browser) {
  console.log("desktop")
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" })
  const page = await ctx.newPage()
  await go(page, BASE + "/")
  await prep(page)
  await shot(page, "desktop-landing-empty")
  await say(page, "How much is balayage?")
  await say(page, "Can I book a men's cut on Saturday?")
  await page.waitForTimeout(500)
  await shot(page, "desktop-landing")
  await page.evaluate(() => window.scrollTo(0, 0))
  await shot(page, "desktop-landing-full", true)

  for (const [name, url] of [
    ["desktop-inbox", "/app?c=c-priya"],
    ["desktop-handoff", "/app?c=c-aisha"],
    ["desktop-knowledge", "/app/knowledge"],
    ["desktop-bookings", "/app/bookings"],
    ["desktop-escalation", "/app/escalation"],
    ["desktop-analytics", "/app/analytics"],
  ] as const) {
    await go(page, BASE + url)
    await prep(page)
    await shot(page, name)
  }
  // Detail crop for Dribbble: the Priya thread with its source chips.
  await go(page, BASE + "/app?c=c-priya")
  await prep(page)
  await page.getByTestId("thread").screenshot({ path: path.join(OUT, "detail-thread.png") })
  await ctx.close()
}

async function mobile(browser: Browser) {
  console.log("mobile")
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  })
  const page = await ctx.newPage()
  await go(page, BASE + "/")
  await prep(page)
  await shot(page, "mobile-landing")
  await page.locator("#try").scrollIntoViewIfNeeded()
  await say(page, "How much is balayage?")
  await say(page, "Can I book a men's cut on Saturday?")
  await page.locator("#try").evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70))
  await page.waitForTimeout(500)
  await shot(page, "mobile-simulator")
  await say(page, "My scalp is itchy after my colour")
  await page.waitForTimeout(1400)
  await shot(page, "mobile-handoff")

  for (const [name, url] of [
    ["mobile-inbox", "/app"],
    ["mobile-chat", "/app?c=c-priya"],
    ["mobile-knowledge", "/app/knowledge"],
  ] as const) {
    await go(page, BASE + url)
    await prep(page)
    if (name === "mobile-chat") await page.getByTestId("thread").evaluate((el) => (el.scrollTop = el.scrollHeight))
    await shot(page, name)
  }
  await ctx.close()
}

async function video(browser: Browser) {
  console.log("video")
  const dir = path.join(OUT, "_video")
  await rm(dir, { recursive: true, force: true })
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, recordVideo: { dir, size: { width: 780, height: 1688 } } })
  const page = await ctx.newPage()
  const pause = (ms: number) => page.waitForTimeout(ms)
  await go(page, BASE + "/")
  await page.addStyleTag({ content: HIDE })
  await pause(1800)
  await page.locator("#try").evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: "smooth" }))
  await pause(1500)
  await page.getByRole("button", { name: "How much is balayage?" }).click()
  await page.locator('[data-testid="sim-thread"] [data-role="ai"]').first().waitFor()
  await pause(2600)
  await say(page, "Can I book a men's cut on Saturday?", true)
  await pause(2600)
  await say(page, "1", true)
  await pause(1200)
  await say(page, "Sam", true)
  await pause(2800)
  await say(page, "Actually my scalp is itchy after my colour", true)
  await pause(3200)
  await page.getByRole("link", { name: "See this chat in the inbox" }).click()
  await page.waitForURL(/\/app/)
  await pause(1200)
  await page.getByTestId("conversation-list").getByText("You (website demo)").click()
  await pause(3500)
  await ctx.close()
  const file = (await readdir(dir)).find((f) => f.endsWith(".webm"))
  if (file) await rename(path.join(dir, file), path.join(OUT, "walkthrough.webm"))
  await rm(dir, { recursive: true, force: true })
  console.log("  ✓ walkthrough.webm")
  try {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(OUT, "walkthrough.webm"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", path.join(OUT, "walkthrough.mp4")])
    console.log("  ✓ walkthrough.mp4")
  } catch {
    console.log("  - ffmpeg not found, skipped walkthrough.mp4")
  }
}

async function compose(browser: Browser) {
  console.log("compose")
  const html = pathToFileURL(path.join(ROOT, "scripts", "cover.html")).href
  const jobs: { mode: string; out: string; w: number; h: number; q?: Record<string, string> }[] = [
    { mode: "cover", out: path.join(OUT, "cover.png"), w: 1600, h: 1200 },
    { mode: "fiverr", out: path.join(OUT, "fiverr.png"), w: 1280, h: 769 },
    { mode: "dribbble", out: path.join(OUT, "dribbble.png"), w: 1600, h: 1200 },
    { mode: "og", out: path.join(ROOT, "public", "og.png"), w: 1200, h: 630 },
    { mode: "frame", out: path.join(UPWORK, "02-live-simulator.png"), w: 1600, h: 1200, q: { shot: "desktop-landing", title: "Customers chat, Baton books", sub: "The landing page hero is a live phone: ask a price, pick a time, get booked." } },
    { mode: "frame", out: path.join(UPWORK, "03-shared-inbox.png"), w: 1600, h: 1200, q: { shot: "desktop-inbox", title: "Every answer shows its source", sub: "Shared inbox with source chips, a per-chat AI/person switch and the booking it made." } },
    { mode: "frame", out: path.join(UPWORK, "04-human-handoff.png"), w: 1600, h: 1200, q: { shot: "desktop-handoff", title: "Hands off when it should", sub: "Complaints, refunds and anything medical go straight to a person, flagged in amber." } },
    { mode: "phones", out: path.join(UPWORK, "05-mobile.png"), w: 1600, h: 1200, q: { shots: "mobile-simulator,mobile-chat,mobile-handoff", title: "Built for the phone", sub: "Live simulator, the team inbox and the hand-off moment at 390px." } },
    { mode: "frame", out: path.join(UPWORK, "06-knowledge-base.png"), w: 1600, h: 1200, q: { shot: "desktop-knowledge", title: "The owner controls what it says", sub: "Services, prices, hours, FAQ, tone and languages. Every item becomes a citation." } },
  ]
  for (const j of jobs) {
    const ctx = await browser.newContext({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    await page.goto(`${html}?${new URLSearchParams({ mode: j.mode, ...(j.q ?? {}) })}`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => [...document.images].every((i) => i.complete))
    await page.waitForTimeout(300)
    await page.screenshot({ path: j.out })
    await ctx.close()
    console.log("  ✓", path.relative(ROOT, j.out))
  }
  await copyFile(path.join(OUT, "cover.png"), path.join(UPWORK, "01-cover.png"))
}

async function main() {
  const only = process.argv[2]
  const browser = await chromium.launch()
  await mkdir(OUT, { recursive: true })
  await mkdir(UPWORK, { recursive: true })
  if (!only || only === "screens") {
    await desktop(browser)
    await mobile(browser)
  }
  if (!only || only === "video") await video(browser)
  if (!only || only === "compose") await compose(browser)
  await browser.close()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
