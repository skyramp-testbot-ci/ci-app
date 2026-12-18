import { test, expect } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { ShoppingListPage, deleteItemsNamed, qtyOfOthers, requiredUrl, uniqueName } from "../support/shopping-list";

// After adding an item on the page with a quantity, the list shows it as 'name × qty' and
// 'Total items' sums every item's qty, using what the API stored.
const uiUrl = requiredUrl("SKYRAMP_TEST_SERVICE_URL_UI");
const apiUrl = requiredUrl("SKYRAMP_TEST_BASE_URL");

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, apiUrl, created.splice(0));
});

test("adding an item with Quantity 2 shows 'name × 2' in the list without a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  await list.open(uiUrl);

  const { post } = await list.addItem(name, "2");
  checkRequestPayload(post.request().postDataJSON(), { name, qty: 2 });
  expect(post.status()).toBe(201);
  await expect(list.error).toHaveText("");
  await expect(list.row(name)).toHaveText(`${name} × 2Remove`);
  await expect(list.row(name).getByRole("button", { name: "Remove" })).toBeVisible();
});

test("'Total items' counts the new item's quantity of 2", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  const before = await list.open(uiUrl);
  await list.expectTotal(qtyOfOthers(before, name));

  // Other items may change while this runs: the total is checked against the list the page rendered it from.
  const { post, listed } = await list.addItem(name, "2");
  expect(post.status()).toBe(201);
  await list.expectTotal(qtyOfOthers(listed, name) + 2);
});

test("the entered quantity is still shown in the list and total after a reload", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  const list = new ShoppingListPage(page);
  const name = uniqueName("Milk");
  created.push(name);
  await list.open(uiUrl);
  const { post } = await list.addItem(name, "2");
  expect(post.status()).toBe(201);

  const reloaded = await list.reload();
  await expect(list.row(name)).toHaveText(`${name} × 2Remove`);
  await list.expectTotal(qtyOfOthers(reloaded, name) + 2);
});
