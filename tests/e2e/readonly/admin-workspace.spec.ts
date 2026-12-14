import { test, expect, openAdminPage, closeDialog, annotateEmpty } from "../helpers/admin-fixtures";

test("Обращения ADMIN: фильтры, обновление и карточка метаданных", async ({ page }, info) => {
  await openAdminPage(page, "/tickets/admin", "Обращения");
  for (const label of ["Категория", "Тип", "Статус", "Приоритет"]) {
    await expect(page.getByRole("combobox", { name: label })).toBeVisible();
  }
  await page.getByRole("combobox", { name: "Приоритет" }).selectOption("HIGH");
  await page.getByRole("combobox", { name: "Приоритет" }).selectOption("");
  await page.getByRole("button", { name: "Обновить" }).click();
  const detail = page.getByRole("button", { name: "Открыть" }).first();
  if (await detail.count()) {
    await detail.click();
    const dialog = page.getByRole("dialog", { name: "Карточка обращения" });
    await expect(dialog).toBeVisible();
    // ADMIN must not see the confidential chat or note-writing tab.
    await expect(dialog.getByRole("button", { name: "Переписка" })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Мои заметки" })).toHaveCount(0);
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Административные обращения");
  }
});

test("Расписание ADMIN: переключение вкладок и открытие формы слота", async ({ page }) => {
  await openAdminPage(page, "/appointments/admin", "Расписание");
  await expect(page.getByRole("button", { name: "Временные слоты" })).toBeVisible();
  await page.getByRole("button", { name: "Все записи" }).click();
  await expect(page.getByRole("button", { name: "Все записи" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Временные слоты" }).click();
  await page.getByRole("button", { name: /Добавить слот/ }).click();
  const dialog = page.getByRole("dialog", { name: "Новый слот" });
  await expect(dialog.locator('input[name="startsAt"]')).toBeVisible();
  await expect(dialog.getByRole("combobox", { name: "Психолог" })).toBeVisible();
  await closeDialog(page);
});

test("Аналитика ADMIN: период и статистические блоки", async ({ page }) => {
  await openAdminPage(page, "/analytics", "Аналитика");
  const month = page.locator('input[type="month"]');
  await expect(month).toBeVisible();
  await expect(month).not.toHaveValue("");
  await expect(page.getByRole("heading", { name: "Статусы обращений" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Категории" })).toBeVisible();
});

test("Аудит ADMIN: фильтрация, сброс, карточка записи", async ({ page }, info) => {
  await openAdminPage(page, "/audit", "Журнал действий");
  await page.getByRole("textbox", { name: "Действие" }).fill("users.create_psychologist");
  await page.getByRole("button", { name: "Применить" }).click();
  await page.getByRole("button", { name: "Сбросить" }).click();
  await expect(page.getByRole("textbox", { name: "Действие" })).toHaveValue("");
  const details = page.getByRole("button", { name: "Открыть" }).first();
  if (await details.count()) {
    await details.click();
    await expect(page.getByRole("dialog", { name: "Запись аудита" })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Журнал аудита");
  }
});

test("Личные обращения ADMIN: новая форма без отправки", async ({ page }, info) => {
  await openAdminPage(page, "/tickets/mine", "Мои обращения");
  const create = page.getByRole("button", { name: "Новое обращение" });
  if (await create.isEnabled()) {
    await create.click();
    await expect(page.getByRole("dialog", { name: "Новое обращение" })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Нет активных категорий для создания обращения");
  }
});

test("Консультации ADMIN: переход между моими записями и свободным временем", async ({ page }) => {
  await openAdminPage(page, "/appointments/mine", "Консультации");
  await page.getByRole("button", { name: "Свободное время" }).click();
  await expect(page.getByRole("button", { name: "Свободное время" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Мои записи" }).click();
  await expect(page.getByRole("button", { name: "Мои записи" })).toHaveAttribute("aria-pressed", "true");
});
