import type { APIRequestContext, Locator, Page, Response } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** Reads an address from its variable; there is no default, so an unset one stops the test instead of testing the wrong place. */
export function requireUrl(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: it must give the address of the app under test`);
  return value.replace(/\/+$/, "");
}

export const apiBaseUrl = (): string => requireUrl("SKYRAMP_TEST_BASE_URL");
export const pageBaseUrl = (): string => requireUrl("SKYRAMP_TEST_SERVICE_URL_UI");

/** A name no other run or test uses, so a test finds its own item by the value it sent. */
export function uniqueName(base: string): string {
  return `${base} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiBaseUrl()}/api/items`);
  if (response.status() !== 200) throw new Error(`GET /api/items answered ${response.status()}`);
  return (await response.json()) as Item[];
}

/** Removes every item with this exact name, through the API. */
export async function deleteItemsNamed(request: APIRequestContext, name: string): Promise<void> {
  for (const item of (await listItems(request)).filter((i) => i.name === name)) {
    await request.delete(`${apiBaseUrl()}/api/items/${item.id}`);
  }
}

/** The shopping list page at /. */
export class ShoppingListPage {
  readonly heading: Locator;
  readonly total: Locator;
  readonly items: Locator;
  readonly error: Locator;
  readonly nameInput: Locator;
  readonly quantityInput: Locator;
  readonly addButton: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Shopping list" });
    this.total = page.getByTestId("total");
    this.items = page.getByTestId("items");
    this.error = page.getByTestId("error");
    this.nameInput = page.getByRole("textbox", { name: "Name" });
    this.quantityInput = page.getByRole("spinbutton", { name: "Quantity" });
    this.addButton = page.getByRole("button", { name: "Add" });
  }

  /** The list entry for the item with this name. */
  entry(name: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: `${name} ×` });
  }

  /** Waits for the item list the page loads from GET /api/items. */
  waitForList(): Promise<Response> {
    return this.page.waitForResponse(
      (r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items",
    );
  }

  /** Opens / and returns the list the page rendered. */
  async open(): Promise<Item[]> {
    const listed = this.waitForList();
    await this.page.goto(`${pageBaseUrl()}/`);
    return (await (await listed).json()) as Item[];
  }

  /** Reloads / and returns the list the page rendered. */
  async reload(): Promise<Item[]> {
    const listed = this.waitForList();
    await this.page.reload();
    return (await (await listed).json()) as Item[];
  }

  /** Fills the add form and clicks Add; returns the POST it sent and the list the page re-rendered after it. */
  async add(name: string, quantity: string): Promise<{ post: Response; listed: Item[] }> {
    await this.nameInput.fill(name);
    await this.quantityInput.fill(quantity);
    let postAnswered = false;
    const posted = this.page.waitForResponse((r) => {
      const isPost = r.request().method() === "POST" && new URL(r.url()).pathname === "/api/items";
      if (isPost) postAnswered = true;
      return isPost;
    });
    // The list the page loads once the POST is answered, not the one it loaded on opening.
    const listedAfter = this.page.waitForResponse(
      (r) => postAnswered && r.request().method() === "GET" && new URL(r.url()).pathname === "/api/items",
    );
    await this.addButton.click();
    const post = await posted;
    return { post, listed: (await (await listedAfter).json()) as Item[] };
  }
}

/**
 * The total the page should show when the item named `name` counts `qty`: the other items' quantities, from the same
 * list the page rendered (other tests may add items at the same time), plus `qty`.
 */
export function expectedTotal(listed: Item[], name: string, qty: number): string {
  const others = listed.filter((i) => i.name !== name).reduce((sum, i) => sum + i.qty, 0);
  return `Total items: ${others + qty}`;
}
