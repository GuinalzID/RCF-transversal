/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 / FT-008 · licença pendente */
import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
test("apoio livre, troca de faixa e dispensa antes da simulação", async ({
  page,
  browserName,
}) => {
  await page.goto("/portal/");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Ir ao conteúdo")).toBeFocused();
  const botao = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await botao("Revisar renovação").click();
  await botao("Apoio voluntário").click();
  const valor = page.getByLabel("Valor em reais");
  const revisar = botao("Revisar contribuição");
  await expect(page.locator("input:checked")).toHaveCount(0);
  await expect(revisar).toBeDisabled();
  await valor.fill("0,99");
  await page.getByLabel("Receber o benefício da faixa").check();
  await expect(revisar).toBeDisabled();
  await valor.fill("1,00");
  await revisar.click();
  await expect(page.getByRole("heading", { name: /Total de/ })).toBeFocused();
  await valor.fill("15,00");
  await expect(botao("Simular contribuição")).toHaveCount(0);
  await expect(page.locator("#faixa")).toContainText("1 ano");
  await revisar.click();
  await expect(
    page.getByRole("heading", { name: /Total de.*15,00/ }),
  ).toBeFocused();
  await valor.fill("14,99");
  await expect(valor).toHaveValue("14,99");
  await expect(page.locator("#faixa")).toContainText("1 mês");
  await expect(botao("Simular contribuição")).toHaveCount(0);
  await page.getByLabel("Doar sem benefícios").check();
  await expect(valor).toHaveValue("14,99");
  await revisar.click();
  for (const tema of ["claro", "escuro"]) {
    if (tema === "escuro") await botao("Tema escuro").click();
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 768 ? 420 : 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (browserName === "chromium" && [320, 1440].includes(width))
        await page.screenshot({
          path: "dist/capturas/apoio-" + tema + width + ".png",
          fullPage: true,
        });
    }
    if (browserName === "chromium") {
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(audit.violations.map((v) => [v.id, v.nodes[0].target])).toEqual(
        [],
      );
    }
  }
  await botao("Simular contribuição").press("Enter");
  await expect(page.getByText(/Nenhuma cobrança foi feita/)).toBeVisible();
  await botao("Voltar ao produto").click();
  await botao("Apoio voluntário").click();
  await page.getByText("Exemplo de ação sem pagamento").click();
  await botao("Simular prova verificada").click();
  await expect(page.getByText(/Prova simulada aceita/)).toBeVisible();
  await botao("Continuar sem contribuir").click();
  await expect(page.getByText("Acesso atual")).toBeVisible();
});
