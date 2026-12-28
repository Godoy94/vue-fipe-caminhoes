<script setup lang="ts">
import type { Consulta } from "../types/fipe";
import { formatAnoModelo, formatarDataHora } from "../utils/fipe";

defineProps<{
  consulta: Consulta;
  favorito: boolean;
  noComparador: boolean;
  comparadorCheio: boolean;
}>();

const emit = defineEmits<{ favorito: []; comparar: [] }>();
</script>

<template>
  <article class="painel resultado" data-test="resultado">
    <div class="resultado-topo">
      <div>
        <p class="meta">{{ consulta.marca }}</p>
        <h2 class="modelo-nome" data-test="modelo-nome">🚛 {{ consulta.modelo }}</h2>
      </div>
      <span class="selo azul" data-test="ano-modelo">{{ formatAnoModelo(consulta.anoModelo) }}</span>
    </div>

    <div class="preco-bloco">
      <span class="meta">Preço médio FIPE</span>
      <strong class="preco" data-test="preco">{{ consulta.valor }}</strong>
      <span class="meta" data-test="mes-referencia">Referência: {{ consulta.mesReferencia }}</span>
    </div>

    <dl class="ficha dados-fipe">
      <div>
        <dt>Código FIPE</dt>
        <dd class="mono" data-test="codigo-fipe">{{ consulta.codigoFipe }}</dd>
      </div>
      <div>
        <dt>Ano modelo</dt>
        <dd>{{ formatAnoModelo(consulta.anoModelo) }}</dd>
      </div>
      <div>
        <dt>Combustível</dt>
        <dd data-test="combustivel">{{ consulta.combustivel || "Não informado" }}</dd>
      </div>
      <div>
        <dt>Mês de referência</dt>
        <dd>{{ consulta.mesReferencia }}</dd>
      </div>
    </dl>

    <div class="resultado-acoes">
      <button type="button" class="btn" :class="{ 'btn-primary': !favorito }" data-test="btn-favorito" @click="emit('favorito')">
        {{ favorito ? "★ Remover dos favoritos" : "☆ Salvar nos favoritos" }}
      </button>
      <button
        type="button"
        class="btn"
        data-test="btn-comparar"
        :disabled="!noComparador && comparadorCheio"
        @click="emit('comparar')"
      >
        {{ noComparador ? "Remover do comparador" : "⚖️ Adicionar ao comparador" }}
      </button>
      <span class="meta">Consultado em {{ formatarDataHora(consulta.consultadoEm) }}</span>
    </div>
  </article>
</template>
