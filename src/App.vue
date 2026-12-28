<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import ComparadorFipe from "./components/ComparadorFipe.vue";
import ListaConsultas from "./components/ListaConsultas.vue";
import ResultadoFipe from "./components/ResultadoFipe.vue";
import StatePanel from "./components/StatePanel.vue";
import { useLocalStorage } from "./composables/useLocalStorage";
import {
  CHAVE_COMPARADOR,
  CHAVE_FAVORITOS,
  CHAVE_HISTORICO,
  CONSULTA_INICIAL,
  MAX_COMPARADOR,
} from "./config";
import { fetchAnos, fetchMarcas, fetchModelos, fetchPreco } from "./services/fipeApi";
import type { Ano, Consulta, Marca, Modelo } from "./types/fipe";
import {
  adicionarHistorico,
  alternarComparador,
  alternarFavorito,
  criarConsulta,
  filtrarModelos,
  ordenarAnos,
  ordenarMarcas,
  removerPorId,
} from "./utils/fipe";

const marcas = ref<Marca[]>([]);
const modelos = ref<Modelo[]>([]);
const anos = ref<Ano[]>([]);

const marcaSel = ref("");
const modeloSel = ref("");
const anoSel = ref("");
const filtroModelo = ref("");

const marcasLoading = ref(false);
const marcasError = ref("");
const modelosLoading = ref(false);
const anosLoading = ref(false);
const precoLoading = ref(false);
const consultaError = ref("");

const resultado = ref<Consulta | null>(null);
const favoritos = useLocalStorage<Consulta[]>(CHAVE_FAVORITOS, []);
const comparador = useLocalStorage<Consulta[]>(CHAVE_COMPARADOR, []);
const historico = useLocalStorage<Consulta[]>(CHAVE_HISTORICO, []);

const modelosFiltrados = computed(() => filtrarModelos(modelos.value, filtroModelo.value));
const ehFavorito = computed(() => !!resultado.value && favoritos.value.some((f) => f.id === resultado.value?.id));
const noComparador = computed(() => !!resultado.value && comparador.value.some((c) => c.id === resultado.value?.id));
const comparadorCheio = computed(() => comparador.value.length >= MAX_COMPARADOR);
const podeConsultar = computed(() => !!marcaSel.value && !!modeloSel.value && !!anoSel.value && !precoLoading.value);
const mesReferencia = computed(() => resultado.value?.mesReferencia ?? historico.value[0]?.mesReferencia ?? "");

let restaurando = false;

function msg(err: unknown): string {
  return err instanceof Error ? err.message : "Ocorreu um erro inesperado.";
}

async function carregarMarcas() {
  marcasLoading.value = true;
  marcasError.value = "";
  try {
    marcas.value = ordenarMarcas(await fetchMarcas());
  } catch (err) {
    marcasError.value = msg(err);
  } finally {
    marcasLoading.value = false;
  }
}

watch(marcaSel, async (marca) => {
  if (restaurando) return;
  modelos.value = [];
  anos.value = [];
  modeloSel.value = "";
  anoSel.value = "";
  filtroModelo.value = "";
  resultado.value = null;
  consultaError.value = "";
  if (!marca) return;
  modelosLoading.value = true;
  try {
    modelos.value = (await fetchModelos(marca)).modelos;
  } catch (err) {
    consultaError.value = msg(err);
  } finally {
    modelosLoading.value = false;
  }
});

watch(modeloSel, async (modelo) => {
  if (restaurando) return;
  anos.value = [];
  anoSel.value = "";
  resultado.value = null;
  consultaError.value = "";
  if (!modelo || !marcaSel.value) return;
  anosLoading.value = true;
  try {
    anos.value = ordenarAnos(await fetchAnos(marcaSel.value, modelo));
  } catch (err) {
    consultaError.value = msg(err);
  } finally {
    anosLoading.value = false;
  }
});

watch(anoSel, () => {
  if (!restaurando) resultado.value = null;
});

