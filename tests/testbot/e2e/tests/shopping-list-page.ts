import type { Locator, Page } from "@playwright/test";
import { checkRequestPayload } from "@skyramp/skyramp";
import { appUrl, expect } from "./items-fixture";

/** The one page of the app: the list, its total and the form that adds to it. */
export class ShoppingListPage {
  readonly total: Locator;
  readonly error: Locator;
  readonly name: Locator;
  readonly quantity: Locator;

  constructor(private readonly page: Page) {
    this.total = page.getByTestId("total");
    this.error = page.getByTestId("error");
    this.name = page.getByRole("textbox", { name: "Name" });
    this.quantity = page.getByRole("spinbutton", { name: "Quantity" });
  }

  async open(): Promise<void> {
    await this.page.goto(`${appUrl()}/`);
    await this.waitForList();
  }

  async reload(): Promise<void> {
    await this.page.reload();
    await this.waitForList();
  }

  /** The item's row; its whole text is rowText(name, quantity). */
  row(name: string): Locator {
    return this.page.getByTestId("items").getByRole("listitem").filter({ hasText: name });
  }

  /** The number in "Total items: N". */
  async readTotal(): Promise<number> {
    const text = await this.total.innerText();
    const match = /^Total items: (\d+)$/.exec(text);
    if (!match) throw new Error(`The total reads "${text}", not "Total items: N"`);
    return Number(match[1]);
  }

  async fill(name: string, quantity: number): Promise<void> {
    await this.name.fill(name);
    await this.quantity.fill(String(quantity));
  }

  /** Clicks Add, checks the request the form sent, and waits for the item's row. */
  async submit(name: string, quantity: number): Promise<void> {
    const sent = this.page.waitForRequest((r) => r.method() === "POST" && new URL(r.url()).pathname === "/api/items");
    await this.page.getByRole("button", { name: "Add" }).click();
    checkRequestPayload((await sent).postDataJSON(), { name, qty: quantity });
    await expect(this.row(name)).toBeVisible();
  }

  async remove(name: string): Promise<void> {
    await this.row(name).getByRole("button", { name: "Remove" }).click();
    await expect(this.row(name)).toHaveCount(0);
  }

  /** The total is a placeholder 0 until the list loads, and both are drawn together. */
  private async waitForList(): Promise<void> {
    await expect(this.row("Apple")).toHaveText(rowText("Apple", 3));
  }
}

/** A row's whole text: the item, then the label of its Remove button. */
export function rowText(name: string, quantity: number): string {
  return `${name} × ${quantity}Remove`;
}
