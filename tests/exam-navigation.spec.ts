import { test, expect, type Page } from "@playwright/test";

async function start(page: Page) {
  await page.getByRole("button", { name: "Genereaza cod" }).click();
  const code = await page.locator("span.font-extrabold").first().innerText();
  await page.getByRole("textbox").fill(code);
  await page.getByRole("button", { name: "Începe testul" }).click();
  await expect(page.getByRole("radio").first()).toBeVisible();
}

async function save(page: Page) {
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Salvare raspuns" }).click();
  await expect(page.getByRole("dialog")).toContainText("Salvam raspunsul dat");
  await page.getByRole("dialog").getByRole("button", { name: "Da", exact: true }).click();
}

test("back can be cancelled; abandoning and restarting permits saving even with native dialogs suppressed", async ({ page }) => {
  await page.addInitScript(() => { window.confirm = () => false; });
  const questions = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1, source_no: String(i + 1), text: `Question ${i + 1}`,
    answers: [{ key: "a", text: "Answer A" }, { key: "b", text: "Answer B" }],
    correct: "a", images: [],
  }));
  await page.route("**/rest/v1/question_bank**", route => route.fulfill({
    json: questions, headers: { "content-range": "0-19/20", "access-control-expose-headers": "content-range" },
  }));
  await page.goto("/atestate/#/selectie-candidat?atestat=sofer-taxi");
  await start(page);
  await save(page);
  await expect(page.getByText("Ramase: 19", { exact: true })).toBeVisible();
  await page.getByRole("radio").first().check();
  await page.evaluate(() => history.back());
  await expect(page.getByRole("dialog")).toContainText("Vei pierde progresul actual.");
  await page.getByRole("button", { name: "Nu", exact: true }).click();
  await expect(page).toHaveURL(/\/examen\?/);
  await expect(page.getByText("Ramase: 19", { exact: true })).toBeVisible();
  await expect(page.getByRole("radio").first()).toBeChecked();
  await save(page);
  await expect(page.getByText("Ramase: 18", { exact: true })).toBeVisible();

  for (let attempt = 0; attempt < 2; attempt++) {
    await page.evaluate(() => history.back());
    await page.getByRole("dialog").getByRole("button", { name: "Da", exact: true }).click();
    await expect(page).toHaveURL(/selectie-candidat/);
    await expect(page.getByRole("textbox")).toHaveValue("");
    await start(page);
    await expect(page.getByText("Ramase: 20", { exact: true })).toBeVisible();
    await expect(page.getByRole("radio").first()).not.toBeChecked();
    await expect(page.getByText("00 : 20 : 00", { exact: true })).toBeVisible();
    await save(page);
    await expect(page.getByText("Ramase: 19", { exact: true })).toBeVisible();
  }
  await page.getByRole("button", { name: "Finalizare examen" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Da", exact: true }).click();
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(/selectie-candidat/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
