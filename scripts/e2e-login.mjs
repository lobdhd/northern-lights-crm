import { chmod, mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { chromium, expect } from "@playwright/test";

const baseURL = (process.env.E2E_BASE_URL ?? "http://127.0.0.1:4002").replace(/\/$/, "");
const username = process.env.E2E_ADMIN_USERNAME ?? "admin";
const stateFile = path.resolve("tests/e2e/.auth/admin.json");

function readSecret(label) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    throw new Error("Требуется интерактивный терминал (SSH или VS Code Terminal).");
  }

  return new Promise((resolve, reject) => {
    const input = process.stdin;
    const output = process.stdout;
    const oldRaw = Boolean(input.isRaw);
    let value = "";
    let completed = false;

    function finish(error) {
      if (completed) return;
      completed = true;
      input.removeListener("data", onData);
      input.setRawMode(oldRaw);
      input.pause();
      output.write("\n");
      if (error) reject(error);
      else resolve(value);
    }

    function onData(data) {
      for (const character of data) {
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u0003") {
          finish(new Error("Ввод отменён"));
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          continue;
        }
        if (character >= " " && character !== "\u007f") {
          value += character;
        }
      }
    }

    output.write(label);
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

async function waitForLoginForm(page, diagnostics) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await page.waitForFunction(() => {
        const labels = Array.from(document.querySelectorAll("label"));
        const hasUsername = labels.some(
          (label) => label.textContent?.trim() === "Имя пользователя",
        );
        const connectionError = document.body?.innerText.includes("Не удалось подключиться");
        return hasUsername || connectionError;
      }, null, { timeout: 30000 });
    } catch {
      // The diagnostic below provides the actual page content.
    }

    if (await page.getByLabel("Имя пользователя").isVisible().catch(() => false)) {
      return;
    }

    const connectionError = await page.getByRole("heading", {
      name: "Не удалось подключиться",
    }).isVisible().catch(() => false);

    if (connectionError && attempt === 1) {
      console.log("Сервер не восстановил сессию. Повторяю подключение один раз...");
      await page.getByRole("button", { name: "Повторить" }).click();
      continue;
    }

    const text = (await page.locator("body").innerText().catch(() => ""))
      .replace(/\s+/g, " ")
      .slice(0, 450);
    const refresh = diagnostics.refreshStatuses.length
      ? diagnostics.refreshStatuses.join(", ")
      : "нет ответа";
    const errors = diagnostics.pageErrors.slice(0, 2).join("; ") || "нет";
    throw new Error(
      `Форма входа не загрузилась. URL: ${page.url()}; ` +
      `POST /auth/refresh: ${refresh}; ` +
      `содержимое страницы: ${JSON.stringify(text)}; JS-ошибки: ${errors}`,
    );
  }
}

async function main() {
  console.log(`Frontend: ${baseURL}`);
  console.log(`Пользователь: ${username}`);
  console.log("Chromium: headless. Секреты не записываются в отчёты.");

  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({
      locale: "ru-RU",
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);

    const diagnostics = { refreshStatuses: [], pageErrors: [] };
    page.on("response", (response) => {
      if (/\/api\/v1\/auth\/refresh(?:\?|$)/.test(response.url())) {
        diagnostics.refreshStatuses.push(response.status());
      }
    });
    page.on("pageerror", (error) => {
      diagnostics.pageErrors.push(error.message);
    });

    await page.goto(`${baseURL}/login`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await waitForLoginForm(page, diagnostics);

    console.log("Форма входа доступна.");
    const password = await readSecret("Пароль администратора (ввод скрыт): ");
    if (!password) throw new Error("Пароль не указан");

    await page.getByLabel("Имя пользователя").fill(username);
    await page.getByLabel("Пароль", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Войти", exact: true }).click();

    try {
      await expect(page.getByRole("heading", { name: "Подтвердите вход" }))
        .toBeVisible({ timeout: 20000 });
    } catch {
      const message = await page.locator('[role="alert"]').textContent().catch(() => null);
      throw new Error(
        `Не удалось перейти к подтверждению MFA${message ? `: ${message.trim()}` : ""}`,
      );
    }

    console.log("Пароль принят, требуется Google Authenticator.");
    const otp = await readSecret("Текущий 6-значный код (ввод скрыт): ");
    if (!/^\d{6}$/.test(otp)) {
      throw new Error("Код должен содержать ровно 6 цифр");
    }

    await page.getByLabel("Код из приложения").fill(otp);
    await page.getByRole("button", { name: "Подтвердить", exact: true }).click();

    try {
      await page.waitForURL(/\/dashboard(?:[?#]|$)/, { timeout: 20000 });
      await page.goto(`${baseURL}/users`);
      await expect(page.locator("#nl-content h1"))
        .toHaveText("Пользователи", { timeout: 20000 });
    } catch {
      const message = await page.locator('[role="alert"]').textContent().catch(() => null);
      throw new Error(
        `ADMIN-вход или проверка доступа к /users не выполнены${message ? `: ${message.trim()}` : ""}`,
      );
    }

    await mkdir(path.dirname(stateFile), { recursive: true });
    const tempFile = `${stateFile}.tmp`;
    await context.storageState({ path: tempFile });
    if (process.platform !== "win32") await chmod(tempFile, 0o600);
    await rename(tempFile, stateFile);

    console.log(`\nУспешно! ADMIN-сессия сохранена: ${stateFile}`);
    console.log("Запуск тестов: npx playwright test --project=admin");
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(`Ошибка входа: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
