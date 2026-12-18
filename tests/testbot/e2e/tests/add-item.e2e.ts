// Adding an item through the shopping-list page's form: the row shows the quantity entered and the total adds it.
// Started from a Skyramp walk of the form; the request-body check of the Add click is kept from that recording.
import { test, expect, checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import type { Page, Response } from "@playwright/test";
import { deleteItemsNamed, requireUrl, type Item } from "../support/items";

const baseUrl = requireUrl("SKYRAMP_TEST_SERVICE_URL_UI");

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const uniqueName = (label: string) => `${label}-tb-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

function totalOf(text: string | null): number {
  const match = /^Total items: (\d+)$/.exec((text ?? "").trim());
  if (!match) throw new Error(`total line reads "${text}", not "Total items: N"`);
  return Number(match[1]);
}

/** The total the page should show for the list it loaded after the add: every other item's qty plus the 3 entered. */
async function expectedTotal(listResponse: Response, name: string): Promise<number> {
  const items: Item[] = await listResponse.json();
  return items.filter((item) => item.name !== name).reduce((sum, item) => sum + item.qty, 0) + 3;
}

function rowOf(page: Page, name: string) {
  return page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
}

/** Fills the form and clicks Add; returns the POST it sent and the list the page reloaded after it. */
async function addThroughForm(page: Page, name: string, qty: string) {
  await page.getByRole("textbox", { name: "Name" }).fill(name);
  await page.getByRole("spinbutton", { name: "Quantity" }).fill(qty);
  const post = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "POST");
  const list = page.waitForResponse(
    (r) => r.url().endsWith("/api/items") && r.request().method() === "GET",
  );
  await page.getByRole("button", { name: "Add" }).click();
  const postResponse = await post;
  const listResponse = await list;
  return { postResponse, listResponse };
}

test.describe("add-item form", () => {
  const names: string[] = [];

  test.afterEach(async ({ request }) => {
    for (const name of names.splice(0)) await deleteItemsNamed(request, baseUrl, name);
  });

  test("an item added with quantity 3 shows as 'name × 3' and the total adds 3", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    names.push(name);

    await page.goto(`${baseUrl}/`);
    await expect(page.getByTestId("total")).toHaveText(/^Total items: \d+$/);

    const { postResponse, listResponse } = await addThroughForm(page, name, "3");
    checkRequestPayload(postResponse.request().postDataJSON(), { name, qty: 3 });
    const total = await expectedTotal(listResponse, name);

    await expect.soft(rowOf(page, name)).toHaveText(new RegExp(`^${escape(name)} × 3\\s*Remove$`));
    await expect(page.getByTestId("total")).toHaveText(`Total items: ${total}`);
  });

  test("a shopper adds Milk with quantity 3 and sees it listed and counted", async ({ page }) => {
    page = newSkyrampPlaywrightPage(page);
    const name = uniqueName("Milk");
    names.push(name);
    let before = 0;

    await test.step("1. open the list and note the Total items count", async () => {
      await page.goto(`${baseUrl}/`);
      await expect(page.getByTestId("items")).toBeVisible();
      await expect(page.getByTestId("total")).toHaveText(/^Total items: \d+$/);
      before = totalOf(await page.getByTestId("total").textContent());
      await expect.soft(page.getByTestId("items").getByRole("listitem").filter({ hasText: name })).toHaveCount(0);
    });

    await test.step("2. type the name, set quantity 3 and click Add", async () => {
      const { postResponse, listResponse } = await addThroughForm(page, name, "3");
      checkRequestPayload(postResponse.request().postDataJSON(), { name, qty: 3 });
      const total = await expectedTotal(listResponse, name);

      await expect.soft(rowOf(page, name)).toHaveText(new RegExp(`^${escape(name)} × 3\\s*Remove$`));
      await expect.soft(rowOf(page, name).getByRole("button", { name: "Remove" })).toBeVisible();
      // The total the page loaded must be the other items' quantities plus the 3 entered. Other tests may add
      // items at the same time, so the "before" count is a lower bound rather than the exact base.
      await expect.soft(page.getByTestId("total")).toHaveText(`Total items: ${total}`);
      expect.soft(total).toBeGreaterThanOrEqual(before + 3);
      await expect.soft(page.getByTestId("error")).toHaveText("");
    });

    await test.step("outcome persists after a reload", async () => {
      const list = page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
      await page.reload();
      const total = await expectedTotal(await list, name);
      await expect.soft(rowOf(page, name)).toHaveText(new RegExp(`^${escape(name)} × 3\\s*Remove$`));
      await expect.soft(page.getByTestId("error")).toHaveText("");
      await expect(page.getByTestId("total")).toHaveText(`Total items: ${total}`);
    });
  });
});
