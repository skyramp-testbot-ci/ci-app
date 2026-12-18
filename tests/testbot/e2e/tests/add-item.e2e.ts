import { test, expect, type Page } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { apiBaseUrl, uiBaseUrl } from "../support/app-env";

// Each test adds one item under a name unique to it, finds it by that name, and removes it when it ends.
let itemName = "";

test.beforeEach(() => {
  itemName = `Milk e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
});

test.afterEach(async ({ request }) => {
  const items = (await (await request.get(`${apiBaseUrl()}/api/items`)).json()) as { id: number; name: string }[];
  for (const item of items.filter((entry) => entry.name === itemName)) {
    await request.delete(`${apiBaseUrl()}/api/items/${item.id}`);
  }
});

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The shopping list page at /. */
class ShoppingListPage {
  readonly list;
  readonly total;
  readonly error;
  readonly nameInput;
  readonly quantityInput;
  readonly addButton;

  constructor(readonly page: Page) {
    this.list = page.getByTestId("items");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.nameInput = page.getByRole("textbox", { name: "Name" });
    this.quantityInput = page.getByRole("spinbutton", { name: "Quantity" });
    this.addButton = page.getByRole("button", { name: "Add" });
  }

  row(name: string) {
    return this.list.getByRole("listitem").filter({ hasText: name });
  }

  async open() {
    await this.page.goto(`${uiBaseUrl()}/`);
    await expect(this.list).toContainText("Apple × 3");
  }

  /** Adds an item through the form; checks the request the page sends and returns the response status. */
  async add(name: string, quantity: string) {
    await this.nameInput.fill(name);
    await this.quantityInput.fill(quantity);
    const responsePromise = this.page.waitForResponse(
      (response) => response.url().endsWith("/api/items") && response.request().method() === "POST",
    );
    await this.addButton.click();
    const response = await responsePromise;
    checkRequestPayload(response.request().postDataJSON(), { name, qty: Number(quantity) });
    return response.status();
  }

  /** The number on the total line minus the quantities of the listed rows other than `name`'s. */
  async totalBeyondOtherRows(name: string) {
    const totalText = (await this.total.textContent()) ?? "";
    const match = totalText.match(/^Total items: (\d+)$/);
    if (!match) return `unexpected total line "${totalText}"`;
    const rows = await this.list.getByRole("listitem").allTextContents();
    const others = rows
      .filter((text) => !text.startsWith(`${name} × `))
      .reduce((sum, text) => sum + Number(text.match(/× (\d+)Remove$/)?.[1] ?? NaN), 0);
    return Number(match[1]) - others;
  }
}

/** The row reads exactly "<name> × <qty>" followed by its Remove button. */
async function expectRow(list: ShoppingListPage, name: string, qty: number) {
  const row = list.row(name);
  await expect.soft(row).toHaveText(new RegExp(`^${escapeRegExp(name)} × ${qty}Remove$`));
  await expect.soft(row.getByRole("button", { name: "Remove" })).toBeVisible();
}

/** The total counts `qty` for the item, on top of every other listed row. */
async function expectTotalCounts(list: ShoppingListPage, name: string, qty: number) {
  await expect.soft.poll(() => list.totalBeyondOtherRows(name)).toBe(qty);
}

test("a user adds Milk with quantity 2 and sees it, with the total counting 2, before and after a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);

  await test.step("1. opens the shopping list and sees the starting total", async () => {
    await list.open();
    await expect(list.total).toHaveText(/^Total items: \d+$/);
    // The total N equals the sum of the listed quantities (3 on a fresh app with only Apple × 3).
    await expect.poll(() => list.totalBeyondOtherRows(itemName)).toBe(0);
  });

  await test.step("2. types Milk and quantity 2 and clicks Add", async () => {
    expect(await list.add(itemName, "2")).toBe(201);
    await expect(list.row(itemName)).toHaveCount(1);
    await expectRow(list, itemName, 2);
    await expectTotalCounts(list, itemName, 2);
    await expect.soft(list.error).toHaveText("");
  });

  await test.step("3. reloads the page", async () => {
    await page.reload();
    await expect(list.list).toContainText(itemName);
    await expectRow(list, itemName, 2);
    await expectTotalCounts(list, itemName, 2);
  });
});

test("after adding Milk with quantity 2 the list shows Milk × 2 without a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  await list.open();

  expect(await list.add(itemName, "2")).toBe(201);
  await expect(list.row(itemName)).toHaveCount(1);
  await expectRow(list, itemName, 2);
  await expect.soft(list.error).toHaveText("");
});

test("the total grows by exactly the quantity 2 entered", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  await list.open();
  // Before adding, the total equals the listed quantities ("Total items: 3" on a fresh app).
  await expect.poll(() => list.totalBeyondOtherRows(itemName)).toBe(0);

  expect(await list.add(itemName, "2")).toBe(201);
  await expect(list.row(itemName)).toHaveCount(1);
  // After adding, it is 2 more than those other rows ("Total items: 5" on a fresh app).
  await expect.poll(() => list.totalBeyondOtherRows(itemName)).toBe(2);
});

test("after a reload the added item still shows quantity 2 and the total counts it", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  await list.open();
  expect(await list.add(itemName, "2")).toBe(201);
  await expect(list.row(itemName)).toHaveCount(1);

  await page.reload();
  await expect(list.list).toContainText(itemName);
  await expectRow(list, itemName, 2);
  await expectTotalCounts(list, itemName, 2);
});
