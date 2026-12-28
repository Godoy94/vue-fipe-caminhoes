import { vi } from "vitest";
import type { Ano, Marca, Modelo, PrecoFipe } from "../types/fipe";

export const marcas: Marca[] = [
  { codigo: "115", nome: "VOLKSWAGEN" },
  { codigo: "109", nome: "MERCEDES-BENZ" },
  { codigo: "114", nome: "SCANIA" },
  { codigo: "116", nome: "VOLVO" },
];

export const modelosMercedes: Modelo[] = [
  { codigo: 10432, nome: "Actros 2045 LS 4x2 2p (diesel)(E6)" },
  { codigo: 5395, nome: "Actros 2546 LS 6x2 2p (diesel)" },
  { codigo: 3302, nome: "1114 3-Eixos 2p (diesel)" },
];

export const modelosScania: Modelo[] = [
  { codigo: 11834, nome: "G-360 B 6x2 2p (diesel)(E6)" },
  { codigo: 9133, nome: "G-340 A 4x2 CNG 2p (GNV)(E5)" },
];

export const modelosOutros: Modelo[] = [{ codigo: 7001, nome: "Constellation 24.280" }];

export const anosActros: Ano[] = [
  { codigo: "2023-3", nome: "2023 Diesel" },
  { codigo: "2026-3", nome: "2026 Diesel" },
  { codigo: "32000-3", nome: "32000 Diesel" },
  { codigo: "2025-3", nome: "2025 Diesel" },
];

function preco(marca: string, modelo: string, valor: string, ano: number, codigo: string, combustivel = "Diesel"): PrecoFipe {
  return {
    TipoVeiculo: 3,
    Valor: valor,
    Marca: marca,
    Modelo: modelo,
    AnoModelo: ano,
    Combustivel: combustivel,
    CodigoFipe: codigo,
    MesReferencia: "dezembro de 2026 ",
    SiglaCombustivel: combustivel === "Diesel" ? "D" : "G",
  };
}

export const precos: Record<string, PrecoFipe> = {
  "109/10432/32000-3": preco("MERCEDES-BENZ", "Actros 2045 LS 4x2 2p (diesel)(E6)", "R$ 851.533,00", 32000, "509352-0"),
  "109/10432/2026-3": preco("MERCEDES-BENZ", "Actros 2045 LS 4x2 2p (diesel)(E6)", "R$ 790.000,00", 2026, "509352-0"),
  "109/10432/2023-3": preco("MERCEDES-BENZ", "Actros 2045 LS 4x2 2p (diesel)(E6)", "R$ 551.466,00", 2023, "509352-0"),
  "109/5395/2023-3": preco("MERCEDES-BENZ", "Actros 2546 LS 6x2 2p (diesel)", "R$ 480.100,00", 2023, "509300-1"),
  "114/11834/2026-3": preco("SCANIA", "G-360 B 6x2 2p (diesel)(E6)", "R$ 720.450,00", 2026, "513200-4"),
  "114/9133/2026-3": preco("SCANIA", "G-340 A 4x2 CNG 2p (GNV)(E5)", "R$ 690.000,00", 2026, "513100-8", "GNV"),
};

export function jsonResponse(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response;
}

export function mockFipeFetch(opcoes: { falharMarcas?: boolean; limite?: boolean; rede?: boolean } = {}) {
  return vi.fn(async (input: string | URL | Request) => {
    if (opcoes.rede) throw new TypeError("Failed to fetch");
    const path = new URL(String(input)).pathname.replace("/fipe/api/v1/caminhoes", "");
    if (path === "/marcas") {
      if (opcoes.falharMarcas) return jsonResponse({}, 500);
      return jsonResponse(marcas);
    }
    if (opcoes.limite) return jsonResponse({}, 429);
    let m = /^\/marcas\/(\d+)\/modelos$/.exec(path);
    if (m) {
      const modelos = m[1] === "109" ? modelosMercedes : m[1] === "114" ? modelosScania : modelosOutros;
      return jsonResponse({ modelos, anos: [] });
    }
    m = /^\/marcas\/(\d+)\/modelos\/(\d+)\/anos$/.exec(path);
    if (m) return jsonResponse(m[2] === "10432" ? anosActros : [{ codigo: "2026-3", nome: "2026 Diesel" }, { codigo: "2023-3", nome: "2023 Diesel" }]);
    m = /^\/marcas\/(\d+)\/modelos\/(\d+)\/anos\/([\w-]+)$/.exec(path);
    if (m) {
      const p = precos[`${m[1]}/${m[2]}/${m[3]}`];
      return p ? jsonResponse(p) : jsonResponse({ error: "não encontrado" }, 404);
    }
    return jsonResponse({}, 404);
  });
}
