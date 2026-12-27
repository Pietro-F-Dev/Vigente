import { expect, type Page } from "@playwright/test";
import { createCompany, newPerson, sideScroll, test } from "./helpers";

async function subscribe(page: Page, name = "Pro") {
  await page.goto("/empresa");
  await page.getByRole("button", { name: `Assinar o ${name}` }).click();
  await expect(page.getByRole("heading", { name: `Assinar o plano ${name}` })).toBeVisible();
}

test("recusado não muda o plano, e o cartão aprovado assina", async ({ page }) => {
  await createCompany(page);
  await subscribe(page);
  expect(await sideScroll(page)).toBe(0);
  // Nenhum campo aceita um número digitado.
  await expect(page.locator("main input:not([type=hidden]):not([type=radio])")).toHaveCount(0);
  await page.getByRole("radio", { name: /0002/ }).check();
  await page.getByRole("button", { name: /^Pagar/ }).click();
  await expect(page.getByText(/O banco recusou o cartão/)).toBeVisible();
  await page.getByRole("radio", { name: /4242/ }).check();
  await page.getByRole("button", { name: /^Pagar/ }).click();
  await expect(page.getByRole("heading", { name: "Pagamento aprovado" })).toBeVisible();
  await page.getByRole("link", { name: "Voltar para Empresa" }).click();
  await expect(page.getByText("1 de 10")).toBeVisible();
  await expect(page.getByRole("list", { name: "Pagamentos" }).getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Voltar ao Grátis" }).click();
  await expect(page.getByText("1 de 2", { exact: true })).toBeVisible();
});

test("o banco pede confirmação, e negar volta para a escolha do cartão", async ({ page }) => {
  await createCompany(page);
  await subscribe(page, "Empresa");
  for (const answer of ["Não autorizar", "Autorizar"]) {
    await page.getByRole("radio", { name: /3155/ }).check();
    await page.getByRole("button", { name: /^Pagar/ }).click();
    await page.getByRole("button", { name: answer, exact: true }).click();
    if (answer === "Não autorizar") await expect(page.getByText("Escolha um cartão de teste")).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Pagamento aprovado" })).toBeVisible();
});

test("outra empresa não abre o pagamento", async ({ page, browser }) => {
  await createCompany(page);
  await subscribe(page);
  const thief = await newPerson(browser, page);
  await createCompany(thief, "Outra");
  await thief.goto(page.url());
  await expect(thief.getByRole("button", { name: /^Pagar/ })).toHaveCount(0);
  await expect(thief.getByText("Assinar o plano")).toHaveCount(0);
});
