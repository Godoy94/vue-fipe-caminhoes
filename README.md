# Consultor FIPE de caminhões

Consultor da **Tabela FIPE exclusivo para caminhões** construído com **Vue 3.5.48** (`<script setup lang="ts">`, Composition API + composables) e **TypeScript**, consumindo a **API FIPE da Parallelum** (com CORS liberado e sem chave de API).

![Preview](docs/screenshot.png)

## Funcionalidades

- **Seleção encadeada Marca → Modelo → Ano** com as 29 marcas de caminhões da tabela, filtro de modelos por texto e anos mais novos primeiro (o código `32000` aparece como **Zero km**).
- **Consulta real pré-carregada** ao abrir a página (Mercedes-Benz Actros 2045 LS 4x2, zero km), para a tela já mostrar dados ao vivo.
- **Resultado completo**: preço médio FIPE, código FIPE, ano modelo, combustível, mês de referência e horário da consulta.
- **Comparador** de até 4 caminhões com barras proporcionais, média, diferença em reais e percentual para o mais barato e selos "Mais barato"/"Mais caro".
- **Favoritos** e **histórico de consultas** com reabertura (a consulta é refeita para trazer o preço atualizado).
- Favoritos, comparador e histórico salvos no `localStorage`.
- **Estados de carregamento, erro com nova tentativa e estado vazio**, incluindo mensagem específica para limite de consultas (HTTP 429).
- Layout responsivo com tema escuro e interface em português (pt-BR).

## API utilizada

- `GET https://parallelum.com.br/fipe/api/v1/caminhoes/marcas`
- `GET https://parallelum.com.br/fipe/api/v1/caminhoes/marcas/{id}/modelos`
- `GET https://parallelum.com.br/fipe/api/v1/caminhoes/marcas/{id}/modelos/{id}/anos`
- `GET https://parallelum.com.br/fipe/api/v1/caminhoes/marcas/{id}/modelos/{id}/anos/{id}`

## Stack

- **Vue 3.5.48** (Composition API + `<script setup lang="ts">` + composables)
- **TypeScript 6** (modo estrito + `vue-tsc`)
- **Vite 8** + `@vitejs/plugin-vue`
- **Vitest 5** + `@vue/test-utils` + jsdom (testes com `fetch` mockado, sem rede)
- **ESLint** + `eslint-plugin-vue` + `typescript-eslint`
- **GitHub Actions** (CI em Node 22: lint, testes e build)

## Estrutura de pastas

```text
src/
├── components/ (ResultadoFipe, ComparadorFipe, ListaConsultas, StatePanel)
├── composables/ (useLocalStorage)
├── services/ (fipeApi)
├── types/ (fipe)
├── utils/ (fipe: valores, ordenação, histórico, favoritos e comparação)
├── test/ (fixtures)
├── config.ts (consulta inicial, limites e chaves do localStorage)
├── App.vue
├── main.ts
└── style.css
```

## Como rodar

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm run lint     # ESLint
npm test         # testes unitários e de componente
npm run build    # checagem de tipos + build de produção
npm run preview  # pré-visualiza o build
```

Nenhuma chave de API é necessária.