async function consultar() {
  if (!marcaSel.value || !modeloSel.value || !anoSel.value) return;
  precoLoading.value = true;
  consultaError.value = "";
  try {
    const preco = await fetchPreco(marcaSel.value, modeloSel.value, anoSel.value);
    const consulta = criarConsulta(preco, {
      marcaCodigo: marcaSel.value,
      modeloCodigo: Number(modeloSel.value),
      anoCodigo: anoSel.value,
    });
    resultado.value = consulta;
    historico.value = adicionarHistorico(historico.value, consulta);
  } catch (err) {
    consultaError.value = msg(err);
    resultado.value = null;
  } finally {
    precoLoading.value = false;
  }
}

/** Restaura marca, modelo e ano de uma consulta salva e consulta o preço atualizado. */
async function abrirConsulta(c: Consulta) {
  restaurando = true;
  consultaError.value = "";
  try {
    marcaSel.value = c.marcaCodigo;
    modelosLoading.value = true;
    modelos.value = (await fetchModelos(c.marcaCodigo)).modelos;
    modelosLoading.value = false;
    modeloSel.value = String(c.modeloCodigo);
    filtroModelo.value = "";
    anosLoading.value = true;
    anos.value = ordenarAnos(await fetchAnos(c.marcaCodigo, c.modeloCodigo));
    anosLoading.value = false;
    anoSel.value = c.anoCodigo;
    await nextTick();
  } catch (err) {
    consultaError.value = msg(err);
    modelosLoading.value = false;
    anosLoading.value = false;
    restaurando = false;
    return;
  }
  restaurando = false;
  await consultar();
}

async function carregarInicial() {
  await carregarMarcas();
  if (marcasError.value) return;
  await abrirConsulta({
    marcaCodigo: CONSULTA_INICIAL.marca,
    modeloCodigo: Number(CONSULTA_INICIAL.modelo),
    anoCodigo: CONSULTA_INICIAL.ano,
  } as Consulta);
}

function alternarFav() {
  if (resultado.value) favoritos.value = alternarFavorito(favoritos.value, resultado.value);
}

function alternarComp() {
  if (resultado.value) comparador.value = alternarComparador(comparador.value, resultado.value, MAX_COMPARADOR);
}

function limparSelecao() {
  marcaSel.value = "";
}

onMounted(carregarInicial);
</script>

