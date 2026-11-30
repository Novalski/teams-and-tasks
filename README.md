# Teams and Tasks

Monorepo com uma API REST de **times e tarefas** (`apps/bff`) e um app **Expo / React Native** (`apps/mobile`) que a consome.
Uma tarefa pode pertencer a vários times, e os nomes dos times aparecem na cor de cada um. A Home resume tudo: total de times e de tarefas, quantas estão em andamento, canceladas e atrasadas.

<p>
  <img src="docs/screenshots/home-dark.png" alt="Home no tema escuro" width="200" />
  <img src="docs/screenshots/tasks-dark.png" alt="Lista de tarefas no tema escuro" width="200" />
  <img src="docs/screenshots/task-form-dark.png" alt="Formulário de nova tarefa no tema escuro" width="200" />
</p>

|               | Stack                                                                                              |
| ------------- | -------------------------------------------------------------------------------------------------- |
| **BFF**       | Node 26, Fastify 5, Zod 4, Drizzle ORM, PostgreSQL 18, Vitest                                      |
| **Mobile**    | Expo SDK 58, React Native 0.88, Expo Router, TanStack Query, React Hook Form, Uniwind, Jest + RNTL |
| **Contracts** | Schemas Zod e constantes compartilhados entre BFF e app (`packages/contracts`)                     |
| **Monorepo**  | pnpm workspaces, Biome (lint/format), Lefthook (pre-commit e pre-push)                             |

---

## Sumário

