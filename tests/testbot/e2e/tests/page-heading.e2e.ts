import { test, expect, newSkyrampPlaywrightPage } from "@skyramp/skyramp";
import { pagesUrl } from "../support/app-urls";

test("shopping list page heading reads exactly My shopping list", async ({ page }) => {
  page = newSkyrampPlaywrightPage(page);
  await page.goto(`${pagesUrl()}/`);

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toHaveText("My shopping list");
  // The old heading text is no longer a heading on the page.
  await expect(page.getByRole("heading", { name: "Shopping list", exact: true })).toHaveCount(0);
});
