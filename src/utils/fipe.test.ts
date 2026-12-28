import { describe, expect, it } from "vitest";
import {
  adicionarHistorico,
  alternarComparador,
  alternarFavorito,
  compararConsultas,
  criarConsulta,
  descreverCombustivel,
  filtrarModelos,
  formatAnoModelo,
  formatBRL,
  formatPercent,
  mediaValores,
  normalizar,
  ordenarAnos,
  ordenarMarcas,
  parseValor,
  removerPorId,
} from "./fipe";
import { anosActros, marcas, modelosMercedes, precos } from "../test/fixtures";

const actrosZero = criarConsulta(precos["109/10432/32000-3"], { marcaCodigo: "109", modeloCodigo: 10432, anoCodigo: "32000-3" }, new Date("2026-12-27T12:00:00Z"));
const actros2023 = criarConsulta(precos["109/10432/2023-3"], { marcaCodigo: "109", modeloCodigo: 10432, anoCodigo: "2023-3" });
const scania = criarConsulta(precos["114/11834/2026-3"], { marcaCodigo: "114", modeloCodigo: 11834, anoCodigo: "2026-3" });

describe("valores", () => {
  it("converte valores em reais para número", () => {
    expect(parseValor("R$ 851.533,00")).toBe(851533);
    expect(parseValor("R$ 1.234,56")).toBeCloseTo(1234.56);
    expect(parseValor("abc")).toBe(0);
  });

  it("formata moeda e percentual", () => {
    expect(formatBRL(1234.5)).toContain("1.234,50");
    expect(formatPercent(12.345)).toBe("+12,3%");
    expect(formatPercent(-3)).toBe("-3,0%");
  });

  it("mostra Zero km para ano 32000", () => {
    expect(formatAnoModelo(32000)).toBe("Zero km");
    expect(formatAnoModelo(2023)).toBe("2023");
  });
});

describe("listas", () => {
  it("ordena marcas alfabeticamente", () => {
    expect(ordenarMarcas(marcas).map((m) => m.nome)).toEqual(["MERCEDES-BENZ", "SCANIA", "VOLKSWAGEN", "VOLVO"]);
  });

  it("filtra modelos ignorando acentos e ordena", () => {
    expect(normalizar(" Ônibus ")).toBe("onibus");
    expect(filtrarModelos(modelosMercedes, "actros")).toHaveLength(2);
    expect(filtrarModelos(modelosMercedes, "")[0].nome).toBe("1114 3-Eixos 2p (diesel)");
  });

  it("ordena anos com Zero km no topo", () => {
    expect(ordenarAnos(anosActros).map((a) => a.codigo)).toEqual(["32000-3", "2026-3", "2025-3", "2023-3"]);
  });
});

describe("consultas", () => {
  it("cria consulta a partir do preço", () => {
    expect(actrosZero).toMatchObject({
      id: "109-10432-32000-3",
      marca: "MERCEDES-BENZ",
      valorNumero: 851533,
      codigoFipe: "509352-0",
      mesReferencia: "dezembro de 2026",
      anoModelo: 32000,
    });
    expect(actrosZero.consultadoEm).toBe("2026-12-27T12:00:00.000Z");
  });

  it("adiciona ao histórico sem duplicar e com limite", () => {
    const h = adicionarHistorico(adicionarHistorico([], actrosZero), actros2023);
    expect(h.map((c) => c.id)).toEqual([actros2023.id, actrosZero.id]);
    expect(adicionarHistorico(h, actrosZero).map((c) => c.id)).toEqual([actrosZero.id, actros2023.id]);
    expect(adicionarHistorico(h, scania, 2)).toHaveLength(2);
  });

  it("alterna favoritos e remove por id", () => {
    const f = alternarFavorito([], actrosZero);
    expect(f).toHaveLength(1);
    expect(alternarFavorito(f, actrosZero)).toHaveLength(0);
    expect(removerPorId([actrosZero, scania], scania.id)).toEqual([actrosZero]);
  });

  it("alterna comparador respeitando o limite", () => {
    let c = alternarComparador([], actrosZero, 2);
    c = alternarComparador(c, scania, 2);
    expect(alternarComparador(c, actros2023, 2)).toHaveLength(2);
    expect(alternarComparador(c, scania, 2)).toHaveLength(1);
  });

  it("compara consultas indicando mais barato e mais caro", () => {
    const c = compararConsultas([actrosZero, actros2023, scania]);
    expect(c.find((x) => x.id === actros2023.id)?.maisBarata).toBe(true);
    expect(c.find((x) => x.id === actrosZero.id)?.maisCara).toBe(true);
    const s = c.find((x) => x.id === scania.id)!;
    expect(s.diferencaMaisBarata).toBeCloseTo(720450 - 551466);
    expect(compararConsultas([])).toEqual([]);
    expect(compararConsultas([scania])[0].maisCara).toBe(false);
  });

  it("calcula média e descreve combustível", () => {
    expect(mediaValores([])).toBe(0);
    expect(mediaValores([actros2023, scania])).toBeCloseTo((551466 + 720450) / 2);
    expect(descreverCombustivel("Diesel", "D")).toBe("Diesel (D)");
    expect(descreverCombustivel("")).toBe("Não informado");
  });
});