- [Telas](#telas)
- [Como rodar localmente](#como-rodar-localmente)
- [Scripts](#scripts)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [API](#api)
- [Exemplos de requests](#exemplos-de-requests)
- [Testes e qualidade](#testes-e-qualidade)
- [Arquitetura](#arquitetura)
- [Decisões técnicas](#decisões-técnicas)
- [Roteiro de teste manual](#roteiro-de-teste-manual)
- [Docker e homologação](#docker-e-homologação)

---

## Telas

Tema escuro por padrão; o botão no header alterna entre escuro, claro e o tema do sistema.

| Tela               | Claro                                                          | Escuro                                                        |
| ------------------ | -------------------------------------------------------------- | ------------------------------------------------------------- |
| Home               | <img src="docs/screenshots/home-light.png" width="180" />      | <img src="docs/screenshots/home-dark.png" width="180" />      |
| Tarefas            | <img src="docs/screenshots/tasks-light.png" width="180" />     | <img src="docs/screenshots/tasks-dark.png" width="180" />     |
| Filtros de tarefas | <img src="docs/screenshots/filters-light.png" width="180" />   | <img src="docs/screenshots/filters-dark.png" width="180" />   |
| Nova tarefa        | <img src="docs/screenshots/task-form-light.png" width="180" /> | <img src="docs/screenshots/task-form-dark.png" width="180" /> |
| Times              | <img src="docs/screenshots/teams-light.png" width="180" />     | <img src="docs/screenshots/teams-dark.png" width="180" />     |
| Novo time          | <img src="docs/screenshots/team-form-light.png" width="180" /> | <img src="docs/screenshots/team-form-dark.png" width="180" /> |

O que o app faz:

- **Home:** cards de times e tarefas e o resumo (em andamento, canceladas, atrasadas). Cada número abre a lista de tarefas já filtrada.
- **Tarefas:** busca, filtros (vários status, prazo vencido, time) e ordenação, com scroll infinito e puxar para atualizar. O selo de status de cada card troca o status sem abrir a tarefa; tocar no card abre a tarefa.
- **Visualizar tarefa:** título, status, times em selos na cor de cada um, prazo (destacado se atrasada), descrição e datas. Ações rápidas: alterar status, editar e excluir.
- **Formulário de tarefa:** título, descrição, prazo (calendário nativo; campo de data no navegador) e vários times. Salvar a edição volta para a tela da tarefa.
- **Times:** tocar num time abre as tarefas dele; o lápis abre a edição (nome, descrição, cor da paleta ou hexadecimal) e a exclusão. Busca e criação na lista.
- **Navegação:** a seta volta uma tela; a casa no header volta direto para a Home, de qualquer tela.
- **Avisos:** toast de sucesso ao salvar, excluir e trocar status; erros gerais também em toast, e erros de validação abaixo de cada campo.

---

## Como rodar localmente

**Pré-requisitos:** Node 26+, pnpm 12 (`npm install -g pnpm@12.23.0`), Docker (apenas para o Postgres) e, para o app, um emulador Android/iOS ou o Expo Go no celular.

### API

```bash
pnpm install                                  # dependências de todo o monorepo (e build dos contracts)
cp apps/bff/.env.example apps/bff/.env        # configuração local (já aponta para o Docker)
pnpm db:up                                    # Postgres de dev (:5432) e de teste (:5433)
pnpm db:migrate                               # cria as tabelas
pnpm db:seed                                  # APAGA os dados e cria 6 times e 30 tarefas
pnpm dev:bff                                  # API em http://localhost:3333
```

Pronto:

- **Swagger:** http://localhost:3333/api/docs (testar as rotas pelo navegador)
- **OpenAPI (JSON):** http://localhost:3333/api/docs/json (importável no Postman/Insomnia)
- **Health:** http://localhost:3333/health

Para parar o banco: `pnpm db:down` (os dados de dev ficam no volume `postgres-data`).

### App

Com a API rodando:

```bash
pnpm dev:mobile            # Metro; depois "a" (Android), "i" (iOS) ou "w" (web)
pnpm dev:mobile:android    # atalho para abrir direto no emulador Android
```

O app descobre o endereço da API sozinho em desenvolvimento: usa o IP da máquina que roda o Metro, o que funciona no emulador e no celular na mesma rede. Na web usa `localhost`. Para fixar outro endereço, crie `apps/mobile/.env` a partir do `.env.example`:

| Onde o app roda             | `EXPO_PUBLIC_API_URL`                                          |
| --------------------------- | -------------------------------------------------------------- |
| Emulador Android            | `http://10.0.2.2:3333`                                         |
| Simulador iOS / Expo Web    | `http://localhost:3333`                                        |
| Celular físico (mesma rede) | `http://<IP da máquina>:3333`, ex.: `http://192.168.0.10:3333` |

---

## Scripts

Na raiz do repositório:

| Script                                          | O que faz                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------- |
| `pnpm dev:bff`                                  | API em modo watch (recarrega ao salvar)                                   |
| `pnpm dev:mobile` / `pnpm dev:mobile:android`   | Inicia o app Expo / abre no emulador Android                              |
| `pnpm check`                                    | Lint, typecheck e testes unitários de todos os pacotes (roda no pre-push) |
| `pnpm test`                                     | Testes unitários (contracts, bff e mobile)                                |
| `pnpm test:bff` / `pnpm test:mobile`            | Testes unitários de um pacote                                             |
| `pnpm test:integration`                         | Testes de integração do bff (precisa do `pnpm db:up`)                     |
| `pnpm test:coverage`                            | Relatório de cobertura do mobile e dos unitários do bff                   |
| `pnpm lint` / `pnpm lint:fix`                   | Biome (lint + formatação)                                                 |
| `pnpm typecheck`                                | TypeScript em todos os pacotes                                            |
| `pnpm build`                                    | Compila contracts e bff                                                   |
| `pnpm db:up` / `pnpm db:down`                   | Sobe / derruba os Postgres do Docker Compose                              |
| `pnpm db:generate`                              | Gera migration a partir do schema Drizzle                                 |
| `pnpm db:migrate`                               | Aplica as migrations pendentes                                            |
| `pnpm db:seed`                                  | **Apaga** os dados e recria o conjunto de avaliação                       |
| `pnpm db:studio`                                | Drizzle Studio (navegador de dados)                                       |
| `pnpm docker:bff:build` / `pnpm docker:bff:run` | Imagem Docker do bff                                                      |

Só no bff (`pnpm --filter bff <script>`): `test:watch`, `test:coverage` (unitários + integração, precisa do banco de teste), `start`, `db:migrate:prod` e `db:seed:prod` (versões compiladas, para o container).
Só no mobile (`pnpm --filter mobile <script>`): `test:watch`, `test:coverage`, `expo:doctor`.

---

## Variáveis de ambiente

### BFF

Validadas com Zod na inicialização (`apps/bff/src/main/env.schema.ts`): valor inválido encerra o processo com a lista de erros.
Localmente ficam em `apps/bff/.env`; em homologação, a plataforma injeta.

| Variável                           | Padrão             | Descrição                                                                                          |
| ---------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                     | — (obrigatória)    | `postgres://usuario:senha@host:porta/banco`                                                        |
| `NODE_ENV`                         | `development`      | `development`, `production` ou `test`                                                              |
| `HOST` / `PORT`                    | `0.0.0.0` / `3333` | Endereço do servidor                                                                               |
| `LOG_LEVEL`                        | `info`             | `fatal` … `trace`, `silent`                                                                        |
| `DATABASE_POOL_MAX`                | `10`               | Conexões no pool                                                                                   |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | `true`             | `false` para bancos gerenciados com certificado próprio                                            |
| `TRUST_PROXY`                      | `false`            | `true` atrás de proxy/load balancer (IP real do cliente)                                           |
| `CORS_ORIGINS`                     | vazio              | Origens separadas por vírgula. Vazio: qualquer origem em development, CORS desligado em production |
| `DOCS_ENABLED`                     | `true`             | Swagger em `/api/docs`                                                                             |
| `ALLOW_SEED`                       | `false`            | Libera o seed quando `NODE_ENV=production`                                                         |

### Mobile

| Variável              | Padrão                                            | Descrição                                        |
| --------------------- | ------------------------------------------------- | ------------------------------------------------ |
| `EXPO_PUBLIC_API_URL` | IP do Metro em desenvolvimento; senão `localhost` | Endereço do BFF (ver [App](#app) para cada caso) |

---

## API

Base: `http://localhost:3333/api`. Documentação interativa em **`/api/docs`**.

| Método | Rota                                                                 | Descrição                                                   | Sucesso |
| ------ | -------------------------------------------------------------------- | ----------------------------------------------------------- | ------- |
| GET    | `/api/teams?search=&limit=&offset=`                                  | Lista times (ordem alfabética)                              | 200     |
| GET    | `/api/teams/:id`                                                     | Busca um time                                               | 200     |
| POST   | `/api/teams`                                                         | Cria `{ name, colorHex, description? }`                     | 201     |
| PUT    | `/api/teams/:id`                                                     | Substitui o time                                            | 200     |
| DELETE | `/api/teams/:id`                                                     | Exclui (bloqueado se houver tarefas)                        | 204     |
| GET    | `/api/tasks?teamId=&status=&dueBefore=&search=&limit=&offset=&sort=` | Lista tarefas                                               | 200     |
| GET    | `/api/tasks/:id`                                                     | Busca uma tarefa                                            | 200     |
| POST   | `/api/tasks`                                                         | Cria `{ title, description?, status?, dueDate?, teamIds? }` | 201     |
| PUT    | `/api/tasks/:id`                                                     | Substitui a tarefa                                          | 200     |
| PATCH  | `/api/tasks/:id/status`                                              | Altera só o status `{ status }`                             | 200     |
| DELETE | `/api/tasks/:id`                                                     | Exclui                                                      | 204     |
| GET    | `/api/summary?today=YYYY-MM-DD`                                      | Resumo da Home (`today` = data do aparelho)                 | 200     |
| GET    | `/health` · `/health/ready`                                          | Liveness · readiness (503 se o banco cair)                  | 200     |

### Parâmetros de listagem

| Parâmetro          | Valores                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `limit` / `offset` | `limit` 1–100 (padrão 20), `offset` ≥ 0 (padrão 0)                                                                            |
| `search`           | Busca parcial sem diferenciar maiúsculas: `name`/`description` (times), `title`/`description` (tarefas)                       |
| `teamId`           | UUID de um time existente (inexistente → 404)                                                                                 |
| `status`           | Um ou mais, separados por vírgula: `pending`, `in-progress`, `completed`, `cancelled` (ex.: `status=pending,in-progress`)     |
| `dueBefore`        | `YYYY-MM-DD`: prazo antes desta data (exclusiva); tarefas sem prazo ficam de fora                                             |
| `sort`             | `createdAt`, `dueDate`, `title`, `status`; prefixo `-` = decrescente. Padrão `-createdAt`. Tarefas sem prazo ficam por último |

**Atrasadas** = `status=pending,in-progress&dueBefore=<hoje>`: é o mesmo critério do número "Atrasadas" do resumo.

### Resumo (`GET /api/summary`)

```jsonc
// GET /api/summary?today=2026-11-30
{ "data": { "teams": 6, "tasks": 30, "inProgress": 8, "cancelled": 2, "overdue": 3 } }
```

`today` é obrigatório e vem do app (a data local do aparelho). `overdue` conta tarefas pendentes ou em andamento com prazo antes de `today`; prazo igual a hoje ainda não está atrasado.

### Campos e validação

| Recurso | Campo         | Regra                                                          |
| ------- | ------------- | -------------------------------------------------------------- |
| Time    | `name`        | 3–80 caracteres, **único** (sem diferenciar maiúsculas)        |
|         | `colorHex`    | `#RRGGBB` (salvo em maiúsculas)                                |
|         | `description` | opcional, até 500                                              |
| Tarefa  | `title`       | **3–120 caracteres**                                           |
|         | `description` | opcional, até 2000                                             |
|         | `status`      | padrão `pending`                                               |
|         | `dueDate`     | opcional, `YYYY-MM-DD` (data real; datas passadas são aceitas) |
|         | `teamIds`     | UUIDs de times existentes (até 50)                             |

Textos têm espaços das pontas removidos; texto vazio vira `null`. Os limites vêm de `packages/contracts`, os mesmos usados nos formulários do app.

**PUT é edição completa:** campos opcionais omitidos são limpos (`description`, `dueDate`, `teamIds` → `null`/`[]`). A exceção é o `status` da tarefa, que mantém o atual se omitido (ele tem rota própria).

### Respostas

```jsonc
// Recurso único
{ "data": { ... } }

// Listagem
{ "data": [ ... ], "meta": { "total": 30, "limit": 20, "offset": 0 } }

// Tarefa (times embutidos, para os nomes coloridos)
{
  "id": "…", "title": "Setup CI", "description": null, "status": "pending",
  "dueDate": "2026-12-31",
  "teams": [{ "id": "…", "name": "DevOps", "colorHex": "#FF8800" }],
  "createdAt": "2026-11-28T12:00:00.000Z", "updatedAt": "2026-11-28T12:00:00.000Z"
}

// Erro
{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid body",
             "details": [{ "location": "body", "path": "title", "message": "…" }] } }
```

| Status          | `code`                                                         | Quando                                                           |
| --------------- | -------------------------------------------------------------- | ---------------------------------------------------------------- |
| 400             | `VALIDATION_ERROR`                                             | Body, query ou params inválidos (`details` indica o campo)       |
| 400 / 413 / 415 | `BAD_REQUEST` / `PAYLOAD_TOO_LARGE` / `UNSUPPORTED_MEDIA_TYPE` | JSON malformado, corpo grande demais, content-type não suportado |
| 404             | `TEAM_NOT_FOUND` / `TASK_NOT_FOUND`                            | Recurso inexistente                                              |
| 404             | `ROUTE_NOT_FOUND`                                              | Rota inexistente                                                 |
| 409             | `TEAM_NAME_TAKEN`                                              | Nome de time já usado                                            |
| 409             | `TEAM_HAS_TASKS`                                               | Exclusão de time com tarefas vinculadas                          |
| 500             | `INTERNAL_ERROR`                                               | Erro inesperado (detalhes só no log)                             |

Toda resposta traz o cabeçalho **`x-request-id`**, o mesmo registrado no log: basta informá-lo para localizar a requisição.

---

## Exemplos de requests

Todas as chamadas estão prontas em [`apps/bff/requests.http`](apps/bff/requests.http) (VS Code com a extensão **REST Client** ou HTTP Client do JetBrains), encadeando os ids criados. Com `curl`:

```bash
API=http://localhost:3333/api

# Criar times
curl -s -X POST $API/teams -H 'content-type: application/json' \
  -d '{"name":"Mobile","colorHex":"#ff6f00","description":"Apps iOS e Android"}'

curl -s "$API/teams?search=mob&limit=10"

# Criar tarefa vinculada a um time (troque TEAM_ID pelo id retornado acima)
curl -s -X POST $API/tasks -H 'content-type: application/json' \
  -d '{"title":"Publicar app","dueDate":"2026-12-20","teamIds":["TEAM_ID"]}'

# Listar com filtros, busca, ordenação e paginação
curl -s "$API/tasks?teamId=TEAM_ID&status=pending&search=app&sort=-dueDate&limit=5&offset=0"

# Atrasadas (abertas com prazo antes de hoje)
curl -s "$API/tasks?status=pending,in-progress&dueBefore=$(date +%F)"

# Resumo da Home
curl -s "$API/summary?today=$(date +%F)"

# Alterar só o status
curl -s -X PATCH $API/tasks/TASK_ID/status -H 'content-type: application/json' \
  -d '{"status":"completed"}'

# Substituir a tarefa (campos omitidos são limpos)
curl -s -X PUT $API/tasks/TASK_ID -H 'content-type: application/json' \
  -d '{"title":"Publicar app nas lojas","teamIds":[]}'

# Excluir (204)
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE $API/tasks/TASK_ID

# Erro de validação (400)
curl -s -X POST $API/tasks -H 'content-type: application/json' -d '{"title":"ab"}'
```

---

## Testes e qualidade

```bash
pnpm check             # lint + typecheck + unitários de tudo (o mesmo do pre-push)
pnpm test              # só os unitários: contracts, bff e mobile
pnpm db:up             # o banco de teste (:5433) roda em memória (tmpfs)
pnpm test:integration  # repositórios Drizzle e API ponta a ponta no Postgres
pnpm test:coverage     # relatório de cobertura (mobile e unitários do bff)
```

- **BFF, unitários** (Vitest): domínio, use cases, schemas e rotas (`app.inject`), sem banco, com os repositórios InMemory.
- **BFF, integração** (`*.int.spec.ts`): aplicam as migrations no banco de teste e limpam as tabelas a cada teste. Os mesmos cenários de listagem e de resumo rodam nos dois repositórios, garantindo que InMemory e Postgres se comportam igual.
- **Mobile** (Jest + jest-expo + React Native Testing Library): API (fetch mockado), hooks de tela, componentes, telas inteiras com o hook real e a navegação com as rotas reais do Expo Router (`renderRouter`).
- **Cobertura** (relatório, sem mínimo obrigatório): mobile ~99% das linhas; bff ~97% somando unitários e integração.
- **Hooks do Lefthook:** no pre-commit, Biome nos arquivos do commit e typecheck; no pre-push, `pnpm check`.

---

## Arquitetura

```
apps/
├── bff/          API Fastify (camadas abaixo)
└── mobile/       App Expo
packages/
└── contracts/    Schemas Zod, tipos e limites compartilhados (compilado em dist/; refeito no postinstall)
```

### BFF

```
apps/bff/src
├── domain/          Entidades (Team, Task) e contratos dos repositórios — sem dependências externas
├── application/     Use cases (regras: nome único, times existentes, bloqueio de exclusão, resumo) e erros
├── infra/
│   ├── database/    Repositórios Drizzle (Postgres) e InMemory (testes), migrations, seed
│   └── http/        Rotas Fastify, schemas Zod, presenters, envelopes, tratamento de erros, Swagger
├── main/            Composition root (container), env, logger, CORS, graceful shutdown
├── app.ts           Monta o Fastify (usado pelo servidor e pelos testes)
└── server.ts        Entrada: conecta o banco, injeta os repositórios Drizzle e sobe o servidor
```

- **Dependências apontam para dentro:** `infra` → `application` → `domain`. Os use cases só conhecem as interfaces dos repositórios.
- **Injeção de dependência manual:** `main/container.ts` é o único lugar que conhece as implementações. Os testes passam repositórios InMemory; o servidor, os Drizzle.
- **Zod em todas as bordas:** variáveis de ambiente, entrada HTTP (body, query, params) e saída (as respostas são validadas contra o schema, que também gera o Swagger). Os schemas de body e de resumo vêm de `packages/contracts`.

### Mobile

```
apps/mobile/src
├── app/             Rotas do Expo Router (finas: só repassam parâmetros para a tela da feature)
├── features/
│   ├── home/        Resumo e atalhos
│   ├── tasks/       Lista, filtros, StatusButton, visualizar, formulário
│   └── teams/       Lista, formulário, seletor de cor
│       └── <feature>/  api/ · hooks/ · components/ · screens/ · schemas/ · query-keys.ts · index.ts
├── shared/          api (http client, erros, query client), ui, theme, lib, hooks, config
└── test-utils/      Fixtures, fetch falso e wrapper com os provedores
```

- **Telas só com layout:** as regras de cada tela ficam num hook `use<Tela>Screen` (dados, estado e ações); a tela só desenha. Isso deixa os hooks testáveis sem UI e as telas testáveis com o hook mockado.
- **Fronteiras checadas pelo Biome:** outra feature só é importada pelo `index.ts` dela, e `shared/` não importa features nem rotas. Dependências entre features: `home → tasks → teams`.
- **Dados com TanStack Query:** chaves por feature, com raízes em `shared/api/query-roots.ts`, para uma feature invalidar o cache de outra sem importá-la (salvar um time invalida tarefas e o resumo). Se uma atualização falha, a tela mantém os dados em cache e mostra um aviso com "Tentar novamente".
- **Formulários:** React Hook Form com os limites dos contracts; erros 400 do servidor voltam para o campo certo pelo `details[].path`.
- **Tema:** tokens de cor no `global.css` (Uniwind/Tailwind 4) com variantes claro e escuro; a escolha fica salva no aparelho e é lida antes do primeiro render (a splash segura até lá).

---

## Decisões técnicas

### API

- **Nome de time único** sem diferenciar maiúsculas: checado no use case e garantido por índice único `lower(name)` no banco (sem condição de corrida).
- **Excluir time com tarefas é bloqueado** (409 `TEAM_HAS_TASKS`), em vez de desvincular silenciosamente.
- **`PATCH /tasks/:id/status`** além do PUT: o botão de status do app envia só `{ status }`.
- **`GET /:id`** para times e tarefas (não estava na especificação; usado nas telas de edição).
- **Status `cancelled`** além de `pending`, `in-progress` e `completed`.
- **Ordem alfabética em pt-BR** (acentos e maiúsculas não separam: "agenda", "Ágil", "Beta"), via collation ICU no Postgres.
- **Busca com índices trigram** (`pg_trgm`) em `title` e `description`.
- **`dueDate` sem horário** (`date` no Postgres), evitando problemas de fuso.
- **Resumo numa consulta só** (`count(...)` com `case when` por número), em vez de uma listagem por contagem.
- **`today` vem do app** no resumo e no filtro de atrasadas: o servidor roda em UTC e, à noite no Brasil, já estaria no dia seguinte.

### App

- **Filtros na URL** (`/tasks?status=…&teamId=…&dueBefore=…`): os números da Home são links para a lista já filtrada, e deep links funcionam. O modal de filtros guarda um rascunho e só aplica em "Aplicar filtros".
- **Troca de status otimista:** o selo muda na hora em todas as listas em cache; se a API recusar, volta ao anterior e mostra o erro. Depois sempre revalida, porque o status pode tirar a tarefa de um filtro e muda os números da Home.
- **Toast próprio** (sem biblioteca): um provider na raiz, em volta da navegação, para o aviso de "salvo" continuar visível depois de voltar à lista.
- **Erros de validação no campo, erros gerais em toast:** o que a pessoa pode corrigir fica junto do campo; sem conexão, servidor fora etc. aparecem como aviso.
- **Cores com contraste verificado:** o verde primário e as cores de status foram escolhidos para texto branco legível nos dois temas; o primário nunca é usado como cor de texto. Texto sobre a cor de um time é preto ou branco, o que tiver mais contraste.
- **Tema escuro como padrão**, com claro e "sistema"; a escolha persiste no aparelho.
- **Acessibilidade:** rótulos e estados (selecionado, expandido, marcado) em todos os controles, alvos de toque de ~44px e avisos anunciados ao leitor de tela.
- **Sem testes E2E por enquanto:** exigiriam um build de desenvolvimento (Maestro/Detox). Os fluxos são cobertos com o hook real, a API mockada e as rotas reais do Expo Router.

---

## Roteiro de teste manual

Com `pnpm db:seed` rodado, a API no ar e o app aberto no emulador:

1. **Home:** os números batem com a lista; tocar em "Em andamento", "Canceladas" e "Atrasadas" abre a lista já filtrada.
2. **Tema:** o botão do header alterna escuro → claro → sistema; a escolha continua depois de fechar e abrir o app.
3. **Lista de tarefas:** buscar, abrir "Filtros", combinar status, prazo vencido e time, aplicar; "Limpar filtros" na lista vazia; rolar até carregar mais; puxar para atualizar.
4. **StatusButton:** no card e na tela da tarefa, as opções abrem logo abaixo do selo (também num card perto do fim da tela); escolher outra mostra o toast "Status alterado para …"; tocar fora fecha.
5. **Visualizar tarefa:** tocar num card abre a tarefa com times em selos coloridos, prazo e descrição; "Editar" abre o formulário, e salvar volta para a tarefa já atualizada; "Excluir" pede confirmação e volta para a lista.
6. **Nova tarefa:** salvar vazio mostra os erros nos campos; escolher prazo no calendário (Android: diálogo; cancelar não muda nada); marcar vários times; salvar mostra o toast já na lista.
7. **Times:** tocar num time abre a lista de tarefas filtrada por ele, e "Nova tarefa" a partir dela já vem com o time marcado; o lápis abre a edição; criar com cor da paleta e com hexadecimal; nome repetido mostra o erro no campo.
8. **Excluir:** pede confirmação; excluir um time com tarefas mostra o toast explicando o motivo.
9. **Ir para o início:** a casa no header (fora da Home) volta direto para a Home, inclusive de telas fundas como a edição de uma tarefa.
10. **Sem conexão:** com a API parada, puxar para atualizar mantém os dados e mostra o aviso; salvar mostra o toast de erro e o formulário continua aberto; trocar status volta ao anterior.
11. **Rodapés fixos:** nos formulários, os botões ficam visíveis com o teclado aberto e respeitam a área inferior da tela.

---

## Docker e homologação

O Docker Compose sobe **apenas o banco**. A imagem do bff é independente:

```bash
pnpm docker:bff:build
pnpm db:up && pnpm docker:bff:run     # usa a rede do Compose para alcançar o Postgres
```

Checklist para homologação:

1. Configurar as variáveis (`DATABASE_URL` com `?sslmode=require`, `NODE_ENV=production`, `TRUST_PROXY=true`, `CORS_ORIGINS` se houver Expo Web).
2. Aplicar migrations antes de subir a nova versão: `pnpm --filter bff db:migrate:prod` (ou `node dist/infra/database/drizzle/migrate.js` no container).
3. Dados de avaliação (opcional, **apaga tudo**): `ALLOW_SEED=true node dist/infra/database/drizzle/seed.js`.
4. Health checks da plataforma: liveness `/health`, readiness `/health/ready`.
5. Conferir que o Postgres tem a collation ICU usada na ordenação:
   `select collname from pg_collation where collname = 'pt-BR-x-icu';`

O servidor encerra de forma graciosa em `SIGTERM` (termina as requisições em andamento e fecha o pool do banco).
