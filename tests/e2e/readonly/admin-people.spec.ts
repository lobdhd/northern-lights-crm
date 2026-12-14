import { test, expect, openAdminPage, closeDialog, annotateEmpty } from "../helpers/admin-fixtures";

async function peopleSearch(page: import("@playwright/test").Page) {
  await page.getByRole("textbox", { name: "Поиск по имени" }).fill("__e2e_nonexistent_user__");
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await page.getByRole("button", { name: "Очистить поиск" }).click();
}

test("Пользователи: поиск, роли, создание формы, просмотр и управление без изменений", async ({ page }, info) => {
  await openAdminPage(page, "/users", "Пользователи");
  await peopleSearch(page);
  await page.getByRole("combobox", { name: "Роль" }).selectOption("PSYCHOLOGIST");
  await page.getByRole("combobox", { name: "Роль" }).selectOption("");
  await page.getByRole("button", { name: "Создать психолога" }).click();
  const form = page.getByRole("dialog", { name: "Создать психолога" });
  await form.getByRole("textbox", { name: "Логин" }).fill("e2e_no_write");
  await form.getByRole("textbox", { name: "Фамилия" }).fill("Тест");
  await form.getByRole("textbox", { name: "Имя" }).fill("Проверка");
  await closeDialog(page);
  const detail = page.getByRole("button", { name: /^Подробнее:/ }).first();
  if (await detail.count()) {
    await detail.click();
    await expect(page.getByRole("dialog", { name: "Профиль пользователя" })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Пользователи");
  }
  const manage = page.getByRole("button", { name: "Управлять" }).first();
  if (await manage.count()) {
    await manage.click();
    await expect(page.getByRole("dialog", { name: "Управление доступом" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Завершить все сессии" })).toBeVisible();
    const statusAction = page.getByRole("dialog").getByRole("button", {
      name: /^(Заблокировать|Архивировать|Восстановить доступ)$/,
    }).first();
    if (await statusAction.count()) {
      await statusAction.click();
      await expect(page.getByRole("dialog", { name: "Изменить статус?" })).toBeVisible();
    }
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Нет управляемых не-ADMIN аккаунтов");
  }
});

test("Студенты: поиск, фильтр группы, просмотр карточки, диалог перевода", async ({ page }, info) => {
  await openAdminPage(page, "/students", "Студенты");
  await peopleSearch(page);
  await expect(page.getByRole("combobox", { name: "Группа" })).toBeVisible();
  const detail = page.getByRole("button", { name: /^Подробнее:/ }).first();
  if (await detail.count()) {
    await detail.click();
    await expect(page.getByRole("dialog", { name: "Профиль студента" })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Студенты");
  }
  const transfer = page.getByRole("button", { name: "Перевести" }).first();
  if (await transfer.count() && await transfer.isEnabled()) {
    await transfer.click();
    await expect(page.getByRole("dialog", { name: "Перевести студента" })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Перевод студентов недоступен в текущих данных");
  }
  const verify = page.getByRole("button", {
    name: /^(Подтвердить|Снять подтверждение)$/,
  }).first();
  if (await verify.count() && await verify.isEnabled()) {
    await verify.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await closeDialog(page);
  }
});

test("Психологи: фильтр доступности, детали, профиль и переключатели без сохранения", async ({ page }, info) => {
  await openAdminPage(page, "/psychologists/manage", "Психологи");
  await peopleSearch(page);
  await page.getByRole("combobox", { name: "Обращения" }).selectOption("true");
  await page.getByRole("combobox", { name: "Обращения" }).selectOption("");
  const detail = page.getByRole("button", { name: "Подробнее", exact: true }).first();
  if (await detail.count()) {
    await detail.click();
    await expect(page.getByRole("dialog", { name: "Профиль психолога" })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Психологи");
  }
  const edit = page.getByRole("button", { name: "Редактировать профиль" }).first();
  if (await edit.count()) {
    await edit.click();
    await expect(page.getByRole("dialog", { name: "Редактировать профиль" })).toBeVisible();
    await closeDialog(page);
  }
  const available = page.getByRole("button", { name: "Доступность" }).first();
  if (await available.count()) {
    await available.click();
    await expect(page.getByRole("dialog", { name: "Доступность специалиста" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Принимать обращения/ })).toBeVisible();
    await closeDialog(page);
  }
});
