import type { APIRequestContext, APIResponse } from "@playwright/test";

export type Item = { id: number; name: string; qty: number };

/** The shopping list's JSON API. */
export class ItemsApi {
  private readonly itemsUrl: string;

  constructor(
    private readonly request: APIRequestContext,
    baseUrl: string,
  ) {
    this.itemsUrl = `${baseUrl}/api/items`;
  }

  add(item: { name: string; qty: number }): Promise<APIResponse> {
    return this.request.post(this.itemsUrl, { data: item });
  }

  list(): Promise<APIResponse> {
    return this.request.get(this.itemsUrl);
  }

  /** Deletes every item with one of these names. */
  async removeNamed(names: string[]): Promise<void> {
    const items: Item[] = await (await this.list()).json();
    for (const { id } of items.filter((item) => names.includes(item.name))) {
      const response = await this.request.delete(`${this.itemsUrl}/${id}`);
      if (!response.ok()) throw new Error(`could not delete item ${id}: ${response.status()}`);
    }
  }
}
