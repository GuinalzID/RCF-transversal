/* assinaturas-api · https://github.com/jcempro/assinaturas-api · RCF.md · FT-002 / FT-008 · licença pendente */
import { it, expect } from "vitest";
import { faixaPara, compativel, centavos } from "../src/dominio/apoio";
import { validar } from "../src/sdk/validacao";
import type { Modelos } from "../src/sdk/tipos";
const p: Modelos["PoliticaApoio"] = {
  versaoPolitica: 1,
  moeda: "BRL",
  finalidade: "Teste",
  gratuito: "Leitura",
  uso: "Arquivo",
  devolucao: "Atendimento",
  contestacao: "Atendimento",
  meios: [{ meio: "pix", minimo: 1, maximo: 5000 }],
  faixas: [
    { piso: 100, periodo: "mensal", recurso: "arquivo" },
    { piso: 1500, periodo: "anual", recurso: "arquivo" },
  ],
};
const a: Modelos["Apoiar"] = {
  versaoPolitica: 1,
  moeda: "BRL",
  meio: "pix",
  valorMenor: 100,
  escolha: "receber",
  aceite: "a".repeat(64),
  confirmar: true,
};
it.each([
  [99, 0],
  [100, 100],
  [1499, 100],
  [1500, 1500],
  [1501, 1500],
  [5000, 1500],
])("resolve %i e preserva a dispensa", (valorMenor, piso) => {
  expect(faixaPara(p, valorMenor)?.piso ?? 0).toBe(piso);
  expect(compativel(p, { ...a, valorMenor, escolha: "dispensar" })).toBe(true);
  expect(compativel(p, { ...a, valorMenor, piso })).toBe(piso !== 0);
  expect(
    compativel(p, { ...a, valorMenor, piso: piso === 100 ? 1500 : 100 }),
  ).toBe(false);
});
it("recusa aceite parcial, teto do meio, versão antiga, fração e opção contraditória", () => {
  expect(validar("PoliticaApoio", p)).toBe(true);
  for (const valorMenor of [0, -1, 1.1, 5001, Infinity])
    expect(compativel(p, { ...a, escolha: "dispensar", valorMenor })).toBe(
      false,
    );
  expect(compativel(p, { ...a, piso: 100, versaoPolitica: 2 })).toBe(false);
  expect(compativel(p, { ...a, piso: 100, escolha: "dispensar" })).toBe(false);
  for (const patch of [
    { confirmar: false },
    { moeda: "USD" },
    { escolha: undefined },
    { extra: true },
    { valorMenor: 1.01 },
  ])
    expect(validar("Apoiar", { ...a, ...patch })).toBe(false);
  expect(
    faixaPara(
      {
        ...p,
        faixas: [p.faixas[0], { ...p.faixas[0], piso: 450 }, p.faixas[1]],
      },
      1499,
    )?.piso,
  ).toBe(450);
});
it("interpreta centavos exatos", () => {
  expect(
    ["0,99", "1", "14.99", "15,0", "15,01", "1e1", "1,999", "-3", ""].map(
      centavos,
    ),
  ).toEqual([99, 100, 1499, 1500, 1501, 0, 0, 0, 0]);
});
