<script setup lang="ts">
import type { Consulta } from "../types/fipe";
import { formatAnoModelo } from "../utils/fipe";

defineProps<{
  titulo: string;
  itens: Consulta[];
  vazio: string;
  teste: string;
}>();

const emit = defineEmits<{ abrir: [consulta: Consulta]; remover: [id: string]; limpar: [] }>();
</script>

<template>
  <section class="painel lista-consultas" :aria-label="titulo" :data-test="teste">
    <div class="comparador-topo">
      <h2>{{ titulo }} <span class="selo" :data-test="`${teste}-total`">{{ itens.length }}</span></h2>
      <button v-if="itens.length" type="button" class="btn-icone" :data-test="`limpar-${teste}`" @click="emit('limpar')">
        Limpar
      </button>
    </div>
    <p v-if="!itens.length" class="muted">{{ vazio }}</p>
    <ul v-else class="lista">
      <li v-for="item in itens" :key="item.id" class="lista-item" :data-test="`${teste}-item`">
        <div class="crescer">
          <button type="button" class="link-botao" @click="emit('abrir', item)">{{ item.marca }} {{ item.modelo }}</button>
          <span class="meta">{{ formatAnoModelo(item.anoModelo) }} · {{ item.combustivel }}</span>
          <strong class="preco-lista">{{ item.valor }}</strong>
        </div>
        <button
          type="button"
          class="btn-icone"
          :aria-label="`Remover ${item.modelo} de ${titulo}`"
          @click="emit('remover', item.id)"
        >
          ✕
        </button>
      </li>
    </ul>
  </section>
</template>
