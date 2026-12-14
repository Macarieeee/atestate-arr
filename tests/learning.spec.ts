import { test, expect, type Page } from "@playwright/test";
import { getLearningChapters } from "../src/data/learningChapters";
import type { QuestionItem } from "../src/data/questionTypes";

const banks = [
  { category: "ca-marfa", language: "ro", count: 355 },
  { category: "manager-taxi-inchiriere", language: "ro", count: 240 },
  { category: "sofer-inchiriere", language: "ro", count: 187 },
  { category: "sofer-inchiriere", language: "en", count: 187 },
  { category: "sofer-taxi", language: "ro", count: 172 },
  { category: "sofer-taxi", language: "en", count: 172 },
];

function fixtureQuestions(count: number): QuestionItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1, sourceNo: String(index + 1), text: `Question ${index + 1}`,
    answers: [{ key: "a", text: "Answer A" }, { key: "b", text: "Answer B" }],
    correct: "a", images: [],
  }));
}

async function mockBank(page: Page, count: number) {
  const questions = Array.from({ length: count }, (_, index) => ({
    id: index + 1, source_no: String(index + 1), text: `Question ${index + 1}`,
    answers: [{ key: "a", text: "Answer A" }, { key: "b", text: "Answer B" }],
    correct: "a", images: [],
  }));
  await page.route("**/rest/v1/question_bank**", route => route.fulfill({
    json: questions,
    headers: { "content-range": `0-${count - 1}/${count}`, "access-control-expose-headers": "content-range" },
  }));
}

