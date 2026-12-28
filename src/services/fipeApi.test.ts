import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, FIPE_CAMINHOES_BASE, fetchAnos, fetchMarcas, fetchModelos, fetchPreco } from "./fipeApi";
import { mockFipeFetch } from "../test/fixtures";

afterEach(() => vi.unstubAllGlobals());

describe("API FIPE caminhões", () => {
  it("usa a base de caminhões e lista marcas", async () => {
    const fetchMock = mockFipeFetch();
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchMarcas()).toHaveLength(4);
    expect(String(fetchMock.mock.calls[0][0])).toBe(`${FIPE_CAMINHOES_BASE}/marcas`);
    expect(FIPE_CAMINHOES_BASE).toContain("/caminhoes");
  });

  it("lista modelos e anos", async () => {
    vi.stubGlobal("fetch", mockFipeFetch());
    expect((await fetchModelos("109")).modelos).toHaveLength(3);
    expect(await fetchAnos("109", 10432)).toHaveLength(4);
  });

  it("consulta o preço", async () => {
    const fetchMock = mockFipeFetch();
    vi.stubGlobal("fetch", fetchMock);
    const p = await fetchPreco("109", 10432, "32000-3");
    expect(p.Valor).toBe("R$ 851.533,00");
    expect(String(fetchMock.mock.calls[0][0])).toBe(`${FIPE_CAMINHOES_BASE}/marcas/109/modelos/10432/anos/32000-3`);
  });

  it("trata 404", async () => {
    vi.stubGlobal("fetch", mockFipeFetch());
    await expect(fetchPreco("109", 10432, "1990-3")).rejects.toMatchObject({ status: 404 });
  });

  it("trata limite de consultas (429)", async () => {
    vi.stubGlobal("fetch", mockFipeFetch({ limite: true }));
    await expect(fetchModelos("109")).rejects.toThrow(/Limite/);
  });

  it("trata falha de rede", async () => {
    vi.stubGlobal("fetch", mockFipeFetch({ rede: true }));
    await expect(fetchMarcas()).rejects.toThrow(/Sem conexão/);
  });

  it("rejeita formatos inesperados", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }) as unknown as Response));
    await expect(fetchMarcas()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchModelos("109")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchAnos("109", 1)).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPreco("109", 1, "2020-3")).rejects.toBeInstanceOf(ApiError);
  });
});
