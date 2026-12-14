import { test, expect, type Page, type Response } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { deleteItemsNamed, requiredUrl, uniqueName, type Item } from "../support/shopping-list-api";

const uiUrl = requiredUrl("SKYRAMP_TEST_SERVICE_URL_UI");
const apiUrl = requiredUrl("SKYRAMP_TEST_BASE_URL");

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The row's text is "<name> × <qty>" followed by its Remove button. */
const rowText = (name: string, qty: number) => new RegExp(`^${escapeRegExp(name)} × ${qty}(?!\\d)`);
const sumQty = (items: Item[]) => items.reduce((sum, item) => sum + item.qty, 0);
const isListLoad = (response: Response) =>
  response.request().method() === "GET" && new URL(response.url()).pathname === "/api/items";

const totalOf = (page: Page) => page.getByTestId("total");
const rowOf = (page: Page, name: string) =>
  page.getByTestId("items").getByRole("listitem").filter({ hasText: name });

/** Opens the list; returns the shown total and the items the page rendered it from. */
async function openList(page: Page): Promise<{ shown: number; items: Item[] }> {
  const loaded = page.waitForResponse(isListLoad);
  await page.goto(`${uiUrl}/`);
  const items = (await (await loaded).json()) as Item[];
  await expect(totalOf(page)).toHaveText(`Total items: ${sumQty(items)}`);
  const shown = Number(/Total items: (\d+)/.exec((await totalOf(page).textContent()) ?? "")?.[1]);
  return { shown, items };
}

/** Fills the form and clicks Add; checks the POST carries the qty entered; returns the list the page reloads. */
async function addThroughForm(page: Page, name: string, qty: number): Promise<Item[]> {
  await page.getByRole("textbox", { name: "Name" }).fill(name);
  await page.getByRole("spinbutton", { name: "Quantity" }).fill(String(qty));
  const posted = page.waitForResponse(
    (r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/items",
  );
  const reloaded = page.waitForResponse(isListLoad);
  await page.getByRole("button", { name: "Add" }).click();
  const response = await posted;
  checkRequestPayload(response.request().postDataJSON(), { name, qty });
  expect(response.status()).toBe(201);
  return (await (await reloaded).json()) as Item[];
}

/**
 * Other tests may add or remove items at the same time; their net change between the two loads is
 * added to the expectation so only this test's item is judged.
 */
function othersChange(before: Item[], after: Item[], name: string): number {
  return sumQty(after.filter((item) => item.name !== name)) - sumQty(before);
}

test.describe("adding an item through the form", () => {
  const made: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, apiUrl, made.splice(0));
  });

  test("an item added with quantity 3 is listed as 'name × 3' without a reload", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    made.push(name);
    await openList(page);
    await addThroughForm(page, name, 3);
    await expect(rowOf(page, name)).toHaveCount(1);
    await expect(rowOf(page, name)).toHaveText(rowText(name, 3));
  });

  test("the total rises by the quantity of the added item", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    made.push(name);
    const { shown, items: before } = await openList(page);
    const after = await addThroughForm(page, name, 3);
    await expect(totalOf(page)).toHaveText(`Total items: ${shown + 3 + othersChange(before, after, name)}`);
  });

  test("add an item with a quantity to the shopping list", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    made.push(name);
    let shown = 0;
    let before: Item[] = [];
    let after: Item[] = [];

    await test.step("1. open the shopping list and note the total", async () => {
      ({ shown, items: before } = await openList(page));
      await expect.soft(totalOf(page)).toHaveText(/^Total items: \d+$/);
      await expect.soft(page.getByTestId("items").getByRole("listitem")).toHaveCount(before.length);
    });

    await test.step("2. type the name and quantity 3, then click Add", async () => {
      after = await addThroughForm(page, name, 3);
      await expect.soft(rowOf(page, name)).toHaveText(rowText(name, 3));
      await expect.soft(totalOf(page)).toHaveText(`Total items: ${shown + 3 + othersChange(before, after, name)}`);
      await expect.soft(page.getByTestId("error")).toHaveText("");
    });
  });
});
