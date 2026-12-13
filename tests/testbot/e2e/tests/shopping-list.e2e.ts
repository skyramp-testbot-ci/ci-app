import { test, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { apiUrl, pagesUrl } from "../support/app-urls";

const itemName = `Milk ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

const totalOf = (text: string | null): number => Number(/^Total items: (\d+)$/.exec(text ?? "")?.[1] ?? NaN);

function locate(page: Page) {
  const items = page.getByTestId("items");
  return {
    heading: page.getByRole("heading", { level: 1 }),
    total: page.getByTestId("total"),
    error: page.getByTestId("error"),
    rows: items.getByRole("listitem"),
    apple: items.getByRole("listitem").filter({ hasText: /^Apple × 3/ }),
    milk: items.getByRole("listitem").filter({ hasText: itemName }),
    name: page.getByRole("textbox", { name: "Name" }),
    qty: page.getByRole("spinbutton", { name: "Quantity" }),
    add: page.getByRole("button", { name: "Add" }),
  };
}

test.afterEach(async ({ request }) => {
  const items: { id: number; name: string }[] = await (await request.get(`${apiUrl()}/api/items`)).json();
  for (const item of items.filter((i) => i.name === itemName)) {
    await request.delete(`${apiUrl()}/api/items/${item.id}`);
  }
});

test("open my shopping list and add an item", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const ui = locate(page);
  let totalBefore = NaN;

  await test.step("1. open the shopping list at /", async () => {
    await page.goto(`${pagesUrl()}/`);
    await expect.soft(ui.heading).toHaveCount(1);
    await expect.soft(ui.heading).toHaveText("My shopping list");
    await expect(ui.apple).toHaveCount(1);
    await expect.soft(ui.apple).toHaveText("Apple × 3Remove");
    await expect.soft(ui.apple.getByRole("button", { name: "Remove" })).toBeVisible();
    await expect(ui.total).toHaveText(/^Total items: \d+$/);
    totalBefore = totalOf(await ui.total.textContent());
    // A fresh app holds only Apple × 3.
    expect.soft(totalBefore).toBeGreaterThanOrEqual(3);
  });

  await test.step("2. add Milk with quantity 2", async () => {
    await ui.name.fill(itemName);
    await ui.qty.fill("2");
    const posted = page.waitForRequest((r) => r.method() === "POST" && new URL(r.url()).pathname === "/api/items");
    await ui.add.click();
    expect.soft((await posted).postDataJSON()).toEqual({ name: itemName, qty: 2 });
    await expect.soft(ui.milk).toHaveText(`${itemName} × 2Remove`);
    await expect.soft(ui.milk.getByRole("button", { name: "Remove" })).toBeVisible();
    await expect.soft(ui.total).toHaveText(`Total items: ${totalBefore + 2}`);
    await expect.soft(ui.error).toHaveText("");
    await expect.soft(ui.name).toHaveValue("");
    await expect.soft(ui.qty).toHaveValue("1");
  });

  await test.step("3. reload the page", async () => {
    await page.goto(`${pagesUrl()}/`);
    await expect.soft(ui.heading).toHaveCount(1);
    await expect.soft(ui.heading).toHaveText("My shopping list");
    await expect.soft(ui.apple).toHaveText("Apple × 3Remove");
    await expect.soft(ui.milk).toHaveText(`${itemName} × 2Remove`);
    await expect.soft(ui.milk.getByRole("button", { name: "Remove" })).toBeVisible();
    // Apple comes before the newly added item.
    const texts = await ui.rows.allInnerTexts();
    const appleAt = texts.findIndex((t) => t.startsWith("Apple × 3"));
    const milkAt = texts.findIndex((t) => t.startsWith(`${itemName} × 2`));
    expect.soft(appleAt).toBeGreaterThanOrEqual(0);
    expect.soft(milkAt).toBeGreaterThan(appleAt);
    await expect.soft(ui.total).toHaveText(`Total items: ${totalBefore + 2}`);
    await expect.soft(ui.error).toHaveText("");
  });
});
