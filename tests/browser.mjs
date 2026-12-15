import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir(".impeccable/review", { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.setDefaultTimeout(12000);
page.on('console',msg=>{if(msg.type()==='error')console.log('browser:',msg.text())});
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://127.0.0.1:3000");
await page
  .getByRole("heading", { name: "A próxima história.", exact: false })
  .waitFor();
await page.evaluate(() => document.fonts.ready);
await page.screenshot({
  path: ".impeccable/review/desktop.png",
  fullPage: true,
});
await page.getByRole("link", { name: "Ver motocicletas", exact: true }).click();
await page.getByLabel("Modelo ou marca").fill("Fazer");
await expect(page.locator(".bike-card")).toHaveCount(1);
await page.getByLabel("Modelo ou marca").fill("Não existe");
await page.getByText("Nenhum resultado encontrado").waitFor();
await page.getByRole("button", { name: "Limpar filtros" }).click();
await expect(page.locator(".bike-card")).toHaveCount(6);
await page.goto("http://127.0.0.1:3000/acesso");
await page.getByRole("button", { name: "Revisar como gestor" }).click();
await page
  .getByRole("heading", { name: "Seu negócio, por inteiro." })
  .waitFor();
await page.screenshot({
  path: ".impeccable/review/dashboard.png",
  fullPage: true,
});
await page.getByRole("link", { name: "Vendas e trocas", exact: true }).click();
await page
  .getByRole("button", { name: "Registrar venda", exact: true })
  .click();
await page.locator('select[name="bikeId"]').selectOption("demo-1");
await page.getByLabel("Cliente", { exact: true }).fill("Cliente teste");
await page.getByLabel("Valor final negociado (R$)").fill("18000");
await page.getByRole("button", { name: "Registrar venda na revisão" }).click();
await page.getByText("Pendente", { exact: true }).waitFor();
await page.getByRole("button", { name: "Confirmar recebimento" }).click();
await page.getByText("Confirmado", { exact: true }).waitFor();
await page.getByRole("link", { name: "Relatórios", exact: true }).click();
await page.getByRole("heading", { name: "Relatórios", exact: true }).waitFor();
assert.match(await page.locator(".metrics").innerText(), /18\.000/);
const downloadPromise = page.waitForEvent("download");
await page.getByRole("button", { name: "Exportar PDF" }).click();
const download = await downloadPromise;
await download.saveAs(".impeccable/review/relatorio.pdf");
await page.getByRole("link", { name: "Vendas e trocas", exact: true }).click();
await page.getByRole("button", { name: "Reverter", exact: true }).click();
await page.getByLabel("Motivo obrigatório").fill("Desistência de exemplo");
await page.getByRole("button", { name: "Confirmar reversão" }).click();
await page.getByText("Cancelada", { exact: true }).waitFor();
await page.getByLabel("Perfil de revisão").selectOption("seller");
assert.equal(
  await page.getByRole("link", { name: "Configurações", exact: true }).count(),
  0,
);
await page.getByLabel("Perfil de revisão").selectOption("owner");
await page.getByRole("link", { name: "Estoque", exact: true }).click();
await page
  .getByRole("button", { name: "Cadastrar motocicleta", exact: true })
  .click();
await page.getByLabel("Marca", { exact: true }).fill("Teste");
await page.getByLabel("Modelo", { exact: true }).fill("Unidade nova");
await page.getByLabel("Cor", { exact: true }).fill("Preta");
await page.getByLabel("Preço anunciado (R$)").fill("15000");
await page
  .getByRole("button", { name: "Salvar motocicleta na revisão" })
  .click();
await page.getByRole("cell", { name: "Teste Unidade nova" }).waitFor();
await page.getByRole("link", { name: "Ver catálogo", exact: true }).click();
await page.getByLabel("O que você procura?", {exact:true}).fill("Unidade nova");
await page.getByRole("button", { name: "Buscar motocicletas", exact: true }).click();
await expect(page.locator(".bike-card")).toHaveCount(1);
await page.getByRole("button", {name:"Limpar filtros"}).click();
await expect(page.locator(".bike-card")).toHaveCount(7);
const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
mobile.on("pageerror", (e) => errors.push(e.message));
await mobile.goto("http://127.0.0.1:3000");
await mobile.evaluate(() => document.fonts.ready);
await mobile.screenshot({
  path: ".impeccable/review/mobile.png",
  fullPage: true,
});
assert.equal(
  await mobile.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  ),
  false,
);
await mobile.getByRole("button", { name: "Abrir menu" }).click();
await mobile.getByRole("link", { name: "Motocicletas", exact: true }).click();
await mobile.getByRole("button", { name: "Filtros", exact: true }).click();
await mobile.getByLabel("Modelo ou marca").fill("Biz");
await expect(mobile.locator(".bike-card")).toHaveCount(1);
await mobile.goto("http://127.0.0.1:3000/painel");
await mobile.getByRole('heading',{name:'Seu negócio, por inteiro.'}).waitFor();
await mobile.evaluate(()=>document.fonts.ready);
await mobile.screenshot({
  path: ".impeccable/review/dashboard-mobile.png",
  fullPage: true,
});
assert.equal(
  await mobile.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  ),
  false,
);
assert.deepEqual(errors, []);
console.log(
  "Browser OK: desktop/mobile, catalog filters, sale, confirmation, PDF, reversal, role navigation, motorcycle creation, overflow.",
);
await browser.close();
