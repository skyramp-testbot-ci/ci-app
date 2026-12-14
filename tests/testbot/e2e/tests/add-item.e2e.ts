// The shopping list page: an item added through its form shows the quantity entered, and Total items counts it.
import { test, expect, type Page, type Response } from "@playwright/test";
import { checkRequestPayload, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { type Item, requireUrl, uniqueSuffix, deleteItemsNamed } from "../support/shopping-list";

const uiUrl = requireUrl("SKYRAMP_TEST_SERVICE_URL_UI");
const apiUrl = requireUrl("SKYRAMP_TEST_BASE_URL");

let made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, apiUrl, made);
  made = [];
});

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

class ShoppingListPage {
  readonly total;
  readonly items;
  readonly error;
  readonly nameInput;
  readonly quantityInput;
  readonly addButton;

  constructor(readonly page: Page) {
    this.total = page.getByTestId("total");
    this.items = page.getByTestId("items");
    this.error = page.getByTestId("error");
    this.nameInput = page.getByRole("textbox", { name: "Name" });
    this.quantityInput = page.getByRole("spinbutton", { name: "Quantity" });
    this.addButton = page.getByRole("button", { name: "Add" });
  }

  row(name: string) {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** The list the page loads, as the app answered it. */
  waitForList(): Promise<Response> {
    return this.page.waitForResponse((r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items");
  }

  async open(): Promise<Item[]> {
    const listed = this.waitForList();
    await this.page.goto(`${uiUrl}/`);
    return (await (await listed).json()) as Item[];
  }

  /** Adds through the form, checks the request it sends, and returns the list the page loads afterwards. */
  async add(name: string, qty: number): Promise<Item[]> {
    await this.nameInput.fill(name);
    await this.quantityInput.fill(String(qty));
    const posted = this.page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/items");
    const reloaded = this.page.waitForResponse(
      (r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items",
    );
    await this.addButton.click();
    const post = await posted;
    checkRequestPayload(post.request().postDataJSON(), { name, qty });
    return (await (await reloaded).json()) as Item[];
  }
}

/** Matches a row reading "<name> × <qty>" (followed by its Remove button), and not × 20 or × 21. */
function rowText(name: string, qty: number): RegExp {
  return new RegExp(`^${escapeRegExp(name)} × ${qty}Remove$`);
}

/** Sum of the quantities of every listed item other than the one named. */
function othersTotal(items: Item[], name: string): number {
  return items.filter((item) => item.name !== name).reduce((sum, item) => sum + item.qty, 0);
}

async function openList(page: Page): Promise<{ list: ShoppingListPage; initial: Item[] }> {
  const list = new ShoppingListPage(newSkyrampPlaywrightPage(page));
  const initial = await list.open();
  return { list, initial };
}

test("an item added through the form is listed with the quantity entered", async ({ page }) => {
  const name = `Milk ${uniqueSuffix()}`;
  made.push(name);
  const { list } = await openList(page);

  await list.add(name, 2);

  await expect(list.row(name)).toHaveText(rowText(name, 2));
  await expect(list.error).toHaveText("");
});

test("Total items includes the quantity just added", async ({ page }) => {
  const name = `Milk ${uniqueSuffix()}`;
  made.push(name);
  const { list, initial } = await openList(page);
  await expect(list.total).toHaveText(`Total items: ${othersTotal(initial, name)}`);

  const afterAdd = await list.add(name, 2);

  // The previous total plus the 2 just added; other items are taken from the same list the page loaded,
  // so items other tests add at the same time do not move the expected number.
  await expect(list.total).toHaveText(`Total items: ${othersTotal(afterAdd, name) + 2}`);
});

test("after a reload the item still shows the quantity entered", async ({ page }) => {
  const name = `Milk ${uniqueSuffix()}`;
  made.push(name);
  const { list } = await openList(page);
  await list.add(name, 2);
  await expect(list.row(name)).toHaveCount(1);

  const reloaded = list.waitForList();
  await list.page.reload();
  await reloaded;

  await expect(list.row(name)).toHaveText(rowText(name, 2));
});

test("add an item with a quantity to the shopping list", async ({ page }) => {
  const name = `Milk ${uniqueSuffix()}`;
  made.push(name);
  let list!: ShoppingListPage;

  await test.step("1. open the shopping list and note Total items", async () => {
    const opened = await openList(page);
    list = opened.list;
    await expect.soft(list.total).toHaveText(`Total items: ${othersTotal(opened.initial, name)}`);
    await expect.soft(list.row("Apple")).toHaveText(rowText("Apple", 3));
  });

  await test.step("2. add Milk with Quantity 2", async () => {
    const afterAdd = await list.add(name, 2);
    await expect.soft(list.row(name)).toHaveText(rowText(name, 2));
    await expect.soft(list.error).toHaveText("");
    await expect.soft(list.total).toHaveText(`Total items: ${othersTotal(afterAdd, name) + 2}`);
  });

  await test.step("3. reload the page", async () => {
    const reloaded = list.waitForList();
    await list.page.reload();
    const afterReload = (await (await reloaded).json()) as Item[];
    await expect.soft(list.row(name)).toHaveText(rowText(name, 2));
    await expect.soft(list.total).toHaveText(`Total items: ${othersTotal(afterReload, name) + 2}`);
  });
});
