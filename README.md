# Teams and Tasks

Monorepo com uma API REST de **times e tarefas** (`apps/bff`) e um app **Expo / React Native** (`apps/mobile`).
Uma tarefa pode pertencer a vários times; os times aparecem como chips coloridos nas tarefas.

|              | Stack                                                         |
| ------------ | ------------------------------------------------------------- |
| **BFF**      | Node 26, Fastify 5, Zod 4, Drizzle ORM, PostgreSQL 18, Vitest |
| **Mobile**   | Expo SDK 58, React Native, Jest (jest-expo)                   |
| **Monorepo** | pnpm workspaces, Biome (lint/format), Lefthook (pre-commit)   |

---

## Sumário

- [Como rodar localmente](#como-rodar-localmente)
- [Scripts](#scripts)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [API](#api)
- [Exemplos de requests](#exemplos-de-requests)
- [Testes](#testes)
- [Arquitetura](#arquitetura)
- [Decisões de projeto](#decisões-de-projeto)
- [Docker e homologação](#docker-e-homologação)

---

## Como rodar localmente

**Pré-requisitos:** Node 26+, pnpm 12 (`npm install -g pnpm@12.23.0`) e Docker (apenas para o Postgres).

```bash
pnpm install                                  # dependências de todo o monorepo
cp apps/bff/.env.example apps/bff/.env        # configuração local (já aponta para o Docker)
pnpm db:up                                    # Postgres de dev (:5432) e de teste (:5433)
pnpm db:migrate                               # cria as tabelas
pnpm db:seed                                  # 6 times e 30 tarefas para avaliação
pnpm dev:bff                                  # API em http://localhost:3333
```

Pronto:

- **Swagger:** http://localhost:3333/api/docs (testar as rotas pelo navegador)
- **OpenAPI (JSON):** http://localhost:3333/api/docs/json (importável no Postman/Insomnia)
- **Health:** http://localhost:3333/health

Para parar o banco: `pnpm db:down` (os dados de dev ficam no volume `postgres-data`).

---

## Scripts

Na raiz do repositório:

| Script                                          | O que faz                                             |
| ----------------------------------------------- | ----------------------------------------------------- |
| `pnpm dev:bff`                                  | API em modo watch (recarrega ao salvar)               |
| `pnpm dev:mobile`                               | Inicia o app Expo                                     |
| `pnpm test`                                     | Testes unitários (bff + mobile)                       |
| `pnpm test:integration`                         | Testes de integração do bff (precisa do `pnpm db:up`) |
| `pnpm lint` / `pnpm lint:fix`                   | Biome (lint + formatação)                             |
| `pnpm typecheck`                                | TypeScript em todos os pacotes                        |
| `pnpm build`                                    | Compila o bff para `apps/bff/dist`                    |
| `pnpm db:up` / `pnpm db:down`                   | Sobe / derruba os Postgres do Docker Compose          |
| `pnpm db:generate`                              | Gera migration a partir do schema Drizzle             |
| `pnpm db:migrate`                               | Aplica as migrations pendentes                        |
| `pnpm db:seed`                                  | **Apaga** os dados e recria o conjunto de avaliação   |
| `pnpm db:studio`                                | Drizzle Studio (navegador de dados)                   |
| `pnpm docker:bff:build` / `pnpm docker:bff:run` | Imagem Docker do bff                                  |

Só no bff (`pnpm --filter bff <script>`): `test:watch`, `test:coverage`, `start`, `db:migrate:prod` e `db:seed:prod` (versões compiladas, para o container).

---

## Variáveis de ambiente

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

---

## API

Base: `http://localhost:3333/api`. Documentação interativa em **`/api/docs`**.

| Método | Rota                                                      | Descrição                                                   | Sucesso |
| ------ | --------------------------------------------------------- | ----------------------------------------------------------- | ------- |
| GET    | `/api/teams?search=&limit=&offset=`                       | Lista times (ordem alfabética)                              | 200     |
| GET    | `/api/teams/:id`                                          | Busca um time                                               | 200     |
| POST   | `/api/teams`                                              | Cria `{ name, colorHex, description? }`                     | 201     |
| PUT    | `/api/teams/:id`                                          | Substitui o time                                            | 200     |
| DELETE | `/api/teams/:id`                                          | Exclui (bloqueado se houver tarefas)                        | 204     |
| GET    | `/api/tasks?teamId=&status=&search=&limit=&offset=&sort=` | Lista tarefas                                               | 200     |
| GET    | `/api/tasks/:id`                                          | Busca uma tarefa                                            | 200     |
| POST   | `/api/tasks`                                              | Cria `{ title, description?, status?, dueDate?, teamIds? }` | 201     |
| PUT    | `/api/tasks/:id`                                          | Substitui a tarefa                                          | 200     |
| PATCH  | `/api/tasks/:id/status`                                   | Altera só o status `{ status }`                             | 200     |
| DELETE | `/api/tasks/:id`                                          | Exclui                                                      | 204     |
| GET    | `/api/summary?today=YYYY-MM-DD`                           | Resumo da Home (`today` = data do aparelho)                 | 200     |
| GET    | `/health` · `/health/ready`                               | Liveness · readiness (503 se o banco cair)                  | 200     |

### Parâmetros de listagem

| Parâmetro          | Valores                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `limit` / `offset` | `limit` 1–100 (padrão 20), `offset` ≥ 0 (padrão 0)                                                                            |
| `search`           | Busca parcial sem diferenciar maiúsculas: `name`/`description` (times), `title`/`description` (tarefas)                       |
| `teamId`           | UUID de um time existente (inexistente → 404)                                                                                 |
| `status`           | `pending`, `in-progress`, `completed`, `cancelled`                                                                            |
| `sort`             | `createdAt`, `dueDate`, `title`, `status`; prefixo `-` = decrescente. Padrão `-createdAt`. Tarefas sem prazo ficam por último |

### Campos e validação

| Recurso | Campo         | Regra                                                          |
| ------- | ------------- | -------------------------------------------------------------- |
| Time    | `name`        | 1–80 caracteres, **único** (sem diferenciar maiúsculas)        |
|         | `colorHex`    | `#RRGGBB` (salvo em maiúsculas)                                |
|         | `description` | opcional, até 500                                              |
| Tarefa  | `title`       | **3–120 caracteres**                                           |
|         | `description` | opcional, até 2000                                             |
|         | `status`      | padrão `pending`                                               |
|         | `dueDate`     | opcional, `YYYY-MM-DD` (data real; datas passadas são aceitas) |
|         | `teamIds`     | UUIDs de times existentes (até 50)                             |

Textos têm espaços das pontas removidos; texto vazio vira `null`.

**PUT é edição completa:** campos opcionais omitidos são limpos (`description`, `dueDate`, `teamIds` → `null`/`[]`). A exceção é o `status` da tarefa, que mantém o atual se omitido (ele tem rota própria).

### Respostas

```jsonc
// Recurso único
{ "data": { ... } }

// Listagem
{ "data": [ ... ], "meta": { "total": 30, "limit": 20, "offset": 0 } }

// Tarefa (times embutidos, para os chips coloridos)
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

## Testes

```bash
pnpm test              # unitários: domínio, use cases (InMemory), schemas e rotas (app.inject)
pnpm db:up             # o banco de teste (:5433) roda em memória (tmpfs)
pnpm test:integration  # repositórios Drizzle e API ponta a ponta no Postgres
```

- **Unitários** (Vitest): rodam sem banco, usando os repositórios InMemory.
- **Integração** (`*.int.spec.ts`): aplicam as migrations no banco de teste e limpam as tabelas a cada teste. Os mesmos cenários de listagem rodam nos dois repositórios, garantindo que InMemory e Postgres se comportam igual.
- **Mobile** (Jest + jest-expo): `pnpm test:mobile`.

---

## Arquitetura

```
apps/bff/src
├── domain/          Entidades (Team, Task) e contratos dos repositórios — sem dependências externas
├── application/     Use cases (regras: nome único, times existentes, bloqueio de exclusão) e erros
├── infra/
│   ├── database/    Repositórios Drizzle (Postgres) e InMemory (testes), migrations, seed
│   └── http/        Rotas Fastify, schemas Zod, presenters, envelopes, tratamento de erros, Swagger
├── main/            Composition root (container), env, logger, CORS, graceful shutdown
├── app.ts           Monta o Fastify (usado pelo servidor e pelos testes)
└── server.ts        Entrada: conecta o banco, injeta os repositórios Drizzle e sobe o servidor
```

- **Dependências apontam para dentro:** `infra` → `application` → `domain`. Os use cases só conhecem as interfaces dos repositórios.
- **Injeção de dependência manual:** `main/container.ts` é o único lugar que conhece as implementações. Os testes passam repositórios InMemory; o servidor, os Drizzle.
- **Zod em todas as bordas:** variáveis de ambiente, entrada HTTP (body, query, params) e saída (as respostas são validadas contra o schema, que também gera o Swagger).

---

## Decisões de projeto

- **Nome de time único** sem diferenciar maiúsculas: checado no use case e garantido por índice único `lower(name)` no banco (sem condição de corrida).
- **Excluir time com tarefas é bloqueado** (409 `TEAM_HAS_TASKS`), em vez de desvincular silenciosamente.
- **`PATCH /tasks/:id/status`** além do PUT: o botão de status do app envia só `{ status }`.
- **`GET /:id`** para times e tarefas (não estava na especificação; usado nas telas de edição).
- **Status `cancelled`** além de `pending`, `in-progress` e `completed`.
- **Ordem alfabética em pt-BR** (acentos e maiúsculas não separam: "agenda", "Ágil", "Beta"), via collation ICU no Postgres.
- **Busca com índices trigram** (`pg_trgm`) em `title` e `description`.
- **`dueDate` sem horário** (`date` no Postgres), evitando problemas de fuso.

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

---

## Mobile

Em desenvolvimento. `pnpm dev:mobile` inicia o Expo; `pnpm test:mobile` roda os testes.
