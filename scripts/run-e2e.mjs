#!/usr/bin/env node
/**
 * Northern Lights: запуск всех readonly E2E ADMIN-проверок одной командой.
 * При отсутствии сервера автоматически стартует backend и Vite.
 * При действующей браузерной сессии повторный вход не нужен.
 * Требуется Node.js >= 20 и установленный @playwright/test.
 */
import { spawn } from "node:child_process";
import { constants } from "node:fs";
import {
  chmod,
  lstat,
  mkdir,
  open,
  readFile,
  rename,
  rm,
} from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backendRoot = process.env.NL_BACKEND_DIR
  ? path.resolve(process.env.NL_BACKEND_DIR)
  : path.resolve(root, "../northen-lights-backend");
const baseURL = (process.env.E2E_BASE_URL ?? "http://127.0.0.1:4002")
  .replace(/\/+$/, "");
const apiURL = "http://127.0.0.1:4001";
const secretDir = path.join(os.homedir(), ".config", "northern-lights-tests");
const secretFile = path.join(secretDir, "admin-password");
const authFile = path.join(root, "tests", "e2e", ".auth", "admin.json");
const logDir = path.join(root, "test-results");
const started = [];

function npmCommand() {
  return process.platform === "win32" ? "npm.cmd" : "npm";
}

function readHidden(label) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    throw new Error("Для входа с MFA требуется интерактивный терминал.");
  }

  return new Promise((resolve, reject) => {
    const input = process.stdin;
    const output = process.stdout;
    const previousRaw = Boolean(input.isRaw);
    let value = "";
    let finished = false;

    const finish = (error = null) => {
      if (finished) return;
      finished = true;
      input.off("data", onData);
      input.setRawMode(previousRaw);
      input.pause();
      output.write("\n");
      if (error) reject(error);
      else resolve(value);
    };

    const onData = (chunk) => {
      for (const char of String(chunk)) {
        if (char === "\r" || char === "\n") return finish();
        if (char === "\u0003") return finish(new Error("Ввод отменён"));
        if (char === "\u007f" || char === "\b") {
          value = value.slice(0, -1);
        } else if (char >= " " && char !== "\u007f") {
          value += char;
        }
      }
    };

    input.setEncoding("utf8");
    input.setRawMode(true);
    input.on("data", onData);
    input.resume();
    output.write(label);
  });
}

async function getPassword() {
  await mkdir(secretDir, { recursive: true, mode: 0o700 });
  if (process.platform !== "win32") await chmod(secretDir, 0o700);

  try {
    const info = await lstat(secretFile);
    if (!info.isFile() || info.isSymbolicLink()) {
      throw new Error("Файл пароля должен быть обычным файлом, не ссылкой.");
    }
    if (process.platform !== "win32" && (info.mode & 0o077) !== 0) {
      throw new Error(`Небезопасные права файла. Выполни chmod 600 ${secretFile}`);
    }
    const password = (await readFile(secretFile, "utf8")).replace(/\r?\n$/, "");
    if (!password) throw new Error("Сохранённый пароль пустой.");
    return password;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  console.log("Первый запуск: укажи пароль ADMIN для сохранения в защищённом файле.");
  const password = await readHidden("Пароль ADMIN (один раз): ");
  if (!password) throw new Error("Пароль пустой.");
  const handle = await open(
    secretFile,
    constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL,
    0o600,
  );
  try {
    await handle.writeFile(password, "utf8");
  } finally {
    await handle.close();
  }
  console.log(`Пароль сохранён с правами 600: ${secretFile}`);
  return password;
}

async function checkURL(url, type) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
    const contentType = response.headers.get("content-type") ?? "";
    if (type === "api") {
      return { reachable: true, healthy: response.ok && contentType.includes("json"), status: response.status };
    }
    return { reachable: true, healthy: response.ok && contentType.includes("text/html"), status: response.status };
  } catch {
    return { reachable: false, healthy: false };
  }
}

