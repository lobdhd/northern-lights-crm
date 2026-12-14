import { chmodSync, mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const stateFile = path.resolve("tests/e2e/.auth/admin.json");

test.setTimeout(6 * 60 * 1000);

test("Ручной вход ADMIN через пароль и Google Authenticator — сохранить сессию", async ({
  page,
  context,
}) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "С возвращением" })).toBeVisible();

  console.log("\nВ открывшемся браузере войди под ADMIN и введи код Google Authenticator.");
  console.log("Тест сохранит HttpOnly-cookie и продолжит автоматически.");

  await page.waitForURL(/\/dashboard(?:[?#]|$)/, { timeout: 5 * 60 * 1000 });
  await page.goto("/users");
  await expect(page.locator("#nl-content h1")).toHaveText("Пользователи");

  mkdirSync(path.dirname(stateFile), { recursive: true });
  await context.storageState({ path: stateFile });
  try {
    chmodSync(stateFile, 0o600);
  } catch {
    // chmod is best-effort on Windows.
  }

  console.log("Сессия ADMIN сохранена. Теперь: npx playwright test --project=admin");
});
