import { test, expect, openAdminPage } from "../helpers/admin-fixtures";

// DANGEROUS: This project writes to the DB and leaves E2E-marked records.
// It must run only against a separate, verified test backend + test MySQL.
const suffix = Date.now().toString(36).toUpperCase();
const specialtyCode = `E2E${suffix}`;
const specialtyName = `E2E Специальность ${suffix}`;
const categoryCode = `E2E_${suffix}`;
const categoryName = `E2E Категория ${suffix}`;
const groupCode = `E2E-${suffix}`;
const psychologistLogin = `e2e_psych_${suffix.toLowerCase()}`;

test.describe.serial("ADMIN — CRUD только на изолированной тестовой базе", () => {
  test("Создание специальности и поиск созданной записи", async ({ page }) => {
    await openAdminPage(page, "/specialties", "Специальности");
    await page.getByRole("button", { name: "Добавить специальность" }).click();
    const dialog = page.getByRole("dialog", { name: "Новая специальность" });
    await dialog.getByRole("textbox", { name: /Код специальности/ }).fill(specialtyCode);
    await dialog.getByRole("textbox", { name: /Название/ }).fill(specialtyName);
    await dialog.getByRole("button", { name: "Создать" }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole("textbox", { name: "Поиск", exact: true }).fill(specialtyCode);
    await page.getByRole("button", { name: "Найти" }).click();
    await expect(page.getByText(specialtyName, { exact: true })).toBeVisible();
  });

  test("Создание группы с только что созданной специальностью", async ({ page }) => {
    await openAdminPage(page, "/groups", "Учебные группы");
    await page.getByRole("button", { name: "Добавить группу" }).click();
    const dialog = page.getByRole("dialog", { name: "Новая учебная группа" });
    await dialog.getByRole("textbox", { name: /Код группы/ }).fill(groupCode);
    await dialog.getByRole("combobox", { name: /Специальность/ }).selectOption({ label: `${specialtyCode} — ${specialtyName}` });
    await dialog.locator('input[type="number"]').first().fill("2026");
    await dialog.locator('input[type="number"]').last().fill("2030");
    await dialog.getByRole("button", { name: "Создать" }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole("textbox", { name: "Поиск", exact: true }).fill(groupCode);
    await page.getByRole("button", { name: "Найти" }).click();
    await expect(page.getByText(groupCode, { exact: true })).toBeVisible();
  });

  test("Создание тестового психолога и изменение его ФИО", async ({ page }) => {
    await openAdminPage(page, "/users", "Пользователи");
    await page.getByRole("button", { name: "Создать психолога" }).click();
    const form = page.getByRole("dialog", { name: "Создать психолога" });
    await form.getByRole("textbox", { name: "Логин" }).fill(psychologistLogin);
    await form.getByRole("textbox", { name: "Фамилия" }).fill("Тестовый");
    await form.getByRole("textbox", { name: "Имя" }).fill("Психолог");
    await form.getByRole("button", { name: "Создать" }).click();

    const secret = page.getByRole("dialog", { name: "Психолог создан" });
    await expect(secret).toBeVisible();
    // Never read or print the initial password; simply verify it's present.
    await expect(secret.getByRole("textbox", { name: "Одноразовые данные" })).not.toHaveValue("");
    await secret.getByRole("checkbox", {
      name: "Я сохранил данные в безопасном месте",
    }).check();
    await secret.getByRole("button", { name: "Готово" }).click();

    await page.getByRole("textbox", { name: "Поиск по имени" }).fill(psychologistLogin);
    await page.getByRole("button", { name: "Найти" }).click();
    await expect(page.getByText(psychologistLogin, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /^Изменить / }).first().click();
    const edit = page.getByRole("dialog", { name: "Редактировать пользователя" });
    await edit.getByRole("textbox", { name: "Имя" }).fill("Психолог-Тест");
    await edit.getByRole("button", { name: "Сохранить" }).click();
    await expect(edit).toHaveCount(0);
  });

  test("Создание категории обращений", async ({ page }) => {
    await openAdminPage(page, "/categories", "Категории обращений");
    await page.getByRole("button", { name: "Добавить категорию" }).click();
    const dialog = page.getByRole("dialog", { name: "Новая категория" });
    await dialog.getByRole("textbox", { name: "Название" }).fill(categoryName);
    await dialog.getByRole("textbox", { name: "Код" }).fill(categoryCode);
    await dialog.getByRole("combobox", { name: /Приоритет по умолчанию/ }).selectOption("NORMAL");
    await dialog.getByRole("button", { name: "Сохранить" }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole("textbox", { name: "Поиск", exact: true }).fill(categoryCode);
    await page.getByRole("button", { name: "Найти" }).click();
    await expect(page.getByText(categoryName, { exact: true })).toBeVisible();
  });
});
