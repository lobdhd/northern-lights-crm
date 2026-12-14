import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test as base, type Page } from "@playwright/test";

const authPath = path.resolve("tests/e2e/.auth/admin.json");

// The access JWT exists only in React memory. The browser's HttpOnly refresh
// cookie is rotated on every fresh page load. Every test must therefore save
// the refreshed cookie for the next test; workers MUST stay at 1.
export const test = base.extend<{ page: Page }>({
  page: async ({ browser }, use, testInfo) => {
    if (!existsSync(authPath)) {
      throw new Error(
        "Нет ADMIN-сессии. Выполни: npx playwright test --project=setup --headed",
      );
    }

    const isWriteProject = testInfo.project.name === "admin-write";
    if (
      isWriteProject &&
      (process.env.E2E_ALLOW_WRITES !== "ISOLATED_DB_ONLY" ||
        process.env.E2E_TEST_ENV_CONFIRMED !== "YES")
    ) {
      throw new Error(
        "Запись запрещена. Требуется отдельный backend+MySQL и " +
          "E2E_ALLOW_WRITES=ISOLATED_DB_ONLY E2E_TEST_ENV_CONFIRMED=YES.",
      );
    }

    const context = await browser.newContext({
      storageState: authPath,
      viewport: { width: 1440, height: 900 },
      locale: "ru-RU",
    });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    const serverErrors: string[] = [];
    const blockedMutations: string[] = [];

    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });
    page.on("response", (response) => {
      if (/\/api\/v1\//.test(response.url()) && response.status() >= 500) {
        serverErrors.push(`${response.status()} ${response.request().method()} ${response.url()}`);
      }
    });

    if (!isWriteProject) {
      await page.route("**/api/v1/**", async (route) => {
        const method = route.request().method().toUpperCase();
        const pathname = new URL(route.request().url()).pathname;
        const isAuthRefresh = method === "POST" && pathname === "/api/v1/auth/refresh";
        if (!["GET", "HEAD", "OPTIONS"].includes(method) && !isAuthRefresh) {
          blockedMutations.push(`${method} ${pathname}`);
          await route.abort("blockedbyclient");
          return;
        }
        await route.continue();
      });
    }

    let finishedNormally = false;
    try {
      await use(page);
      finishedNormally = true;
    } finally {
      // Persist the rotated HttpOnly cookie, including after a failed test.
      // Serial execution guarantees a single writer for this sensitive file.
      mkdirSync(path.dirname(authPath), { recursive: true });
      await context.storageState({ path: authPath });
      await context.close();
    }

    if (finishedNormally) {
      expect.soft(pageErrors, "Ошибки JavaScript в браузере").toEqual([]);
      expect.soft(serverErrors, "Ответы API с кодами 5xx").toEqual([]);
      expect.soft(blockedMutations, "Неожиданные изменения данных").toEqual([]);
    }
  },
});

export { expect };

export async function openAdminPage(page: Page, path: string, title: string | RegExp) {
  await page.goto(path);
  await expect(page).toHaveURL(new RegExp(`${path.replace(/\//g, "\\/")}(?:[?#]|$)`));
  await expect(page.locator("#nl-content h1").first()).toHaveText(title);
  await expect(page.locator("#nl-content")).toBeVisible();
}

export async function closeDialog(page: Page) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Закрыть" }).click();
  await expect(dialog).toHaveCount(0);
}

export function annotateEmpty(testInfo: { annotations: { type: string; description?: string }[] }, name: string) {
  testInfo.annotations.push({
    type: "no-test-data",
    description: `${name}: таблица пустая, действие над существующей записью не проверялось`,
  });
}
