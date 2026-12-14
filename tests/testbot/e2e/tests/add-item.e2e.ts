// Made from the Skyramp walk draft of adding an item through the form (add_item.spec.ts), keeping its request check.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page, Response } from "@playwright/test";
import { appUrl, deleteItemsNamed, uniqueName, type Item } from "../support/shopping-list-api";

const pageUrl = () => appUrl();

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

const isItemsList = (r: Response) => r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items";

async function openList(page: Page): Promise<void> {
  const loaded = page.waitForResponse(isItemsList);
  await page.goto(`${pageUrl()}/`);
  await loaded;
}

/**
 * Adds an item through the form. Returns the list the page loaded after the add, which the page
 * renders the items and the total from.
 */
async function addThroughForm(page: Page, name: string, qty: number): Promise<Item[]> {
  await page.getByRole("textbox", { name: "Name" }).fill(name);
  await page.getByRole("spinbutton", { name: "Quantity" }).fill(String(qty));
  const posted = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/items");
  const reloaded = page.waitForResponse(async (r) => isItemsList(r) && ((await r.json()) as Item[]).some((i) => i.name === name));
  await page.getByTestId("add-form").getByRole("button", { name: "Add" }).click();
  checkRequestPayload((await posted).request().postDataJSON(), { name, qty });
  return (await (await reloaded).json()) as Item[];
}

/** The total the page should show: every other item as listed, plus the quantity this test added. */
function expectedTotal(list: Item[], name: string, qty: number): number {
  return list.filter((i) => i.name !== name).reduce((sum, i) => sum + i.qty, 0) + qty;
}

const itemRow = (page: Page, name: string) => page.getByTestId("items").getByRole("listitem").filter({ hasText: name });

test.describe("Add item form", () => {
  test("shows the added item with its quantity, Milk × 2, without a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    await openList(page);
    await addThroughForm(page, name, 2);
    await expect(itemRow(page, name)).toHaveText(new RegExp(`^${name} × 2(?!\\d)`));
  });

  test("raises Total items by the quantity added", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    await openList(page);
    const list = await addThroughForm(page, name, 2);
    await expect(page.getByTestId("total")).toHaveText(`Total items: ${expectedTotal(list, name, 2)}`);
  });

  test("user adds an item with a quantity to the shopping list", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    created.push(name);
    const total = page.getByTestId("total");

    await test.step("1. open the shopping list and note the total", async () => {
      await openList(page);
      await expect.soft(page.getByTestId("items").getByRole("listitem").filter({ hasText: /^Apple × 3/ })).toHaveCount(1);
      await expect.soft(total).toHaveText(/^Total items: \d+$/);
    });

    await test.step("2. type the name and the quantity", async () => {
      await page.getByRole("textbox", { name: "Name" }).fill(name);
      await page.getByRole("spinbutton", { name: "Quantity" }).fill("2");
      await expect.soft(page.getByRole("textbox", { name: "Name" })).toHaveValue(name);
      await expect.soft(page.getByRole("spinbutton", { name: "Quantity" })).toHaveValue("2");
    });

    await test.step("3. click Add and see the item and the new total", async () => {
      const list = await addThroughForm(page, name, 2);
      await expect.soft(itemRow(page, name)).toHaveText(new RegExp(`^${name} × 2(?!\\d)`));
      await expect.soft(page.getByTestId("error")).toHaveText("");
      await expect.soft(total).toHaveText(`Total items: ${expectedTotal(list, name, 2)}`);
      await openList(page);
      await expect.soft(itemRow(page, name), "after a reload").toHaveText(new RegExp(`^${name} × 2(?!\\d)`));
    });
  });
});
