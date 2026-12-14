import { test, expect, openAdminPage } from "../helpers/admin-fixtures";

// All routes are taken from src/layouts/config/navigation.ts and AppRouter.tsx.
const adminRoutes: { path: string; heading: string | RegExp }[] = [
  { path: "/dashboard", heading: /^Здравствуйте,/ },
  { path: "/tickets/admin", heading: "Обращения" },
  { path: "/users", heading: "Пользователи" },
  { path: "/students", heading: "Студенты" },
  { path: "/psychologists/manage", heading: "Психологи" },
  { path: "/specialties", heading: "Специальности" },
  { path: "/groups", heading: "Учебные группы" },
  { path: "/categories", heading: "Категории обращений" },
  { path: "/appointments/admin", heading: "Расписание" },
  { path: "/tickets/mine", heading: "Мои обращения" },
  { path: "/appointments/mine", heading: "Консультации" },
  { path: "/psychologists", heading: "Специалисты" },
  { path: "/analytics", heading: "Аналитика" },
  { path: "/audit", heading: "Журнал действий" },
  { path: "/settings", heading: "Настройки" },
];

test.describe("ADMIN — открытие всех доступных экранов", () => {
  for (const { path, heading } of adminRoutes) {
    test(`${path} — экран открывается без JS-ошибок и 5xx`, async ({ page }) => {
      await openAdminPage(page, path, heading);
      await expect(page.locator("#nl-content")).toBeVisible();
      await expect(page.getByRole("heading", { name: "Не удалось подключиться" })).toHaveCount(0);
    });
  }

  test("Sidebar: переход из раздела Пользователи в Категории", async ({ page }) => {
    await openAdminPage(page, "/users", "Пользователи");
    const navigation = page.getByRole("navigation", { name: "Навигация" });
    await expect(navigation).toBeVisible();
    await navigation.getByRole("link", { name: "Категории" }).click();
    await expect(page).toHaveURL(/\/categories$/);
    await expect(page.locator("#nl-content h1")).toHaveText("Категории обращений");
  });
});
