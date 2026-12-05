import { expect, test, type Page } from "@playwright/test"

async function say(page: Page, text: string) {
  const before = await page.locator('[data-testid="sim-thread"] [data-role="ai"]').count()
  await page.getByLabel("Message Hollis & Vane").fill(text)
  await page.getByRole("button", { name: "Send" }).click()
  await expect(page.locator('[data-testid="sim-thread"] [data-role="ai"]')).toHaveCount(before + 1)
  return page.locator('[data-testid="sim-thread"] [data-role="ai"]').last()
}

test("landing renders, is indexable and credits Boolean Works", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your WhatsApp, answered in seconds")
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
  await expect(page.getByText("Baton is a Boolean Works product")).toBeVisible()
  await expect(page.getByText("Hollis & Vane is a sample business")).toBeVisible()
})

test("simulator answers prices with source chips and books a slot", async ({ page }) => {
  await page.goto("/")
  const price = await say(page, "How much is balayage?")
  await expect(price).toContainText("£185")
  await expect(page.getByTestId("source-chip").filter({ hasText: "Balayage" }).first()).toBeVisible()

  const offer = await say(page, "Can I book a men's cut?")
  await expect(offer).toContainText("Reply with a number")
  await say(page, "1")
  const booked = await say(page, "Sam")
  await expect(booked).toContainText("You're booked, Sam")
  const ref = (await booked.innerText()).match(/HV-[A-Z0-9]{4}/)?.[0]
  expect(ref).toBeTruthy()
  await expect(page.getByTestId("source-chip").filter({ hasText: "Booked" })).toBeVisible()

  // The chat and booking show up in the app.
  await page.getByRole("link", { name: "See this chat in the inbox" }).click()
  await expect(page.getByTestId("conversation-list")).toContainText("You (website demo)")
  await page.goto("/app/bookings")
  await expect(page.getByTestId("booking-row").filter({ hasText: ref! })).toHaveCount(1)
})

test("medical message hands off to a person with the animation", async ({ page }) => {
  await page.goto("/")
  await say(page, "My scalp is itchy and red after my colour")
  await expect(page.getByTestId("handoff-moment")).toContainText("Handed to Jo")
  await page.goto("/app?c=c-demo")
  await expect(page.getByText("Needs a person.").first()).toBeVisible()
})

test("inbox: switch a chat between Baton and a person and reply", async ({ page }) => {
  await page.goto("/app?c=c-dan")
  await expect(page.getByTestId("thread")).toContainText("kids' cut")
  await page.getByRole("button", { name: "Take over" }).click()
  await page.getByLabel("Reply as Jo").fill("Hi Dan, Ines can do 9am, shall I book it?")
  await page.getByRole("button", { name: "Send reply" }).click()
  await expect(page.getByTestId("thread")).toContainText("Ines can do 9am")
  await page.getByTestId("mode-switch").click()
  await expect(page.getByTestId("thread").getByText("Baton is back on this chat")).toBeVisible()
})

test("knowledge edits change the assistant's answers", async ({ page }) => {
  await page.goto("/app/knowledge")
  await page.getByTestId("price-svc-mens-cut").fill("42")
  await page.getByTestId("save-knowledge").click()
  await page.goto("/")
  const reply = await say(page, "How much is a men's cut?")
  await expect(reply).toContainText("£42")
})

test("escalation tester and analytics label", async ({ page }) => {
  await page.goto("/app/escalation")
  await page.getByLabel("Test message").fill("I want a refund")
  await expect(page.getByTestId("rule-test-result")).toContainText("Complaints and refunds")
  await page.goto("/app/analytics")
  await expect(page.getByTestId("sample-data-label")).toContainText("Sample data")
})

test("APIs: chat validates input, WhatsApp webhook is safe without keys", async ({ request }) => {
  expect((await request.post("/api/chat", { data: {} })).status()).toBe(422)
  const ok = await request.post("/api/chat", { data: { messages: [{ role: "user", text: "Do you have parking?" }] } })
  expect(ok.ok()).toBeTruthy()
  const j = await ok.json()
  expect(j.sources.map((s: { id: string }) => s.id)).toContain("faq-parking")
  const status = await (await request.get("/api/status")).json()
  const verify = await request.get("/api/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=123")
  expect([403, 503]).toContain(verify.status())
  if (!status.whatsapp) {
    const post = await request.post("/api/whatsapp", { data: { entry: [] } })
    expect((await post.json()).mode).toBe("demo")
  }
})
