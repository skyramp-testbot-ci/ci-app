// Address of the app under test, read only from the environment so the tests never hit a default by mistake.
function appUrl(): string {
  const value = process.env.SKYRAMP_TEST_SERVICE_URL_WEB;
  if (!value) throw new Error("SKYRAMP_TEST_SERVICE_URL_WEB is not set: point it at the shopping list app");
  return value.replace(/\/$/, "");
}

/** Where the app's pages are served. */
export const pagesUrl = (): string => appUrl();

/** Where the app's JSON API is served. */
export const apiUrl = (): string => appUrl();
