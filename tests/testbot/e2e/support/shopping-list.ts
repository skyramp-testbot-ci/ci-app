// Shared helpers for the shopping list tests: the app's address and its items API.
import { expect, type APIRequestContext, type Page, type Locator } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The app's address (API and pages), read only from its variable: a default would quietly test the wrong place. */
export function appUrl(): string {
  const url = process.env.SKYRAMP_TEST_SERVICE_URL_WEB;
  if (!url) throw new Error("SKYRAMP_TEST_SERVICE_URL_WEB is not set: point it at the shopping list app");
  return url.replace(/\/$/, "");
}

/** The shopping list page's address: the same web app. */
export function pageUrl(): string {
  return appUrl();
}

/** A name no other run uses, so a test finds and removes only what it made. */
export function uniqueName(base: string): string {
  return `${base} tb-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${appUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return (await response.json()) as Item[];
}

export async function deleteItem(request: APIRequestContext, id: number): Promise<void> {
  await request.delete(`${appUrl()}/api/items/${id}`);
}

export async function deleteItemsNamed(request: APIRequestContext, name: string): Promise<void> {
  for (const item of await listItems(request)) {
    if (item.name === name) await deleteItem(request, item.id);
  }
}

/** The shopping list page's elements. */
export class ShoppingListPage {
  readonly items: Locator;
  readonly total: Locator;
  readonly error: Locator;
  readonly name: Locator;
  readonly quantity: Locator;
  readonly add: Locator;

  constructor(readonly page: Page) {
    this.items = page.getByTestId("items");
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.name = page.getByLabel("Name");
    this.quantity = page.getByLabel("Quantity");
    this.add = page.getByRole("button", { name: "Add" });
  }

  /** Opens the list and waits until it has loaded from the server (the seeded Apple row is shown). */
  async open(): Promise<void> {
    const loaded = this.page.waitForResponse((r) => r.url().endsWith("/api/items") && r.request().method() === "GET");
    await this.page.goto(`${pageUrl()}/`);
    await loaded;
  }

  row(text: string): Locator {
    return this.items.getByRole("listitem").filter({ hasText: text });
  }

  async totalCount(): Promise<number> {
    const text = (await this.total.textContent()) ?? "";
    const match = text.match(/^Total items: (\d+)$/);
    expect(match, `total text "${text}"`).not.toBeNull();
    return Number(match![1]);
  }
}
