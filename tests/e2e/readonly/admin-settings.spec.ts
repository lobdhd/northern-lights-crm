import { test, expect, openAdminPage } from "../helpers/admin-fixtures";

test("Настройки ADMIN: профиль, безопасность, сессии (без смены пароля и выхода)", async ({ page }) => {
  await openAdminPage(page, "/settings", "Настройки");
  await expect(page.getByRole("heading", { name: "Учётная запись" })).toBeVisible();
  await page.getByRole("button", { name: "Безопасность" }).click();
  await expect(page.getByRole("heading", { name: "Смена пароля" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Двухфакторная авторизация" })).toBeVisible();
  await page.getByRole("button", { name: "Сессии" }).click();
  await expect(page.getByRole("button", { name: "Обновить" })).toBeVisible();
  await page.getByRole("button", { name: "Профиль", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Учётная запись" })).toBeVisible();
});
