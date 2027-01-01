import { test, expect } from "@playwright/test";
test("report, move, persist and review", async ({ page: p }) => {
  await p.goto("/");
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  await click("Report bug");
  await p.getByLabel("Describe the issue").fill("Order failure");
  await click("Generate report");
  await expect(p.getByRole("textbox", { name: "Title" })).toHaveValue(
    "Order failure",
  );
  await click("Save ticket");
  await click("Kanban board");
  await p
    .getByRole("button", { name: /Order failure/ })
    .dragTo(p.locator("article").last(), { targetPosition: { x: 40, y: 20 } });
  await p.locator("article").last().getByText("Order failure").waitFor();
  await p.reload();
  await click("Order failure");
  await expect(p.getByText(/status → Resolved/)).toBeVisible();
  await click("Close");
  await p.getByRole("combobox", { name: "Demo role" }).click();
  await p.getByRole("option", { name: "Developer", exact: true }).click();
  await expect(p.getByText("Report bug")).toHaveCount(0);
});
test("regression and release", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Regression", { exact: true }).click();
  await p.getByText("New suite").click();
  await p.getByPlaceholder("Feature requirements").fill("Save a cart");
  await p.getByText("Generate test cases").click();
  await p.getByPlaceholder("title", { exact: true }).first().waitFor();
  await p.getByText("Save suite").click();
  await p.getByRole("combobox", { name: "Verify Save a cart" }).click();
  await p.getByRole("option", { name: "Passed", exact: true }).click();
  await expect(p.getByText(/Save a cart · 1\/2/)).toBeVisible();
  await p.getByText("Release readiness").click();
  await expect(p.getByText(/8 of 14 executed/)).toBeVisible();
});
test("download reports", async ({ page: p }) => {
  await p.goto("/");
  for (const format of ["PDF", "Excel"]) {
    await p.getByText("Export", { exact: true }).click();
    const download = p.waitForEvent("download");
    await p.getByText(format, { exact: true }).click();
    expect(await (await download).failure()).toBeNull();
  }
});
import { pathToFileURL } from "node:url";
test("standalone React demo without a server", async ({ page }) => {
  await page.goto(pathToFileURL("dist/index.html").href);
  await expect(page.getByText("Defect trends")).toBeVisible();
  await page.getByRole("combobox", { name: "Period" }).click();
  await page.getByRole("option", { name: "7 days", exact: true }).click();
  await page.getByText("Report bug", { exact: true }).click();
  await page.getByLabel("Describe the issue").fill("Cart is empty");
  await page.getByText("Generate report").click();
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue(
    "Cart is empty",
  );
  await page.getByText("Save ticket").click();
  await expect(page.getByText("Cart is empty", { exact: true })).toBeVisible();
});
test("theme persists, menu navigation and rounded ticket", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByLabel("Switch to dark mode").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("select")).toHaveCount(0);
  await page.getByText("Checkout freezes after payment").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveCSS("border-radius", "26px");
  const field = page.getByRole("combobox", { name: "Severity", exact: true });
  await field.click();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(field).toHaveText("Low");
  await field.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await page.getByRole("combobox", { name: "Status" }).click();
  await page.getByRole("option", { name: "In review" }).click();
  await page.getByText("Save ticket").click();
  await expect(
    page.getByRole("row").filter({ hasText: "Checkout freezes" }),
  ).toContainText("In review");
  await page.getByLabel("Switch to light mode").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
for (const viewport of [
  { width: 1366, height: 768 },
  { width: 390, height: 820 },
  { width: 667, height: 375 },
]) {
  test(
    "Kanban dialog contains scrolling and menus at " + viewport.width,
    async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(pathToFileURL("dist/index.html").href);
      await page.getByRole("button", { name: "Kanban board" }).click();
      await page.getByText("Checkout freezes after payment").click();
      const dialog = page.getByRole("dialog");
      const bounds = (await dialog.boundingBox())!;
      const body = dialog.locator(".dialog-content");
      const box = (await body.boundingBox())!;
      expect(box.x + box.width).toBeLessThan(bounds.x + bounds.width - 8);
      expect(box.y + box.height).toBeLessThan(bounds.y + bounds.height - 12);
      for (const name of ["Status", "Severity", "Priority", "Assignee"]) {
        const field = dialog.getByRole("combobox", { name, exact: true });
        await field.click();
        const list = dialog.getByRole("listbox");
        await expect(list).toBeVisible();
        const menu = (await list.boundingBox())!;
        expect(menu.x).toBeGreaterThanOrEqual(box.x);
        expect(menu.y).toBeGreaterThanOrEqual(box.y);
        expect(menu.x + menu.width).toBeLessThanOrEqual(box.x + box.width);
        expect(menu.y + menu.height).toBeLessThanOrEqual(box.y + box.height);
        await page.keyboard.press("Escape");
      }
      await expect(dialog).toBeVisible();
    },
  );
}
