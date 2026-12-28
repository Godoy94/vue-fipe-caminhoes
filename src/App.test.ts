import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.vue";
import { CHAVE_COMPARADOR, CHAVE_FAVORITOS } from "./config";
import { mockFipeFetch } from "./test/fixtures";

async function montar() {
  const w = mount(App);
  for (let i = 0; i < 4; i += 1) await flushPromises();
  return w;
}

async function selecionar(w: Awaited<ReturnType<typeof montar>>, marca: string, modelo: string, ano: string) {
  await w.find('[data-test="sel-marca"]').setValue(marca);
  await flushPromises();
  await w.find('[data-test="sel-modelo"]').setValue(modelo);
  await flushPromises();
  await w.find('[data-test="sel-ano"]').setValue(ano);
  await w.find('[data-test="btn-consultar"]').trigger("submit");
  await w.find("form").trigger("submit");
  await flushPromises();
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", mockFipeFetch());
});

afterEach(() => vi.unstubAllGlobals());

describe("App FIPE caminhões", () => {
  it("pré-carrega a consulta inicial do Actros zero km", async () => {
    const w = await montar();
    expect(w.find("h1").text()).toBe("Consultor FIPE de caminhões");
    expect(w.find('[data-test="stat-marcas"]').text()).toBe("4");
    expect((w.find('[data-test="sel-marca"]').element as HTMLSelectElement).value).toBe("109");
    expect((w.find('[data-test="sel-modelo"]').element as HTMLSelectElement).value).toBe("10432");
    expect((w.find('[data-test="sel-ano"]').element as HTMLSelectElement).value).toBe("32000-3");
    expect(w.find('[data-test="modelo-nome"]').text()).toContain("Actros 2045 LS");
    expect(w.find('[data-test="preco"]').text()).toBe("R$ 851.533,00");
    expect(w.find('[data-test="ano-modelo"]').text()).toBe("Zero km");
    expect(w.find('[data-test="codigo-fipe"]').text()).toBe("509352-0");
    expect(w.find('[data-test="combustivel"]').text()).toBe("Diesel");
    expect(w.find('[data-test="mes-referencia"]').text()).toContain("dezembro de 2026");
    expect(w.findAll('[data-test="historico-item"]')).toHaveLength(1);
  });

  it("mostra Zero km no seletor de anos", async () => {
    const w = await montar();
    const opcoes = w.find('[data-test="sel-ano"]').findAll("option").map((o) => o.text());
    expect(opcoes[1]).toBe("Zero km");
  });

  it("mostra erro ao carregar marcas e tenta novamente", async () => {
    vi.stubGlobal("fetch", mockFipeFetch({ falharMarcas: true }));
    const w = await montar();
    expect(w.find(".state-error").exists()).toBe(true);
    vi.stubGlobal("fetch", mockFipeFetch());
    await w.find(".state-error button").trigger("click");
    for (let i = 0; i < 4; i += 1) await flushPromises();
    expect(w.find('[data-test="preco"]').text()).toBe("R$ 851.533,00");
  });

  it("faz seleção encadeada e consulta outro ano", async () => {
    const w = await montar();
    await w.find('[data-test="sel-ano"]').setValue("2023-3");
    expect(w.find('[data-test="resultado"]').exists()).toBe(false);
    await w.find("form").trigger("submit");
    await flushPromises();
    expect(w.find('[data-test="preco"]').text()).toBe("R$ 551.466,00");
    expect(w.find('[data-test="ano-modelo"]').text()).toBe("2023");
  });

  it("troca de marca recarrega modelos e limpa resultado", async () => {
    const w = await montar();
    await w.find('[data-test="sel-marca"]').setValue("114");
    await flushPromises();
    const modelos = w.find('[data-test="sel-modelo"]').findAll("option").map((o) => o.text());
    expect(modelos.some((t) => t.includes("G-360"))).toBe(true);
    expect(w.find('[data-test="resultado"]').exists()).toBe(false);
    expect(w.find(".state-empty").exists()).toBe(true);
  });

  it("filtra modelos pelo texto", async () => {
    const w = await montar();
    await w.find('[data-test="filtro-modelo"]').setValue("2546");
    const modelos = w.find('[data-test="sel-modelo"]').findAll("option");
    expect(modelos).toHaveLength(2);
    expect(modelos[1].text()).toContain("2546");
  });

  it("consulta Scania pela seleção encadeada", async () => {
    const w = await montar();
    await selecionar(w, "114", "11834", "2026-3");
    expect(w.find('[data-test="modelo-nome"]').text()).toContain("G-360");
    expect(w.find('[data-test="preco"]').text()).toBe("R$ 720.450,00");
  });

  it("mostra erro de limite de consultas", async () => {
    const w = await montar();
    vi.stubGlobal("fetch", mockFipeFetch({ limite: true }));
    await w.find('[data-test="sel-marca"]').setValue("114");
    await flushPromises();
    expect(w.find('[data-test="erro-consulta"]').text()).toContain("Limite");
  });

  it("salva e remove favoritos persistindo no localStorage", async () => {
    const w = await montar();
    await w.find('[data-test="btn-favorito"]').trigger("click");
    expect(w.findAll('[data-test="favoritos-item"]')).toHaveLength(1);
    expect(w.find('[data-test="stat-favoritos"]').text()).toBe("1");
    expect(w.find('[data-test="btn-favorito"]').text()).toContain("Remover dos favoritos");
    await flushPromises();
    expect(JSON.parse(localStorage.getItem(CHAVE_FAVORITOS) ?? "[]")).toHaveLength(1);
    await w.find('[data-test="btn-favorito"]').trigger("click");
    expect(w.findAll('[data-test="favoritos-item"]')).toHaveLength(0);
  });

  it("adiciona consultas ao comparador e mostra diferenças", async () => {
    const w = await montar();
    expect(w.find('[data-test="comparador-vazio"]').exists()).toBe(true);
    await w.find('[data-test="btn-comparar"]').trigger("click");
    await w.find('[data-test="sel-ano"]').setValue("2023-3");
    await w.find("form").trigger("submit");
    await flushPromises();
    await w.find('[data-test="btn-comparar"]').trigger("click");
    const itens = w.findAll('[data-test="item-comparador"]');
    expect(itens).toHaveLength(2);
    expect(w.find('[data-test="stat-comparador"]').text()).toBe("2");
    expect(itens[0].text()).toContain("Mais caro");
    expect(itens[1].text()).toContain("Mais barato");
    expect(w.find('[data-test="media"]').text()).toContain("701.499,50");
    await flushPromises();
    expect(JSON.parse(localStorage.getItem(CHAVE_COMPARADOR) ?? "[]")).toHaveLength(2);
    await w.find('[data-test="limpar-comparador"]').trigger("click");
    expect(w.find('[data-test="comparador-vazio"]').exists()).toBe(true);
  });

  it("reabre uma consulta do histórico", async () => {
    const w = await montar();
    await w.find('[data-test="sel-ano"]').setValue("2026-3");
    await w.find("form").trigger("submit");
    await flushPromises();
    expect(w.findAll('[data-test="historico-item"]')).toHaveLength(2);
    const inicial = w.findAll('[data-test="historico-item"]').find((i) => i.text().includes("Zero km"))!;
    await inicial.find(".link-botao").trigger("click");
    for (let i = 0; i < 4; i += 1) await flushPromises();
    expect(w.find('[data-test="preco"]').text()).toBe("R$ 851.533,00");
    expect((w.find('[data-test="sel-ano"]').element as HTMLSelectElement).value).toBe("32000-3");
  });

  it("carrega favoritos salvos e limpa", async () => {
    localStorage.setItem(
      CHAVE_FAVORITOS,
      JSON.stringify([
        { id: "114-11834-2026-3", marcaCodigo: "114", modeloCodigo: 11834, anoCodigo: "2026-3", marca: "SCANIA", modelo: "G-360 B 6x2 2p (diesel)(E6)", anoModelo: 2026, combustivel: "Diesel", valor: "R$ 720.450,00", valorNumero: 720450, codigoFipe: "513200-4", mesReferencia: "dezembro de 2026", consultadoEm: "" },
      ]),
    );
    const w = await montar();
    expect(w.findAll('[data-test="favoritos-item"]')).toHaveLength(1);
    await w.find('[data-test="favoritos-item"] .link-botao').trigger("click");
    for (let i = 0; i < 4; i += 1) await flushPromises();
    expect(w.find('[data-test="preco"]').text()).toBe("R$ 720.450,00");
    await w.find('[data-test="limpar-favoritos"]').trigger("click");
    expect(w.find('[data-test="favoritos-total"]').text()).toBe("0");
  });

  it("limpa a seleção", async () => {
    const w = await montar();
    await w.find('[data-test="btn-limpar"]').trigger("click");
    await flushPromises();
    expect((w.find('[data-test="sel-marca"]').element as HTMLSelectElement).value).toBe("");
    expect(w.find(".state-empty").exists()).toBe(true);
  });
});
