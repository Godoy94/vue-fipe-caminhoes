import type { Ano, Marca, ModelosResponse, PrecoFipe } from "../types/fipe";

export const FIPE_CAMINHOES_BASE = "https://parallelum.com.br/fipe/api/v1/caminhoes";

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError("Sem conexão com a tabela FIPE. Verifique sua internet e tente novamente.");
  }
  if (response.status === 404) throw new ApiError("Não encontramos dados da FIPE para esta seleção.", 404);
  if (response.status === 429) {
    throw new ApiError("Limite de consultas da FIPE atingido. Aguarde um pouco e tente novamente.", 429);
  }
  if (!response.ok) throw new ApiError(`Erro ${response.status} ao consultar a tabela FIPE.`, response.status);
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError("A resposta da FIPE não é um JSON válido.");
  }
}

export async function fetchMarcas(signal?: AbortSignal): Promise<Marca[]> {
  const data = await getJson<unknown>(`${FIPE_CAMINHOES_BASE}/marcas`, signal);
  if (!Array.isArray(data)) throw new ApiError("Formato inesperado na lista de marcas.");
  return data as Marca[];
}

export async function fetchModelos(marca: string, signal?: AbortSignal): Promise<ModelosResponse> {
  const data = await getJson<ModelosResponse>(`${FIPE_CAMINHOES_BASE}/marcas/${encodeURIComponent(marca)}/modelos`, signal);
  if (!data || !Array.isArray(data.modelos)) throw new ApiError("Formato inesperado na lista de modelos.");
  return data;
}

export async function fetchAnos(marca: string, modelo: number | string, signal?: AbortSignal): Promise<Ano[]> {
  const data = await getJson<unknown>(
    `${FIPE_CAMINHOES_BASE}/marcas/${encodeURIComponent(marca)}/modelos/${encodeURIComponent(String(modelo))}/anos`,
    signal,
  );
  if (!Array.isArray(data)) throw new ApiError("Formato inesperado na lista de anos.");
  return data as Ano[];
}

export async function fetchPreco(
  marca: string,
  modelo: number | string,
  ano: string,
  signal?: AbortSignal,
): Promise<PrecoFipe> {
  const data = await getJson<PrecoFipe>(
    `${FIPE_CAMINHOES_BASE}/marcas/${encodeURIComponent(marca)}/modelos/${encodeURIComponent(String(modelo))}/anos/${encodeURIComponent(ano)}`,
    signal,
  );
  if (!data || typeof data.Valor !== "string") throw new ApiError("Formato inesperado no preço da FIPE.");
  return data;
}
