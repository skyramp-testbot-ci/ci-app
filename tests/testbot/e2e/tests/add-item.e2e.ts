import { test, expect, newSkyrampPlaywrightPage, checkRequestPayload } from "@skyramp/skyramp";
import type { Page, APIRequestContext } from "@playwright/test";
import { deleteItems, listItems, uiUrl } from "../support/items-api";

const pageTimeout = 15000;

function totalOf(text: string | null): number {
  const match = /^Total items: (\d+)$/.exec((text ?? "").trim());
  if (!match) throw new Error(`total line reads "${text}"`);
  return Number(match[1]);
}

async function removeByName(request: APIRequestContext, name: string) {
  const items = await listItems(request);
  await deleteItems(request, items.filter((item) => item.name === name).map((item) => item.id));
}

async function addThroughForm(page: Page, name: string, qty: number) {
  await page.getByRole("textbox", { name: "Name" }).fill(name);
  await page.getByRole("spinbutton", { name: "Quantity" }).fill(String(qty));
  const responsePromise = page.waitForResponse(
    (response) => response.url().endsWith("/api/items") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Add" }).click();
  const response = await responsePromise;
  checkRequestPayload(response.request().postDataJSON(), { name, qty });
  return response;
}

test.describe("add an item through the page", () => {
  let name = "";

  test.beforeEach(({}, testInfo) => {
    name = `Milk ${Date.now()}-${testInfo.workerIndex}`;
  });

  test.afterEach(async ({ request }) => {
    await removeByName(request, name);
  });

  test("adding with Quantity 3 lists the item as name × 3 and the total counts 3", async ({ page }) => {
    page.setDefaultTimeout(pageTimeout);
    page = newSkyrampPlaywrightPage(page);
    await page.goto(`${uiUrl()}/`);
    const total = page.getByTestId("total");
    await expect(total).toHaveText(/^Total items: \d+$/);
    const before = totalOf(await total.textContent());

    await addThroughForm(page, name, 3);

    const items = page.getByTestId("items");
    await expect(items.getByRole("listitem").filter({ hasText: name })).toHaveText(`${name} × 3Remove`);
    await expect(total).toHaveText(`Total items: ${before + 3}`);
    await expect(page.getByTestId("error")).toHaveText("");
  });

  test("user adds Milk with quantity 3 to the shopping list", async ({ page }) => {
    page.setDefaultTimeout(pageTimeout);
    page = newSkyrampPlaywrightPage(page);
    const total = page.getByTestId("total");
    const items = page.getByTestId("items");
    let before = 0;

    await test.step("1. open the list and read the current total", async () => {
      await page.goto(`${uiUrl()}/`);
      await expect(items).toBeVisible();
      await expect(total).toHaveText(/^Total items: \d+$/);
      before = totalOf(await total.textContent());
    });

    await test.step("2. type the name and quantity 3 and click Add", async () => {
      await addThroughForm(page, name, 3);
      const row = items.getByRole("listitem").filter({ hasText: name });
      await expect.soft(row).toHaveText(`${name} × 3Remove`);
      await expect.soft(row.getByRole("button", { name: "Remove" })).toBeVisible();
      await expect.soft(total).toHaveText(`Total items: ${before + 3}`);
      await expect.soft(page.getByTestId("error")).toHaveText("");
    });

    await test.step("outcome persists after a reload", async () => {
      await page.reload();
      const row = items.getByRole("listitem").filter({ hasText: name });
      await expect.soft(row).toHaveText(`${name} × 3Remove`);
      await expect.soft(row.getByRole("button", { name: "Remove" })).toBeVisible();
      await expect.soft(total).toHaveText(`Total items: ${before + 3}`);
      await expect.soft(page.getByTestId("error")).toHaveText("");
    });
  });
});
