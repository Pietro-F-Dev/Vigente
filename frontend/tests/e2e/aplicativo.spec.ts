import { expect } from "@playwright/test";
import { createCompany, sideScroll, test } from "./helpers";

test("o navegador aceita instalar", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  const client = await context.newCDPSession(page);
  const { installabilityErrors } = await client.send("Page.getInstallabilityErrors");
  // As janelas de teste são anônimas, e nelas o navegador nunca instala.
  expect(installabilityErrors.map(({ errorId }) => errorId).filter((id) => id !== "in-incognito")).toEqual([]);

  const manifest = await (await page.request.get("/manifest.webmanifest")).json();
  for (const { src, sizes } of [...manifest.icons, ...manifest.screenshots]) {
    const image = await (await page.request.get(src)).body();
    // Largura e altura ficam em posições fixas de todo PNG.
    expect(`${image.readUInt32BE(16)}x${image.readUInt32BE(20)}`, src).toBe(sizes);
  }
});

test("o botão usa o aviso do navegador, e sem ele ensina o caminho", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Instalar aplicativo" });
  await button.click();
  await expect(page.getByText("Abra este site no Chrome ou no Edge.")).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
  await page.evaluate(() => {
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: async () => void (document.title = "pediu para instalar"),
    });
    window.dispatchEvent(event);
  });
  await expect(page.getByText("Abra este site no Chrome ou no Edge.")).toHaveCount(0);
  await button.click();
  await expect(page).toHaveTitle("pediu para instalar");
});

test("sem internet aparece um aviso, e nenhum dado fica guardado no aparelho", async ({ page, context }) => {
  await createCompany(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.goto("/conta");
  await expect(page.getByRole("button", { name: "Instalar aplicativo" })).toBeVisible();
  const saved = await page.evaluate(async () => {
    const names = await caches.keys();
    const requests = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return requests.flat().map(({ url }) => new URL(url).pathname);
  });
  expect(saved).toEqual(["/sem-internet.html"]);
  // O sinal de "voltou" do navegador pode chegar antes de a rede funcionar. Aqui ele nem chega.
  await page.addInitScript(() => window.addEventListener("online", (event) => event.stopImmediatePropagation(), true));
  await context.setOffline(true);
  await page.goto("/painel");
  await expect(page.getByRole("heading", { name: "Você está sem internet" })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/Seu papel/)).toBeVisible();
});
