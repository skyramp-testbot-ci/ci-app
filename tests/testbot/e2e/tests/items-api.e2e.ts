// Contract tests of the items API: POST /api/items keeps the qty it is sent, and a new item can be deleted.
import { test, expect } from "@playwright/test";
import { apiUrl, deleteItemsNamed, listItems, uniqueName } from "../support/shopping-list-app";

test.describe("POST /api/items", () => {
  test("creates the item with the qty it was sent (qty 2), in the response and in the list", async ({ request }) => {
    const name = uniqueName("Milk");
    try {
      const response = await request.post(`${apiUrl()}/api/items`, { data: { name, qty: 2 } });
      expect(response.status()).toBe(201);
      const body = await response.json();
      expect(typeof body.id).toBe("number");
      expect(body.name).toBe(name);
      expect.soft(body.qty).toBe(2);

      const stored = (await listItems(request)).filter((item) => item.id === body.id);
      expect(stored).toEqual([{ id: body.id, name, qty: 2 }]);
    } finally {
      await deleteItemsNamed(request, name);
    }
  });

  test("keeps a large qty (1000000) exactly as sent", async ({ request }) => {
    const name = uniqueName("Big");
    try {
      const response = await request.post(`${apiUrl()}/api/items`, { data: { name, qty: 1000000 } });
      expect(response.status()).toBe(201);
      const body = await response.json();
      expect(body.name).toBe(name);
      expect.soft(body.qty).toBe(1000000);

      const stored = (await listItems(request)).filter((item) => item.id === body.id);
      expect(stored).toEqual([{ id: body.id, name, qty: 1000000 }]);
    } finally {
      await deleteItemsNamed(request, name);
    }
  });

  test("accepts qty at its lower limit (1) and stores 1", async ({ request }) => {
    const name = uniqueName("One");
    try {
      const response = await request.post(`${apiUrl()}/api/items`, { data: { name, qty: 1 } });
      expect(response.status()).toBe(201);
      const body = await response.json();
      expect(body.name).toBe(name);
      expect(body.qty).toBe(1);

      const stored = (await listItems(request)).filter((item) => item.id === body.id);
      expect(stored).toEqual([{ id: body.id, name, qty: 1 }]);
    } finally {
      await deleteItemsNamed(request, name);
    }
  });
});

test.describe("DELETE /api/items/{id}", () => {
  test("removes a just-added item, and a second delete of it is 404", async ({ request }) => {
    const name = uniqueName("Del");
    try {
      const created = await request.post(`${apiUrl()}/api/items`, { data: { name, qty: 3 } });
      expect(created.status()).toBe(201);
      const { id } = await created.json();

      const first = await request.delete(`${apiUrl()}/api/items/${id}`);
      expect(first.status()).toBe(204);
      expect((await listItems(request)).filter((item) => item.id === id)).toEqual([]);

      const second = await request.delete(`${apiUrl()}/api/items/${id}`);
      expect(second.status()).toBe(404);
      expect(await second.json()).toEqual({ error: "not found" });
    } finally {
      await deleteItemsNamed(request, name);
    }
  });
});
