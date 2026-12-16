import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { deleteItemsNamed, requiredUrl, uniqueName } from "../support/shopping-list-api";

// Adding an item on the shopping list page must show it with the quantity entered and add that quantity to the total.
const pageUrl = requiredUrl();
const apiUrl = requiredUrl();

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function shoppingList(page: Page) {
  const items = page.getByTestId("items");
  return {
    total: page.getByTestId("total"),
    items,
    error: page.getByTestId("error"),
    name: page.getByRole("textbox", { name: "Name" }),
    quantity: page.getByRole("spinbutton", { name: "Quantity" }),
    add: page.getByRole("button", { name: "Add" }),
    row: (text: string) => items.getByRole("listitem").filter({ hasText: text }),
  };
}

/** The number in "Total items: N", once the page has loaded the list. */
async function readTotal(page: Page): Promise<number> {
  const total = shoppingList(page).total;
  await expect(total).toHaveText(/^Total items: \d+$/);
  return Number(((await total.textContent()) ?? "").replace("Total items: ", ""));
}

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, apiUrl, created.splice(0));
});

test("adding an item with quantity 2 shows it as name × 2 and adds 2 to the total, without a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const ui = shoppingList(page);
  const name = uniqueName("Milk-ui");
  created.push(name);

  await page.goto(`${pageUrl}/`);
  const before = await readTotal(page);
  let reloaded = false;
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) reloaded = true;
  });

  await ui.name.fill(name);
  await ui.quantity.fill("2");
  const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  await ui.add.click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });

  await expect(ui.row(name)).toHaveCount(1);
  await expect.soft(ui.row(name)).toHaveText(new RegExp(`^${escapeRegExp(name)} × 2`));
  await expect.soft(ui.total).toHaveText(`Total items: ${before + 2}`);
  expect(reloaded).toBe(false);
});

test("user adds an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const ui = shoppingList(page);
  const name = uniqueName("Milk-ui");
  created.push(name);
  let before = 0;

  await test.step("1. opens the shopping list and notes the total", async () => {
    await page.goto(`${pageUrl}/`);
    before = await readTotal(page);
    await expect.soft(ui.row("Apple × 3")).toHaveCount(1);
  });

  await test.step("2. types the name and quantity 2, clicks Add, and sees the row and the new total", async () => {
    await ui.name.fill(name);
    await ui.quantity.fill("2");
    const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
    await ui.add.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: 2 });
    expect.soft(response.status()).toBe(201);

    await expect(ui.row(name)).toHaveCount(1);
    await expect.soft(ui.row(name)).toHaveText(new RegExp(`^${escapeRegExp(name)} × 2`));
    await expect.soft(ui.error).toHaveText("");
    await expect.soft(ui.total).toHaveText(`Total items: ${before + 2}`);
  });
});
