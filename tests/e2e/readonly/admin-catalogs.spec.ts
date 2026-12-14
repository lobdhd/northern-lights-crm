import { test, expect, openAdminPage, closeDialog, annotateEmpty } from "../helpers/admin-fixtures";

async function search(page: import("@playwright/test").Page, value: string) {
  await page.getByRole("textbox", { name: "Поиск", exact: true }).fill(value);
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await expect(page.getByRole("button", { name: "Очистить поиск" })).toBeVisible();
  await page.getByRole("button", { name: "Очистить поиск" }).click();
}

test("Специальности: поиск, сортировка, новая форма, редактирование без сохранения", async ({ page }, info) => {
  await openAdminPage(page, "/specialties", "Специальности");
  await search(page, "__e2e_nonexistent_specialty__");
  await page.getByRole("combobox", { name: "Статус" }).selectOption("active");
  await page.getByRole("combobox", { name: "Статус" }).selectOption("all");
  await page.getByRole("combobox", { name: "Сортировка" }).selectOption("code");
  await page.getByRole("button", { name: "Добавить специальность" }).click();
  const dialog = page.getByRole("dialog", { name: "Новая специальность" });
  await expect(dialog.getByRole("textbox", { name: /Код специальности/ })).toBeVisible();
  await dialog.getByRole("textbox", { name: /Код специальности/ }).fill("E2E00001");
  await dialog.getByRole("textbox", { name: /Название/ }).fill("Тест без сохранения");
  await closeDialog(page);

  const edit = page.getByRole("button", { name: /^Редактировать / }).first();
  if (await edit.count()) {
    await edit.click();
    await expect(page.getByRole("dialog", { name: "Редактирование специальности" })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Специальности");
  }

  const toggle = page.getByRole("button", { name: /^(Отключить|Восстановить) / }).first();
  if (await toggle.count() && await toggle.isEnabled()) {
    await toggle.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Отмена" }).click();
  }
});

test("Группы: поиск, фильтры, форма группы без создания", async ({ page }, info) => {
  await openAdminPage(page, "/groups", "Учебные группы");
  await search(page, "__e2e_no_group__");
  await page.getByRole("combobox", { name: "Статус" }).selectOption("active");
  await page.getByRole("combobox", { name: "Статус" }).selectOption("all");
  const create = page.getByRole("button", { name: "Добавить группу" });
  if (await create.isEnabled()) {
    await create.click();
    const dialog = page.getByRole("dialog", { name: "Новая учебная группа" });
    await expect(dialog.getByRole("textbox", { name: /Код группы/ })).toBeVisible();
    await expect(dialog.getByRole("combobox", { name: /Специальность/ })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Нет активной специальности для создания группы");
  }
  const edit = page.getByRole("button", { name: /^Редактировать / }).first();
  if (await edit.count()) {
    await edit.click();
    await expect(page.getByRole("dialog", { name: "Редактирование группы" })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Группы");
  }
  const toggle = page.getByRole("button", { name: /^(Отключить|Восстановить) / }).first();
  if (await toggle.count() && await toggle.isEnabled()) {
    await toggle.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Отмена" }).click();
  }
});

test("Категории: поиск, фильтр приоритета, новая форма и редактирование", async ({ page }, info) => {
  await openAdminPage(page, "/categories", "Категории обращений");
  await search(page, "__e2e_no_category__");
  await page.getByRole("combobox", { name: "Приоритет" }).selectOption("HIGH");
  await page.getByRole("combobox", { name: "Приоритет" }).selectOption("");
  await page.getByRole("button", { name: "Добавить категорию" }).click();
  const dialog = page.getByRole("dialog", { name: "Новая категория" });
  await dialog.getByRole("textbox", { name: "Название" }).fill("Проверка формы без записи");
  await dialog.getByRole("textbox", { name: "Код" }).fill("E2E_NO_WRITE");
  await expect(dialog.getByRole("combobox", { name: /Приоритет по умолчанию/ })).toBeVisible();
  await closeDialog(page);
  const edit = page.getByRole("button", { name: /^Редактировать / }).first();
  if (await edit.count()) {
    await edit.click();
    await expect(page.getByRole("dialog", { name: "Редактировать категорию" })).toBeVisible();
    await closeDialog(page);
  } else {
    annotateEmpty(info, "Категории");
  }
  const toggle = page.getByRole("button", { name: /^(Отключить|Восстановить) / }).first();
  if (await toggle.count() && await toggle.isEnabled()) {
    await toggle.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Отмена" }).click();
  }
});
