import { expect, test } from "@playwright/test"

test("mobile chat in the app opens a thread and goes back", async ({ page }) => {
  await page.goto("/app")
  await page.getByTestId("conversation-list").getByText("Priya Shah").click()
  await expect(page.getByTestId("thread")).toContainText("balayage")
  await expect(page.getByTestId("source-chip").first()).toBeVisible()
  await page.getByRole("button", { name: "Back to conversations" }).click()
  await expect(page.getByTestId("conversation-list")).toBeVisible()
})

test("no horizontal scroll at 390px", async ({ page }) => {
  for (const p of ["/", "/app", "/app?c=c-priya", "/app/knowledge", "/app/bookings", "/app/escalation", "/app/analytics"]) {
    await page.goto(p)
    await page.waitForLoadState("networkidle")
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, p).toBeLessThanOrEqual(0)
  }
})
