import { expect, type APIRequestContext, type Locator, type Page, type Response } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Prefix of every item these tests create, so a cleanup can find what they left behind. */
export const ITEM_PREFIX = "tb-qty-";

/** Reads an address from its variable; stops with an error naming it when unset, rather than testing a default host. */
export function requiredUrl(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: it must give the shopping list app's address`);
  return value.replace(/\/+$/, "");
}

/** A name unique to this run, so concurrent tests and earlier runs never collide. */
export function uniqueName(label: string): string {
  return `${ITEM_PREFIX}${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Deletes every item with one of the given names through the API. */
export async function deleteItemsNamed(request: APIRequestContext, apiUrl: string, names: string[]): Promise<void> {
  if (names.length === 0) return;
  const items: Item[] = await (await request.get(`${apiUrl}/api/items`)).json();
  for (const item of items.filter((i) => names.includes(i.name))) {
    await request.delete(`${apiUrl}/api/items/${item.id}`);
  }
}

/** Sum of qty over items, leaving out the one with the given name. */
export function qtyOfOthers(items: Item[], name: string): number {
  return items.filter((i) => i.name !== name).reduce((sum, i) => sum + i.qty, 0);
}

/** The shopping list page at /. */
export class ShoppingListPage {
  readonly name: Locator;
  readonly quantity: Locator;
  readonly add: Locator;
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;

  constructor(readonly page: Page) {
    this.name = page.getByLabel("Name");
    this.quantity = page.getByLabel("Quantity");
    this.add = page.getByRole("button", { name: "Add" });
    this.items = page.getByTestId("items");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
  }

  /** The list row for the item with this name. */
  row(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: name });
  }

  /** The next GET /api/items the page makes, the list it renders from. */
  nextListLoad(): Promise<Response> {
    return this.page.waitForResponse((r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items");
  }

  /** Opens the page and returns the items it rendered. */
  async open(uiUrl: string): Promise<Item[]> {
    const load = this.nextListLoad();
    await this.page.goto(`${uiUrl}/`);
    return (await load).json();
  }

  /** Reloads the page and returns the items it rendered. */
  async reload(): Promise<Item[]> {
    const load = this.nextListLoad();
    await this.page.reload();
    return (await load).json();
  }

  /** Fills the form and clicks Add; returns the POST it sent and the list the page loaded after it. */
  async addItem(name: string, qty: string): Promise<{ post: Response; listed: Item[] }> {
    await this.name.fill(name);
    await this.quantity.fill(qty);
    const isPost = (method: string, url: string) => method === "POST" && new URL(url).pathname === "/api/items";
    let posted = false;
    const onRequest = (r: { method(): string; url(): string }) => {
      if (isPost(r.method(), r.url())) posted = true;
    };
    this.page.on("request", onRequest);
    const post = this.page.waitForResponse((r) => isPost(r.request().method(), r.url()));
    // The list the page loads once the POST has gone out, not the one it loaded on opening.
    const load = this.page.waitForResponse(
      (r) => posted && r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items",
    );
    await this.add.click();
    const postResponse = await post;
    const listed: Item[] = await (await load).json();
    this.page.off("request", onRequest);
    return { post: postResponse, listed };
  }

  async expectTotal(value: number): Promise<void> {
    await expect(this.total).toHaveText(`Total items: ${value}`);
  }
}