for (const bank of banks) {
  test(`${bank.category} ${bank.language}: start inside a chapter and navigate within it`, async ({ page }) => {
    const english = bank.language === "en";
    await mockBank(page, bank.count);
    await page.goto(`/atestate/#/toate-intrebarile?atestat=${bank.category}&limba=${bank.language}`);
    const chapters = page.getByRole("combobox");
    await expect(chapters).toBeVisible();
    expect(await chapters.locator("option").count()).toBeGreaterThan(2);
    const chapter = getLearningChapters(bank.category, bank.language, fixtureQuestions(bank.count)).find(item => item.questions.length > 1)!;
    await chapters.selectOption(chapter.id);
    await page.getByRole("spinbutton").fill("2");
    await page.getByRole("button", { name: english ? "Start learning" : "Începe învățarea", exact: true }).click();
    await expect(page.getByText(/— 2\//)).toBeVisible();
    await expect(page.getByText(`Question ${chapter.questions[1].id}`, { exact: true })).toBeVisible();
    const previous = page.getByRole("button", { name: english ? "Previous question" : "Întrebarea anterioară", exact: true });
    await previous.click();
    await expect(previous).toBeDisabled();
    await expect(page.getByText(/— 1\//)).toBeVisible();
    await expect(page.getByText(`Question ${chapter.questions[0].id}`, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /^A\.\s*Answer A$/ }).click();
    await page.getByRole("button", { name: english ? "Check answer" : "Verifică răspuns", exact: true }).click();
    await page.getByRole("button", { name: english ? "Next question" : "Întrebarea următoare", exact: true }).click();
    await expect(page.getByText(/— 2\//)).toBeVisible();
    await expect(page.getByRole("button", { name: english ? "Check answer" : "Verifică răspuns", exact: true })).toBeDisabled();
  });
}

test("all-question and chapter positions survive reload independently", async ({ page }) => {
  await mockBank(page, 355);
  await page.goto("/atestate/#/toate-intrebarile?atestat=ca-marfa&limba=ro");
  await page.getByRole("spinbutton").fill("100");
  await page.getByRole("button", { name: "Începe învățarea", exact: true }).click();
  await expect(page.getByText("Question 100", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^A\.\s*Answer A$/ }).click();
  await page.getByRole("button", { name: "Verifică răspuns", exact: true }).click();
  await page.getByRole("button", { name: "Întrebarea următoare", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("spinbutton")).toHaveValue("101");
  await page.getByRole("combobox").selectOption({ index: 2 });
  await expect(page.getByRole("spinbutton")).toHaveValue("1");
  await page.getByRole("spinbutton").fill("5");
  await page.getByRole("button", { name: "Începe învățarea", exact: true }).click();
  await expect(page.getByText("Question 142", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("spinbutton")).toHaveValue("5");
  await page.getByRole("combobox").selectOption("all");
  await expect(page.getByRole("spinbutton")).toHaveValue("101");
  await page.getByRole("button", { name: "Începe învățarea", exact: true }).click();
  await expect(page.getByText("Question 101", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Schimbă capitolul sau întrebarea", exact: true }).click();
  await expect(page.getByRole("spinbutton")).toHaveValue("101");
});

test("invalid starting positions are blocked, including after changing chapters", async ({ page }) => {
  await mockBank(page, 355);
  await page.goto("/atestate/#/toate-intrebarile?atestat=ca-marfa&limba=ro");
  const input = page.getByRole("spinbutton");
  const start = page.getByRole("button", { name: "Începe învățarea", exact: true });
  for (const value of ["", "0", "-1", "356", "1.5"]) {
    await input.fill(value);
    await expect(start).toBeDisabled();
  }
  await input.fill("355");
  await expect(start).toBeEnabled();
  await page.getByRole("combobox").selectOption({ index: 2 });
  await expect(input).toHaveValue("1");
  await input.fill("66");
  await expect(start).toBeDisabled();
  await input.fill("65");
  await start.click();
  await expect(page.getByText("Question 202", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^A\.\s*Answer A$/ }).click();
  await page.getByRole("button", { name: "Verifică răspuns", exact: true }).click();
  await expect(page.getByRole("button", { name: "Întrebarea următoare", exact: true })).toBeDisabled();
});

test("English mobile setup fits viewport and keeps language progress separate", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockBank(page, 187);
  await page.goto("/atestate/#/toate-intrebarile?atestat=sofer-inchiriere&limba=en");
  await expect(page.getByRole("heading", { name: "Learning mode" })).toBeVisible();
  await page.getByLabel("Start at question").fill("100");
  await page.getByRole("button", { name: "Start learning", exact: true }).click();
  await expect(page.getByText("Question 100", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Change chapter or question", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.goto("/atestate/#/toate-intrebarile?atestat=sofer-inchiriere&limba=ro");
  await expect(page.getByRole("spinbutton")).toHaveValue("1");
  await page.goto("/atestate/#/toate-intrebarile?atestat=sofer-inchiriere&limba=en");
  await expect(page.getByRole("spinbutton")).toHaveValue("100");
});


test("legacy chapter progress follows the saved question into its renamed chapter", async ({ page }) => {
  await mockBank(page, 240);
  await page.addInitScript(() => {
    const key = "learning-progress:v1:manager-taxi-inchiriere:ro";
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      scope: "chapter-2", positions: { all: 100, "chapter-2": 115 },
    }));
  });
  await page.goto("/atestate/#/toate-intrebarile?atestat=manager-taxi-inchiriere&limba=ro");
  const chapter = getLearningChapters("manager-taxi-inchiriere", "ro", fixtureQuestions(240))
    .find(item => item.questions.some(question => question.id === 115))!;
  await expect(page.getByRole("combobox")).toHaveValue(chapter.id);
  await expect(page.getByRole("spinbutton")).toHaveValue(String(chapter.questions.findIndex(question => question.id === 115) + 1));
  await page.getByRole("button", { name: "Începe învățarea", exact: true }).click();
  await expect(page.getByText("Question 115", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("combobox")).toHaveValue(chapter.id);
  await page.getByRole("combobox").selectOption("all");
  await expect(page.getByRole("spinbutton")).toHaveValue("100");
  await page.goto("/atestate/#/toate-intrebarile?atestat=sofer-taxi&limba=ro");
  await expect(page.getByRole("spinbutton")).toHaveValue("1");
});