async function ensureService({ title, url, type, cwd, args, logfile }) {
  const initial = await checkURL(url, type);
  if (initial.healthy) {
    console.log(`${title} работает.`);
    return;
  }
  if (initial.reachable) {
    throw new Error(`${title} ответил HTTP ${initial.status}, но не дал нужный ответ.`);
  }

  await mkdir(logDir, { recursive: true });
  const logfilePath = path.join(logDir, logfile);
  const log = await open(logfilePath, "a");
  console.log(`${title} не отвечает. Запускаю автоматически...`);

  let child;
  try {
    child = spawn(npmCommand(), args, {
      cwd,
      detached: process.platform !== "win32",
      stdio: ["ignore", log.fd, log.fd],
    });
    child.on("error", () => {});
    started.push(child);
  } finally {
    await log.close();
  }

  for (let attempt = 0; attempt < 50; attempt++) {
    if ((await checkURL(url, type)).healthy) {
      console.log(`${title} запущен.`);
      return;
    }
    if (child.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  throw new Error(`${title} не поднялся. Лог: ${logfilePath}`);
}

function stopServices() {
  for (const child of started.reverse()) {
    if (!child?.pid) continue;
    try {
      if (process.platform !== "win32") {
        process.kill(-child.pid, "SIGTERM");
      } else {
        child.kill("SIGTERM");
      }
    } catch {
      // Процесс мог завершиться самостоятельно.
    }
  }
  started.length = 0;
}

async function saveState(context) {
  await mkdir(path.dirname(authFile), { recursive: true, mode: 0o700 });
  const tempFile = `${authFile}.${process.pid}.tmp`;
  try {
    await context.storageState({ path: tempFile });
    if (process.platform !== "win32") await chmod(tempFile, 0o600);
    await rename(tempFile, authFile);
  } finally {
    await rm(tempFile, { force: true });
  }
}

async function checkSession(chromium) {
  if (!existsSync(authFile)) return false;
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      storageState: authFile,
      locale: "ru-RU",
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    try {
      await page.goto(`${baseURL}/users`, {
        waitUntil: "domcontentloaded",
        timeout: 25000,
      });
      await page.locator("#nl-content h1").first().waitFor({ timeout: 20000 });
      const heading = (await page.locator("#nl-content h1").first().textContent())?.trim();
      if (heading !== "Пользователи") return false;
      // Важно: refresh-cookie ротируется при восстановлении авторизации.
      await saveState(context);
      return true;
    } catch {
      return false;
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

async function loginViaBrowser(chromium, password) {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      locale: "ru-RU",
      viewport: { width: 1440, height: 900 },
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(25000);
      await page.goto(`${baseURL}/login`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      await page.getByLabel("Имя пользователя").waitFor({ timeout: 30000 });
      await page.getByLabel("Имя пользователя").fill("admin");
      await page.getByLabel("Пароль", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Войти", exact: true }).click();

      try {
        await page.getByRole("heading", { name: "Подтвердите вход" })
          .waitFor({ timeout: 20000 });
      } catch {
        const message = await page.locator('[role="alert"]').first().textContent().catch(() => "");
        throw new Error(
          `Пароль не принят или форма MFA не открылась. ${message?.trim() ?? ""}` +
            " При смене пароля запусти с --reset-password.",
        );
      }

      const otp = await readHidden("Текущий 6-значный код Google Authenticator: ");
      if (!/^\d{6}$/.test(otp)) throw new Error("Код должен содержать 6 цифр.");
      await page.getByLabel("Код из приложения").fill(otp);
      await page.getByRole("button", { name: "Подтвердить", exact: true }).click();
      await page.waitForURL(/\/dashboard(?:[?#]|$)/, { timeout: 20000 });
      await page.goto(`${baseURL}/users`);
      await page.locator("#nl-content h1").first().waitFor({ timeout: 20000 });
      const heading = (await page.locator("#nl-content h1").first().textContent())?.trim();
      if (heading !== "Пользователи") throw new Error("Не удалось подтвердить права ADMIN.");
      await saveState(context);
      console.log("ADMIN-сессия сохранена для Playwright.");
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

async function runPlaywright() {
  return new Promise((resolve, reject) => {
    // Запрещаем запускать write-проект из обычного E2E-скрипта.
    const child = spawn(npmCommand(), ["exec", "--", "playwright", "test", "--project=admin"], {
      cwd: root,
      env: {
        ...process.env,
        E2E_BASE_URL: baseURL,
        E2E_ALLOW_WRITES: "",
        E2E_TEST_ENV_CONFIRMED: "",
      },
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("exit", (code, signal) => resolve(code === 0 && signal === null));
  });
}

async function main() {
  if (process.argv.includes("--reset-password")) {
    await rm(secretFile, { force: true });
    console.log("Локально сохранённый пароль удалён.");
    return;
  }
  if (process.argv.includes("--logout")) {
    await rm(authFile, { force: true });
    console.log("Локальная ADMIN-сессия удалена.");
    return;
  }

  process.chdir(root);
  await ensureService({
    title: "Backend",
    url: `${apiURL}/api/v1/auth/registration-options`,
    type: "api",
    cwd: backendRoot,
    args: ["run", "dev"],
    logfile: "auto-backend.log",
  });
  await ensureService({
    title: "Frontend (Vite)",
    url: `${baseURL}/login`,
    type: "html",
    cwd: root,
    args: ["run", "dev"],
    logfile: "auto-vite.log",
  });
  const proxy = await checkURL(`${baseURL}/api/v1/auth/registration-options`, "api");
  if (!proxy.healthy) {
    throw new Error("Vite /api/v1 proxy не отвечает JSON 200. Проверь vite.config.ts.");
  }

  let chromium;
  try {
    ({ chromium } = await import("@playwright/test"));
  } catch {
    throw new Error("Установи Playwright: npm install -D @playwright/test");
  }

  if (await checkSession(chromium)) {
    console.log("ADMIN-сессия действительна: MFA вводить не нужно.");
  } else {
    console.log("ADMIN-сессия отсутствует или истекла. Выполняю вход...");
    const password = await getPassword();
    await loginViaBrowser(chromium, password);
  }

  console.log("\nЗапускаю 29 readonly E2E ADMIN-проверок...");
  const ok = await runPlaywright();
  console.log(ok ? "\nPASS — Playwright ADMIN" : "\nFAIL — Playwright ADMIN");
  console.log(`HTML-отчёт: ${path.join(root, "playwright-report", "index.html")}`);
  if (!ok) process.exitCode = 1;
}

process.on("exit", stopServices);
process.on("SIGINT", () => process.exit(130));
process.on("SIGTERM", () => process.exit(143));

main()
  .catch((error) => {
    console.error(`Ошибка: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(stopServices);
