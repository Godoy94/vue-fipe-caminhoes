import type { Ano, Consulta, Marca, Modelo, PrecoFipe } from "../types/fipe";

/** Converte "R$ 22.162,00" em 22162. */
export function parseValor(valor: string): number {
  const limpo = valor.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(limpo);
  return Number.isFinite(n) ? n : 0;
}

export function formatBRL(valor: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

export function formatPercent(valor: number, digits = 1): string {
  const sinal = valor > 0 ? "+" : "";
  return `${sinal}${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(valor)}%`;
}

export function formatAnoModelo(ano: number): string {
  return ano >= 32000 ? "Zero km" : String(ano);
}

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function ordenarMarcas(marcas: Marca[]): Marca[] {
  return [...marcas].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
}

export function filtrarModelos(modelos: Modelo[], termo: string): Modelo[] {
  const t = normalizar(termo);
  const ordenados = [...modelos].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  if (!t) return ordenados;
  return ordenados.filter((m) => normalizar(m.nome).includes(t));
}

/** Anos mais novos primeiro; "Zero km" (32000) fica no topo. */
export function ordenarAnos(anos: Ano[]): Ano[] {
  return [...anos].sort((a, b) => Number(b.codigo.split("-")[0]) - Number(a.codigo.split("-")[0]));
}

export function consultaId(marca: string, modelo: number | string, ano: string): string {
  return `${marca}-${modelo}-${ano}`;
}

export function criarConsulta(
  preco: PrecoFipe,
  ids: { marcaCodigo: string; modeloCodigo: number; anoCodigo: string },
  agora: Date = new Date(),
): Consulta {
  return {
    id: consultaId(ids.marcaCodigo, ids.modeloCodigo, ids.anoCodigo),
    ...ids,
    marca: preco.Marca,
    modelo: preco.Modelo.trim(),
    anoModelo: preco.AnoModelo,
    combustivel: preco.Combustivel,
    valor: preco.Valor,
    valorNumero: parseValor(preco.Valor),
    codigoFipe: preco.CodigoFipe,
    mesReferencia: preco.MesReferencia.trim(),
    consultadoEm: agora.toISOString(),
  };
}

export function adicionarHistorico(historico: Consulta[], consulta: Consulta, limite = 12): Consulta[] {
  return [consulta, ...historico.filter((h) => h.id !== consulta.id)].slice(0, limite);
}

export function alternarComparador(lista: Consulta[], consulta: Consulta, limite = 4): Consulta[] {
  if (lista.some((c) => c.id === consulta.id)) return lista.filter((c) => c.id !== consulta.id);
  if (lista.length >= limite) return lista;
  return [...lista, consulta];
}

export interface ComparacaoItem extends Consulta {
  diferencaMaisBarata: number;
  percentualMaisBarata: number;
  maisBarata: boolean;
  maisCara: boolean;
}

export function compararConsultas(lista: Consulta[]): ComparacaoItem[] {
  if (lista.length === 0) return [];
  const valores = lista.map((c) => c.valorNumero);
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  return lista.map((c) => ({
    ...c,
    diferencaMaisBarata: c.valorNumero - min,
    percentualMaisBarata: min === 0 ? 0 : ((c.valorNumero - min) / min) * 100,
    maisBarata: lista.length > 1 && c.valorNumero === min && min !== max,
    maisCara: lista.length > 1 && c.valorNumero === max && min !== max,
  }));
}

export function formatarDataHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(d);
}

export function alternarFavorito(favoritos: Consulta[], consulta: Consulta): Consulta[] {
  if (favoritos.some((f) => f.id === consulta.id)) return favoritos.filter((f) => f.id !== consulta.id);
  return [consulta, ...favoritos];
}

export function removerPorId(lista: Consulta[], id: string): Consulta[] {
  return lista.filter((c) => c.id !== id);
}

/** Média dos valores das consultas informadas. */
export function mediaValores(lista: Consulta[]): number {
  if (lista.length === 0) return 0;
  return lista.reduce((acc, c) => acc + c.valorNumero, 0) / lista.length;
}

/** Descreve o combustível com a sigla quando disponível. */
export function descreverCombustivel(combustivel: string, sigla?: string): string {
  if (!combustivel) return "Não informado";
  return sigla ? `${combustivel} (${sigla})` : combustivel;
}
