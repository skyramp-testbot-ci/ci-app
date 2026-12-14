import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page } from "@playwright/test";
import { appUrl, deleteItemsNamed, uniqueName, type Item } from "../support/items-api";

// The shopping list page: "shows each added item with the quantity the user entered, and the total sums the
// quantities". Other tests may change the list at the same time, so the expected total is worked out from the list
// the page loads after the add: every other item's quantity plus the 2 entered here.

const made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made.splice(0));
});

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function shoppingList(page: Page) {
  return {
    items: page.getByTestId("items"),
    row: (name: string) => page.getByTestId("items").getByRole("listitem").filter({ hasText: name }),
    total: page.getByTestId("total"),
    error: page.getByTestId("error"),
    name: page.getByLabel("Name"),
    quantity: page.getByLabel("Quantity"),
    add: page.getByRole("button", { name: "Add" }),
  };
}

async function openList(page: Page) {
  await page.goto(`${appUrl()}/`);
  // The list has loaded once the seeded Apple row is shown.
  await expect(shoppingList(page).row("Apple")).toBeVisible();
}

/** Adds an item through the form; returns the list the page loads after the add. */
async function addThroughForm(page: Page, name: string, qty: string): Promise<Item[]> {
  const ui = shoppingList(page);
  made.push(name);
  await ui.name.fill(name);
  await ui.quantity.fill(qty);
  const posted = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  const reloaded = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
  await ui.add.click();
  const post = await posted;
  checkRequestPayload(post.request().postDataJSON(), { name, qty: Number(qty) });
  expect(post.status()).toBe(201);
  return (await reloaded).json();
}

function othersTotal(items: Item[], name: string): number {
  return items.filter((item) => item.name !== name).reduce((sum, item) => sum + item.qty, 0);
}

test("shows the added item with the quantity entered", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const ui = shoppingList(page);
  const name = uniqueName("Milk");
  await openList(page);
  await addThroughForm(page, name, "2");
  await expect(ui.row(name)).toHaveText(new RegExp(`^${escapeRegExp(name)} × 2(?!\\d)`));
});

test("raises the total by the quantity entered", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const ui = shoppingList(page);
  const name = uniqueName("Milk");
  await openList(page);
  const after = await addThroughForm(page, name, "2");
  await expect(ui.total).toHaveText(`Total items: ${othersTotal(after, name) + 2}`);
});

test("clears the error line and resets the form after an add", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const ui = shoppingList(page);
  const name = uniqueName("Milk");
  await openList(page);
  await addThroughForm(page, name, "2");
  await expect(ui.row(name)).toBeVisible();
  await expect(ui.error).toHaveText("");
  await expect(ui.name).toHaveValue("");
  await expect(ui.quantity).toHaveValue("1");
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const ui = shoppingList(page);
  const name = uniqueName("Milk");
  let before = 0;

  await test.step("1. open the shopping list and note the total", async () => {
    await openList(page);
    await expect(ui.total).toHaveText(/^Total items: \d+$/);
    before = Number((await ui.total.textContent())!.replace("Total items: ", ""));
  });

  await test.step("2. add Milk with quantity 2 through the form", async () => {
    const after = await addThroughForm(page, name, "2");
    // Equals before + 2 when nothing else changed the list meanwhile.
    const expectedTotal = othersTotal(after, name) + 2;
    test.info().annotations.push({ type: "totals", description: `before ${before}, expected ${expectedTotal}` });
    await expect.soft(ui.row(name)).toHaveText(new RegExp(`^${escapeRegExp(name)} × 2(?!\\d)`));
    await expect.soft(ui.total).toHaveText(`Total items: ${expectedTotal}`);
    await expect.soft(ui.error).toHaveText("");
    await expect.soft(ui.name).toHaveValue("");
    await expect.soft(ui.quantity).toHaveValue("1");
  });

  await test.step("outcome: after a reload the list still shows the item with quantity 2", async () => {
    const reloaded = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await page.reload();
    const items: Item[] = await (await reloaded).json();
    await expect(ui.row(name)).toHaveText(new RegExp(`^${escapeRegExp(name)} × 2(?!\\d)`));
    await expect(ui.total).toHaveText(`Total items: ${othersTotal(items, name) + 2}`);
  });
});
