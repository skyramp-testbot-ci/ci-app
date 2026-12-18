// Addresses of the app under test, read only from their variables: no default, so a run outside Testbot
// never quietly tests the wrong place.

function requireUrl(variable: string): string {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set: set it to the address of the shopping list app`);
  return value.replace(/\/+$/, "");
}

/** The app's JSON API (GET/POST /api/items, DELETE /api/items/{id}). */
export const apiBaseUrl = (): string => requireUrl("SKYRAMP_TEST_BASE_URL");

/** The app's pages (the shopping list at /). */
export const uiBaseUrl = (): string => requireUrl("SKYRAMP_TEST_SERVICE_URL_UI");
