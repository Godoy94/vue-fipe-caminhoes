<script setup lang="ts">
import { computed } from "vue";
import type { Consulta } from "../types/fipe";
import { compararConsultas, formatAnoModelo, formatBRL, formatPercent, mediaValores } from "../utils/fipe";

const props = defineProps<{ itens: Consulta[] }>();
const emit = defineEmits<{ remover: [id: string]; limpar: []; abrir: [consulta: Consulta] }>();

const comparacao = computed(() => compararConsultas(props.itens));
const maior = computed(() => Math.max(...props.itens.map((c) => c.valorNumero), 0));
const media = computed(() => mediaValores(props.itens));

function largura(valor: number): string {
  return maior.value > 0 ? `${Math.max(3, (valor / maior.value) * 100)}%` : "0%";
}
</script>

<template>
  <section class="painel comparador" aria-label="Comparador de caminhões" data-test="comparador">
    <div class="comparador-topo">
      <h2>⚖️ Comparador <span class="selo">{{ itens.length }}/4</span></h2>
      <button v-if="itens.length" type="button" class="btn btn-sm" data-test="limpar-comparador" @click="emit('limpar')">
        Limpar
      </button>
    </div>
    <p v-if="!itens.length" class="muted" data-test="comparador-vazio">
      Adicione até 4 consultas ao comparador para ver diferenças de preço.
    </p>
    <template v-else>
      <p class="meta" data-test="media">Média: {{ formatBRL(media) }}</p>
      <ul class="lista">
        <li v-for="item in comparacao" :key="item.id" class="lista-item item-comparador" data-test="item-comparador">
          <div class="crescer">
            <div class="linha-topo">
              <button type="button" class="link-botao" @click="emit('abrir', item)">
                {{ item.marca }} {{ item.modelo }}
              </button>
              <button
                type="button"
                class="btn-icone"
                :aria-label="`Remover ${item.modelo} do comparador`"
                @click="emit('remover', item.id)"
              >
                ✕
              </button>
            </div>
            <span class="meta">{{ formatAnoModelo(item.anoModelo) }} · {{ item.combustivel }} · FIPE {{ item.codigoFipe }}</span>
            <div class="barra-valor" aria-hidden="true"><span :style="{ width: largura(item.valorNumero) }"></span></div>
            <div class="linha-preco">
              <strong>{{ item.valor }}</strong>
              <span v-if="item.maisBarata" class="selo verde">Mais barato</span>
              <span v-else-if="item.maisCara" class="selo amarelo">Mais caro</span>
              <span v-else-if="item.diferencaMaisBarata > 0" class="meta">
                +{{ formatBRL(item.diferencaMaisBarata) }} ({{ formatPercent(item.percentualMaisBarata) }})
              </span>
            </div>
          </div>
        </li>
      </ul>
    </template>
  </section>
</template>