<template>
  <div class="app">
    <header class="hero">
      <div>
        <p class="eyebrow">🚛 Tabela FIPE · Caminhões</p>
        <h1>Consultor FIPE de caminhões</h1>
        <p class="subtitulo">
          Consulte o preço médio de caminhões na Tabela FIPE escolhendo marca, modelo e ano, veja código FIPE,
          combustível e mês de referência, e salve favoritos e comparações.
        </p>
      </div>
      <dl class="hero-stats" aria-label="Resumo">
        <div>
          <dt>Marcas</dt>
          <dd data-test="stat-marcas">{{ marcas.length }}</dd>
        </div>
        <div>
          <dt>Favoritos</dt>
          <dd data-test="stat-favoritos">{{ favoritos.length }}</dd>
        </div>
        <div>
          <dt>Comparador</dt>
          <dd data-test="stat-comparador">{{ comparador.length }}</dd>
        </div>
      </dl>
    </header>

    <section class="painel selecao" aria-label="Seleção do caminhão">
      <StatePanel v-if="marcasLoading" kind="loading" message="Carregando marcas de caminhões..." />
      <StatePanel v-else-if="marcasError" kind="error" :message="marcasError" @retry="carregarInicial" />
      <form v-else class="selecao-grid" @submit.prevent="consultar">
        <label class="campo">
          <span>1. Marca</span>
          <select v-model="marcaSel" data-test="sel-marca">
            <option value="">Selecione a marca</option>
            <option v-for="m in marcas" :key="m.codigo" :value="m.codigo">{{ m.nome }}</option>
          </select>
        </label>
        <label class="campo">
          <span>Filtrar modelos</span>
          <input
            v-model="filtroModelo"
            type="search"
            placeholder="Ex.: Actros, FH, Constellation"
            :disabled="!modelos.length"
            data-test="filtro-modelo"
          />
        </label>
        <label class="campo">
          <span>2. Modelo {{ modelos.length ? `(${modelosFiltrados.length} de ${modelos.length})` : "" }}</span>
          <select v-model="modeloSel" :disabled="!marcaSel || modelosLoading" data-test="sel-modelo">
            <option value="">{{ modelosLoading ? "Carregando modelos..." : "Selecione o modelo" }}</option>
            <option v-for="m in modelosFiltrados" :key="m.codigo" :value="String(m.codigo)">{{ m.nome }}</option>
          </select>
        </label>
        <label class="campo">
          <span>3. Ano</span>
          <select v-model="anoSel" :disabled="!modeloSel || anosLoading" data-test="sel-ano">
            <option value="">{{ anosLoading ? "Carregando anos..." : "Selecione o ano" }}</option>
            <option v-for="a in anos" :key="a.codigo" :value="a.codigo">
              {{ a.codigo.startsWith("32000") ? "Zero km" : a.nome }}
            </option>
          </select>
        </label>
        <div class="selecao-acoes">
          <button type="submit" class="btn btn-primary" :disabled="!podeConsultar" data-test="btn-consultar">
            {{ precoLoading ? "Consultando..." : "Consultar preço" }}
          </button>
          <button type="button" class="btn" :disabled="!marcaSel" data-test="btn-limpar" @click="limparSelecao">Limpar</button>
        </div>
      </form>
      <p v-if="consultaError" class="erro-inline" role="alert" data-test="erro-consulta">{{ consultaError }}</p>
    </section>

    <div class="layout layout-fipe">
      <main class="pilha">
        <StatePanel v-if="precoLoading && !resultado" kind="loading" message="Consultando o preço na Tabela FIPE..." />
        <ResultadoFipe
          v-else-if="resultado"
          :consulta="resultado"
          :favorito="ehFavorito"
          :no-comparador="noComparador"
          :comparador-cheio="comparadorCheio"
          @favorito="alternarFav"
          @comparar="alternarComp"
        />
        <StatePanel
          v-else-if="!consultaError"
          kind="empty"
          icon="🚛"
          message="Escolha marca, modelo e ano e clique em “Consultar preço”."
        />

        <ComparadorFipe
          :itens="comparador"
          @remover="comparador = removerPorId(comparador, $event)"
          @limpar="comparador = []"
          @abrir="abrirConsulta"
        />
      </main>

      <aside class="pilha">
        <ListaConsultas
          titulo="★ Favoritos"
          teste="favoritos"
          :itens="favoritos"
          vazio="Nenhum favorito ainda. Salve uma consulta para acessá-la rapidamente."
          @abrir="abrirConsulta"
          @remover="favoritos = removerPorId(favoritos, $event)"
          @limpar="favoritos = []"
        />
        <ListaConsultas
          titulo="🕘 Histórico"
          teste="historico"
          :itens="historico"
          vazio="Suas consultas recentes aparecerão aqui."
          @abrir="abrirConsulta"
          @remover="historico = removerPorId(historico, $event)"
          @limpar="historico = []"
        />
        <p class="meta nota-lateral">
          Favoritos, comparador e histórico ficam salvos neste navegador (localStorage).
          <span v-if="mesReferencia">Tabela de {{ mesReferencia }}.</span>
        </p>
      </aside>
    </div>

    <footer class="rodape">
      Dados: <a href="https://deividfortuna.github.io/fipe/" target="_blank" rel="noopener">API FIPE (Parallelum)</a>
      · Projeto de portfólio em Vue 3.5 + TypeScript.
    </footer>
  </div>
</template>
