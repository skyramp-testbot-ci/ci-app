import type { APIRequestContext } from "@playwright/test";
import { uniqueSuffix } from "@skyramp/skyramp";

export type Item = { id: number; name: string; qty: number };

/** An address the tests need, from its variable only: a default could quietly test the wrong place. */
export function requiredUrl(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: set it to the address of the app under test`);
  return value.replace(/\/$/, "");
}

/** A name no other run uses, so a test finds its own item in the shared list. */
export const uniqueName = (label: string) => uniqueSuffix(`Testbot ${label}`);

/** The shopping list's JSON API. */
export class ItemsApi {
  private readonly url = `${requiredUrl("SKYRAMP_TEST_BASE_URL")}/api/items`;

  constructor(private readonly request: APIRequestContext) {}

  add(item: { name: string; qty: number }) {
    return this.request.post(this.url, { data: item });
  }

  list() {
    return this.request.get(this.url);
  }

  /** Removes an item a test made; one that is already gone is fine. */
  async remove(id: number) {
    const response = await this.request.delete(`${this.url}/${id}`);
    if (![204, 404].includes(response.status())) {
      throw new Error(`Could not remove item ${id}: ${response.status()} ${await response.text()}`);
    }
  }

  async removeNamed(name: string) {
    const items: Item[] = await (await this.list()).json();
    for (const item of items.filter((entry) => entry.name === name)) await this.remove(item.id);
  }
}
