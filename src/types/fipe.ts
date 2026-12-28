export interface Marca {
  codigo: string;
  nome: string;
}

export interface Modelo {
  codigo: number;
  nome: string;
}

export interface Ano {
  codigo: string;
  nome: string;
}

export interface ModelosResponse {
  modelos: Modelo[];
  anos: Ano[];
}

export interface PrecoFipe {
  TipoVeiculo: number;
  Valor: string;
  Marca: string;
  Modelo: string;
  AnoModelo: number;
  Combustivel: string;
  CodigoFipe: string;
  MesReferencia: string;
  SiglaCombustivel: string;
}

export interface Consulta {
  id: string;
  marcaCodigo: string;
  modeloCodigo: number;
  anoCodigo: string;
  marca: string;
  modelo: string;
  anoModelo: number;
  combustivel: string;
  valor: string;
  valorNumero: number;
  codigoFipe: string;
  mesReferencia: string;
  consultadoEm: string;
}
