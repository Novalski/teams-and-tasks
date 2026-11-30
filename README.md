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
- [1. Decisões arquiteturais](#1-decisões-arquiteturais)
  - [Por que PostgreSQL](#por-que-postgresql)
  - [Organização do monorepo](#organização-do-monorepo)
  - [Camadas do backend](#camadas-do-backend)
  - [Organização do app](#organização-do-app)
  - [Por que essas bibliotecas e padrões](#por-que-essas-bibliotecas-e-padrões)
  - [Outras decisões](#outras-decisões)
- [2. Modelo de dados](#2-modelo-de-dados)
  - [Migrations, seed e reprodutibilidade](#migrations-seed-e-reprodutibilidade)
- [3. Como rodar o projeto](#3-como-rodar-o-projeto)
  - [Debug (React Native DevTools)](#debug-react-native-devtools)
  - [Scripts](#scripts)
  - [Variáveis de ambiente](#variáveis-de-ambiente)
- [4. API e exemplos de requisições](#4-api-e-exemplos-de-requisições)
- [5. O que faria diferente em produção](#5-o-que-faria-diferente-em-produção)
- [Homologação](#homologação)
- [Testes e qualidade](#testes-e-qualidade)
- [Roteiro de teste manual](#roteiro-de-teste-manual)

---

## Telas

Tema escuro por padrão; o botão no header alterna entre escuro, claro e o tema do sistema.

| Tela               | Claro                                                            | Escuro                                                          |
| ------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| Home               | <img src="docs/screenshots/home-light.png" width="180" />        | <img src="docs/screenshots/home-dark.png" width="180" />        |
| Tarefas            | <img src="docs/screenshots/tasks-light.png" width="180" />       | <img src="docs/screenshots/tasks-dark.png" width="180" />       |
| Filtros de tarefas | <img src="docs/screenshots/filters-light.png" width="180" />     | <img src="docs/screenshots/filters-dark.png" width="180" />     |
| Visualizar tarefa  | <img src="docs/screenshots/task-detail-light.png" width="180" /> | <img src="docs/screenshots/task-detail-dark.png" width="180" /> |
| Nova tarefa        | <img src="docs/screenshots/task-form-light.png" width="180" />   | <img src="docs/screenshots/task-form-dark.png" width="180" />   |
| Times              | <img src="docs/screenshots/teams-light.png" width="180" />       | <img src="docs/screenshots/teams-dark.png" width="180" />       |
| Novo time          | <img src="docs/screenshots/team-form-light.png" width="180" />   | <img src="docs/screenshots/team-form-dark.png" width="180" />   |

O que o app faz:

- **Home:** cards de times e tarefas e o resumo (em andamento, canceladas, atrasadas). Cada número abre a lista de tarefas já filtrada.
- **Tarefas:** busca, filtros (vários status, prazo vencido, time) e ordenação, com scroll infinito e puxar para atualizar. O selo de status de cada card troca o status sem abrir a tarefa; tocar no card abre a tarefa.
- **Visualizar tarefa:** título, status, times em selos na cor de cada um, prazo (destacado se atrasada), descrição e datas. Ações rápidas: alterar status, editar e excluir.
- **Formulário de tarefa:** título, descrição, prazo (calendário nativo; campo de data no navegador) e vários times. Salvar a edição volta para a tela da tarefa.
- **Times:** tocar num time abre as tarefas dele; o lápis abre a edição (nome, descrição, cor da paleta ou hexadecimal) e a exclusão. Busca e criação na lista.
- **Navegação:** a seta volta uma tela; a casa no header volta direto para a Home, de qualquer tela.
- **Avisos:** toast de sucesso ao salvar, excluir e trocar status; erros gerais também em toast, e erros de validação abaixo de cada campo.

---

## 1. Decisões arquiteturais

### Por que PostgreSQL

Os dados são **relacionais por natureza**: uma tarefa pertence a zero ou mais times, e um time tem várias tarefas (N:N). O Postgres garante essas regras no próprio banco e oferece recursos que o app usa de verdade:

| Necessidade                                    | Como o Postgres resolve                                                                      |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Vínculo tarefa ↔ time sempre válido            | Chaves estrangeiras na tabela `task_teams` (com `cascade` e `restrict`, ver o modelo abaixo) |
| Nome de time único, sem diferenciar maiúsculas | Índice único em `lower(name)`: sem condição de corrida entre duas requisições                |
| Ordem alfabética em português                  | Collation ICU `pt-BR-x-icu` ("agenda", "Ágil", "Beta")                                       |
| Busca parcial em título e descrição            | Extensão `pg_trgm` com índices GIN para `ILIKE '%texto%'`                                    |
| Prazo sem fuso horário                         | Tipo `date` (sem horário)                                                                    |
| Resumo da Home rápido                          | `count(...)` com `case when` numa única consulta                                             |
| Status com valores fechados                    | Enum `task_status`, que também define a ordem de `sort=status`                               |

Alternativas consideradas:

- **SQLite:** ótimo para um app local, mas não tem collation ICU nem trigram, e concorrência de escrita é limitada para uma API.
- **MongoDB:** o N:N e a integridade (time inexistente, excluir time com tarefas) teriam de ser garantidos no código, e a ordenação/busca em pt-BR exigiria configuração extra.

O acesso ao banco é feito com **Drizzle ORM**: schema em TypeScript (tipos derivados das tabelas), SQL previsível (sem "mágica" de lazy loading) e migrations geradas como SQL versionado.

### Organização do monorepo

```
apps/
├── bff/          API Fastify (camadas abaixo)
└── mobile/       App Expo
packages/
└── contracts/    Schemas Zod, tipos e limites compartilhados (compilado em dist/; refeito no postinstall)
```

`packages/contracts` é a fonte única dos formatos: o BFF valida as requisições com esses schemas e o app usa os mesmos tipos e limites nos formulários (ex.: título com no mínimo 3 caracteres). Mudar um limite muda os dois lados.

### Camadas do backend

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

- **Dependências apontam para dentro:** `infra` → `application` → `domain`. Os use cases só conhecem as interfaces dos repositórios, não o banco nem o HTTP.
- **Injeção de dependência manual:** `main/container.ts` é o único lugar que conhece as implementações. Os testes passam repositórios InMemory; o servidor, os Drizzle. Sem framework de DI: o grafo é pequeno e fica explícito.
- **Zod em todas as bordas:** variáveis de ambiente, entrada HTTP (body, query, params) e saída (as respostas são validadas contra o schema, que também gera o Swagger).
- **Erros com códigos estáveis:** os use cases lançam erros de domínio (`TeamNotFoundError`, `TeamHasTasksError`…), e a camada HTTP os traduz para o envelope `{ error: { code, message, details? } }` com o status certo.

### Organização do app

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
- **Cache entre features:** chaves do TanStack Query com raízes em `shared/api/query-roots.ts`, para uma feature invalidar o cache de outra sem importá-la (salvar um time invalida tarefas e o resumo).

### Por que essas bibliotecas e padrões

| Escolha                          | Por quê                                                                                                                                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TanStack Query (React Query)** | Quase todo o estado do app é **estado do servidor**. Ele cuida de cache, carregamento, nova tentativa, paginação infinita, invalidação depois de salvar e da troca de status otimista com rollback — código que teria de ser escrito à mão. |
| **Sem Zustand/Redux**            | Não há estado global de cliente que justifique uma store: o tema fica no Uniwind (persistido no AsyncStorage), os filtros ficam na URL e o resto é estado local de cada tela.                                                               |
| **Filtros na URL**               | A lista filtrada vira um link (`/tasks?status=…&teamId=…`): os números da Home e o toque num time só navegam, e deep links funcionam.                                                                                                       |
| **React Hook Form + Zod**        | Formulários sem re-render a cada tecla e validação declarativa com os limites dos contracts; erros 400 do servidor voltam para o campo certo pelo `details[].path`.                                                                         |
| **Uniwind (Tailwind 4)**         | Estilo por classes sem styled-components, com tokens de cor no `global.css` e variantes claro/escuro.                                                                                                                                       |
| **Expo Router**                  | Rotas por arquivo, deep links e rotas tipadas (um link para uma rota inexistente não compila).                                                                                                                                              |
| **Fastify + Zod + Swagger**      | Validação e documentação saem do mesmo schema; Fastify é rápido e tem injeção de requisições para testar rotas sem subir servidor.                                                                                                          |
| **Hooks `use*Screen`**           | Separa regra de layout; facilita testes e revisões.                                                                                                                                                                                         |

### Outras decisões

**API**

- **Excluir time com tarefas é bloqueado** (409 `TEAM_HAS_TASKS`), em vez de desvincular silenciosamente.
- **`PATCH /tasks/:id/status`** além do PUT: as ações rápidas do app enviam só `{ status }`.
- **`GET /:id`** para times e tarefas (não estava na especificação; usado nas telas de detalhe e edição).
- **Status `cancelled`** além de `pending`, `in-progress` e `completed`.
- **`today` vem do app** no resumo e no filtro de atrasadas: o servidor roda em UTC e, à noite no Brasil, já estaria no dia seguinte.

**App**

- **Troca de status otimista:** o selo muda na hora em todas as listas em cache; se a API recusar, volta ao anterior e mostra o erro. Depois sempre revalida, porque o status pode tirar a tarefa de um filtro e muda os números da Home.
- **Dados em cache quando a rede falha:** se uma atualização falha, a tela mantém o que já tinha e mostra um aviso com "Tentar novamente".
- **Toast próprio** (sem biblioteca): um provider na raiz, em volta da navegação, para o aviso de "salvo" continuar visível depois de voltar à lista.
- **Erros de validação no campo, erros gerais em toast:** o que a pessoa pode corrigir fica junto do campo; sem conexão, servidor fora etc. aparecem como aviso.
- **Cores com contraste verificado:** o verde primário e as cores de status foram escolhidos para texto branco legível nos dois temas; o primário nunca é usado como cor de texto. Texto sobre a cor de um time é preto ou branco, o que tiver mais contraste.
- **Tema escuro como padrão**, com claro e "sistema"; a escolha persiste no aparelho e é lida antes do primeiro render (a splash segura até lá).
- **Acessibilidade:** rótulos e estados (selecionado, expandido, marcado) em todos os controles, alvos de toque de ~44px e avisos anunciados ao leitor de tela.

---

## 2. Modelo de dados

```mermaid
erDiagram
    teams ||--o{ task_teams : "tem"
    tasks ||--o{ task_teams : "pertence a"

    teams {
        uuid id PK
        varchar(80) name "único, sem diferenciar maiúsculas"
        varchar(7) color_hex "#RRGGBB"
        varchar(500) description "opcional"
        timestamptz created_at
        timestamptz updated_at
    }
    tasks {
        uuid id PK
        varchar(120) title
        text description "opcional"
        task_status status "pending | in-progress | completed | cancelled"
        date due_date "opcional, sem horário"
        timestamptz created_at
        timestamptz updated_at
    }
    task_teams {
        uuid task_id PK, FK "ON DELETE CASCADE"
        uuid team_id PK, FK "ON DELETE RESTRICT"
    }
```

**Entidades e relacionamentos**

- **`teams`** — um time. `name` é único sem diferenciar maiúsculas (índice único em `lower(name)`); `color_hex` é salvo em maiúsculas.
- **`tasks`** — uma tarefa. `status` é o enum `task_status` (padrão `pending`); `due_date` é opcional e não tem horário.
- **`task_teams`** — tabela de junção do relacionamento **N:N**: uma tarefa pertence a **zero ou mais** times, e um time tem zero ou mais tarefas. A chave primária é o par (`task_id`, `team_id`), o que impede vincular o mesmo time duas vezes.

**Regras garantidas pelo banco**

| Situação                     | Comportamento                                                                                       |
| ---------------------------- | --------------------------------------------------------------------------------------------------- |
| Excluir uma tarefa           | Os vínculos dela em `task_teams` são removidos junto (`ON DELETE CASCADE`)                          |
| Excluir um time com tarefas  | O banco recusa (`ON DELETE RESTRICT`); a API responde antes com 409 `TEAM_HAS_TASKS`                |
| Vincular um time inexistente | A chave estrangeira recusa; a API responde antes com 404 `TEAM_NOT_FOUND`                           |
| Dois times com o mesmo nome  | O índice único recusa, mesmo com duas requisições simultâneas; a API responde 409 `TEAM_NAME_TAKEN` |

**Índices**

| Tabela       | Índice                                 | Para quê                                                          |
| ------------ | -------------------------------------- | ----------------------------------------------------------------- |
| `teams`      | único em `lower(name)`                 | Nome único sem diferenciar maiúsculas                             |
| `tasks`      | `status`, `created_at`, `due_date`     | Filtros (status, prazo vencido) e ordenações mais usadas          |
| `tasks`      | GIN trigram em `title` e `description` | Busca parcial (`search`)                                          |
| `task_teams` | chave primária (`task_id`, `team_id`)  | Times de uma tarefa                                               |
| `task_teams` | `team_id`                              | Tarefas de um time (`teamId`) e checagem antes de excluir um time |

Os ids são UUIDs gerados no domínio (`Team.create`, `Task.create`), não no banco: a entidade já nasce completa e os testes com repositórios InMemory se comportam igual ao Postgres.

### Migrations, seed e reprodutibilidade

- **Schema como código:** as tabelas ficam em `apps/bff/src/infra/database/drizzle/schema.ts`.
- **Migrations versionadas:** `pnpm db:generate` compara o schema com o histórico e gera um arquivo SQL em `apps/bff/drizzle/` (ex.: `0001_enable_pg_trgm.sql`), que vai para o repositório e pode ser revisado. `pnpm db:migrate` aplica só as que ainda não rodaram (o Drizzle registra as aplicadas no próprio banco). Em produção, a versão compilada `db:migrate:prod` roda antes de subir a nova versão.
- **Seed determinístico:** `pnpm db:seed` apaga tudo (`TRUNCATE`) e recria sempre os mesmos 6 times e 30 tarefas. Os prazos e as datas de criação são **relativos a hoje**, então sempre há uma tarefa atrasada (venceu ontem), tarefas que vencem em breve e tarefas sem prazo, em qualquer dia em que o seed rodar. Em `NODE_ENV=production`, o seed só roda com `ALLOW_SEED=true`.

O mesmo ambiente em qualquer máquina:

| O que              | Como fica fixo                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| Banco              | Docker Compose com `postgres:18-alpine`; banco de dev num volume e banco de teste em memória (`tmpfs`)     |
| Estrutura do banco | Migrations versionadas; os testes de integração aplicam todas antes de rodar (`test/integration-setup.ts`) |
| Configuração       | `apps/bff/.env.example` já aponta para o Compose; as variáveis são validadas com Zod ao iniciar            |
| Dependências       | `pnpm-lock.yaml` e `packageManager: pnpm@12.23.0` no `package.json`                                        |
| Node               | Node 26 (o mesmo do `Dockerfile` do bff)                                                                   |
| Dados              | Seed determinístico, com datas relativas a hoje                                                            |

---

## 3. Como rodar o projeto

**Pré-requisitos:** Node 26+, pnpm 12 (`npm install -g pnpm@12.23.0`), Docker (apenas para o Postgres) e, para o app, um emulador Android/iOS ou o Expo Go no celular.

**Portas usadas:** 5432 (Postgres de dev), 5433 (Postgres de teste), 3333 (API) e 8081 (Metro). Se alguma já estiver ocupada (por exemplo, por um Postgres local), troque a porta do host em `docker-compose.yml` (`"5432:5432"` → `"5434:5432"`) e, no `apps/bff/.env`, em `DATABASE_URL` ou em `PORT`.

### Backend (API)

```bash
pnpm install                                  # dependências de todo o monorepo (e build dos contracts)
cp apps/bff/.env.example apps/bff/.env        # configuração local (já aponta para o Docker)
pnpm db:setup                                 # sobe os Postgres, cria as tabelas e APAGA/recria os dados
pnpm dev:bff                                  # API em http://localhost:3333
```

`pnpm db:setup` é o atalho para os três passos, que também podem ser rodados separados:

```bash
pnpm db:up                                    # Postgres de dev (:5432) e de teste (:5433)
pnpm db:migrate                               # cria as tabelas
pnpm db:seed                                  # APAGA os dados e cria 6 times e 30 tarefas
```

Pronto:

- **Swagger:** http://localhost:3333/api/docs (testar as rotas pelo navegador)
- **OpenAPI (JSON):** http://localhost:3333/api/docs/json (importável no Postman/Insomnia)
- **Health:** http://localhost:3333/health

Para parar o banco: `pnpm db:down` (os dados de dev ficam no volume `postgres-data`).

### Frontend (app)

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

### Debug (React Native DevTools)

O React Native DevTools já vem com o React Native e o Hermes; não há nada para instalar. Com o app aberto no emulador ou no celular, aperte **`j`** no terminal do Metro, ou use **Open DevTools** no menu de desenvolvimento do app. Abre uma janela própria conectada ao app:

| Painel     | Para quê                                                                              |
| ---------- | ------------------------------------------------------------------------------------- |
| Console    | Logs do app (`console.*`), avisos e erros                                             |
| Network    | Chamadas ao BFF: URL, status, cabeçalhos, corpo e tempo (o `http-client` usa `fetch`) |
| Sources    | Breakpoints e execução passo a passo no código TypeScript                             |
| Components | Árvore de componentes com props e estado; o Profiler mostra renders lentos            |

Na web (`w` no Metro), use o DevTools do próprio navegador. Só uma janela de DevTools conecta ao app por vez.

**Linux com VS Code instalado via snap:** se o `j` não abrir nada, rode o Expo num terminal do sistema, fora do VS Code. O terminal integrado do VS Code snap passa para os programas variáveis que apontam para as bibliotecas GTK do próprio snap (`GTK_PATH`, `GIO_MODULE_DIR`, `LOCPATH` etc.), e com elas a janela do DevTools fecha assim que abre.

### Scripts

Na raiz do repositório:

| Script                                          | O que faz                                                                         |
| ----------------------------------------------- | --------------------------------------------------------------------------------- |
| `pnpm dev:bff`                                  | API em modo watch (recarrega ao salvar)                                           |
| `pnpm dev:mobile` / `pnpm dev:mobile:android`   | Inicia o app Expo / abre no emulador Android                                      |
| `pnpm build:android:apk`                        | APK Android apontando para a API de homologação (ver [Homologação](#homologação)) |
| `pnpm check`                                    | Lint, typecheck e testes unitários de todos os pacotes (roda no pre-push)         |
| `pnpm test`                                     | Testes unitários (contracts, bff e mobile)                                        |
| `pnpm test:bff` / `pnpm test:mobile`            | Testes unitários de um pacote                                                     |
| `pnpm test:integration`                         | Testes de integração do bff (precisa do `pnpm db:up`)                             |
| `pnpm test:coverage`                            | Relatório de cobertura do mobile e dos unitários do bff                           |
| `pnpm lint` / `pnpm lint:fix`                   | Biome (lint + formatação)                                                         |
| `pnpm typecheck`                                | TypeScript em todos os pacotes                                                    |
| `pnpm build`                                    | Compila contracts e bff                                                           |
| `pnpm db:setup`                                 | `db:up` + `db:migrate` + `db:seed` (**apaga** os dados)                           |
| `pnpm db:up` / `pnpm db:down`                   | Sobe / derruba os Postgres do Docker Compose                                      |
| `pnpm db:generate`                              | Gera migration a partir do schema Drizzle                                         |
| `pnpm db:migrate`                               | Aplica as migrations pendentes                                                    |
| `pnpm db:seed`                                  | **Apaga** os dados e recria o conjunto de avaliação                               |
| `pnpm db:studio`                                | Drizzle Studio (navegador de dados)                                               |
| `pnpm docker:bff:build` / `pnpm docker:bff:run` | Imagem Docker do bff                                                              |

Só no bff (`pnpm --filter bff <script>`): `test:watch`, `test:coverage` (unitários + integração, precisa do banco de teste), `start`, `db:migrate:prod` e `db:seed:prod` (versões compiladas, para o container).
Só no mobile (`pnpm --filter mobile <script>`): `test:watch`, `test:coverage`, `expo:doctor`.

### Variáveis de ambiente

**BFF** — validadas com Zod na inicialização (`apps/bff/src/main/env.schema.ts`): valor inválido encerra o processo com a lista de erros. Localmente ficam em `apps/bff/.env`; em homologação, a plataforma injeta.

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

**Mobile**

| Variável              | Padrão                                            | Descrição                                                            |
| --------------------- | ------------------------------------------------- | -------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL` | IP do Metro em desenvolvimento; senão `localhost` | Endereço do BFF (ver [Frontend (app)](#frontend-app) para cada caso) |

---

## 4. API e exemplos de requisições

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

// Tarefa (times embutidos, para os nomes e selos coloridos)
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

### Exemplos de requisições

Todas as chamadas estão prontas em [`apps/bff/requests.http`](apps/bff/requests.http) (VS Code com a extensão **REST Client** ou HTTP Client do JetBrains), encadeando os ids criados. O Swagger em `/api/docs/json` pode ser importado no Postman ou no Insomnia. Com `curl`:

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

## 5. O que faria diferente em produção

O projeto já tem uma base pensada para produção: logs JSON com `x-request-id`, variáveis validadas ao iniciar, health checks (`/health`, `/health/ready`), encerramento gracioso, CORS configurável, imagem Docker sem root e Swagger desligável. O que eu acrescentaria:

**Segurança**

- **Autenticação e autorização:** hoje a API é aberta. Em produção, login (OAuth/OIDC ou JWT de curta duração com refresh) e permissão por time (quem pode ver e editar as tarefas de cada time).
- **Limite de requisições** (`@fastify/rate-limit`) por IP e por usuário, e **cabeçalhos de segurança** (`@fastify/helmet`).
- **CORS restrito** às origens do app web, HTTPS obrigatório e segredos (`DATABASE_URL`) num cofre (Secrets Manager, Vault), nunca em arquivo.
- **Usuário do banco com privilégios mínimos** para a API e outro só para migrations.

**Logs e observabilidade**

- Enviar os logs JSON (que já existem) para um serviço central (Datadog, Grafana Loki, CloudWatch), com retenção e alertas.
- **Tracing distribuído** com OpenTelemetry (o `x-request-id` vira o elo entre app, API e banco) e **métricas** (latência por rota, taxa de erro, conexões do pool).
- **Sentry** no app e na API para erros com stack trace e contexto.

**Cache**

- **ETag/`Cache-Control`** nas listagens, para o app revalidar sem baixar tudo de novo.
- **Cache curto do resumo** (alguns segundos, em memória ou Redis), invalidado nas escritas, se a Home virar um gargalo.

**Escalabilidade**

- A API não guarda estado em memória, então **escala horizontalmente** atrás de um load balancer.
- **PgBouncer** (pool de conexões) para muitas instâncias não esgotarem o Postgres, e **réplica de leitura** para as listagens se a carga crescer.
- **Paginação por cursor** em vez de `offset` em listas grandes (o `offset` fica mais lento quanto mais fundo se pagina), e `count` total aproximado ou opcional.
- Revisar índices com `EXPLAIN ANALYZE` sobre dados reais (ex.: índice composto `status + due_date` para as atrasadas).

**Entrega e operação**

- **CI** rodando `pnpm check` e os testes de integração (Postgres como serviço) em todo pull request.
- **Deploy do backend** (não feito neste projeto) com migrations aplicadas no pipeline antes de trocar a versão, e rollback.
- **Backups** automáticos do Postgres com teste de restauração.

**App**

- **Offline-first:** persistir o cache do React Query no aparelho (MMKV) para abrir com os últimos dados sem rede, e uma fila de escritas para sincronizar depois.
- **Testes E2E** (Maestro) dos fluxos principais num build de desenvolvimento.
- **Builds e atualizações com EAS** (`eas build`, `eas update`), com variáveis por ambiente.

### Docker e homologação

O Docker Compose sobe **apenas o banco**. A imagem do bff é independente:

```bash
pnpm docker:bff:build
pnpm db:up && pnpm docker:bff:run     # usa a rede do Compose para alcançar o Postgres
```

Checklist para homologação:

1. Configurar as variáveis (`DATABASE_URL` com `?sslmode=verify-full`, `NODE_ENV=production`, `TRUST_PROXY=true`, `CORS_ORIGINS` se houver Expo Web). O ambiente de testes atual está descrito em [Homologação](#homologação).
2. Aplicar migrations antes de subir a nova versão: `pnpm --filter bff db:migrate:prod` (ou `node dist/infra/database/drizzle/migrate.js` no container).
3. Dados de avaliação (opcional, **apaga tudo**): `ALLOW_SEED=true node dist/infra/database/drizzle/seed.js`.
4. Health checks da plataforma: liveness `/health`, readiness `/health/ready`.
5. Conferir que o Postgres tem a collation ICU usada na ordenação:
   `select collname from pg_collation where collname = 'pt-BR-x-icu';`

O servidor encerra de forma graciosa em `SIGTERM` (termina as requisições em andamento e fecha o pool do banco).

---

## Homologação

Ambiente público para testar a API e o app fora da máquina local, nos planos gratuitos do Render e do Neon.

- **API:** https://teams-and-tasks-bff.onrender.com
- **Swagger:** https://teams-and-tasks-bff.onrender.com/api/docs

| Peça  | Onde                                                     | Configuração                                                              |
| ----- | -------------------------------------------------------- | ------------------------------------------------------------------------- |
| BFF   | Render, web service Docker (`apps/bff/Dockerfile`), Ohio | [`render.yaml`](render.yaml); health check em `/health/ready`             |
| Banco | Neon (Postgres 18), AWS us-east-2                        | `DATABASE_URL` preenchida no painel do Render, com `?sslmode=verify-full` |

**Deploy:** automático a cada push na `main` que altere `apps/bff`, `packages/contracts` ou os arquivos do workspace. Mudanças só no app ou no README não geram deploy.

**Migrations e seed:** rodam da máquina local, apontando para o Neon. Crie `apps/bff/.env.homolog` (ignorado pelo git) com a `DATABASE_URL` de conexão direta do Neon e rode:

```bash
cd apps/bff
pnpm exec tsx --env-file=.env.homolog src/infra/database/drizzle/migrate.ts
pnpm exec tsx --env-file=.env.homolog src/infra/database/drizzle/seed.ts   # APAGA os dados
```

**Limites do plano gratuito:** o Render desliga o serviço após cerca de 15 min sem uso, e a primeira requisição depois disso leva perto de 1 min. O Neon suspende o banco e acorda sozinho na próxima conexão.

### APK Android

Pré-requisitos: Android SDK e o JDK que vem com o Android Studio.

```bash
export JAVA_HOME=/snap/android-studio/current/jbr   # ajuste para onde está o seu Android Studio
pnpm build:android:apk
```

O APK sai em `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`, com a URL da API de homologação embutida. Para instalar, copie o arquivo para o celular e permita "instalar apps desta fonte".

O APK é assinado com a chave de debug do Expo: serve para testes, não para a Play Store.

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
- **Hooks do Lefthook:** no pre-commit, Biome nos arquivos do commit (código e Markdown) e typecheck; no pre-push, `pnpm check`.
- **Sem testes E2E por enquanto:** exigiriam um build de desenvolvimento (Maestro/Detox). Os fluxos são cobertos com o hook real, a API mockada e as rotas reais do Expo Router.

---

## Roteiro de teste manual

Com `pnpm db:seed` rodado, a API no ar e o app aberto no emulador:

1. **Home:** os números batem com a lista; tocar em "Em andamento", "Canceladas" e "Atrasadas" abre a lista já filtrada.
2. **Tema:** o botão do header alterna escuro → claro → sistema; a escolha continua depois de fechar e abrir o app.
3. **Lista de tarefas:** buscar, abrir "Filtros", combinar status, prazo vencido e time, aplicar; "Limpar filtros" na lista vazia; rolar até carregar mais; puxar para atualizar.
4. **StatusButton:** no card e na tela da tarefa, as opções abrem junto ao selo e sempre inteiras na tela (abaixo, ou acima num card perto do fim da tela); escolher outra mostra o toast "Status alterado para …"; tocar fora fecha.
5. **Visualizar tarefa:** tocar num card abre a tarefa com times em selos coloridos, prazo e descrição; "Editar" abre o formulário, e salvar volta para a tarefa já atualizada; "Excluir" pede confirmação e volta para a lista.
6. **Nova tarefa:** salvar vazio mostra os erros nos campos; escolher prazo no calendário (Android: diálogo; cancelar não muda nada); marcar vários times; salvar mostra o toast já na lista.
7. **Times:** tocar num time abre a lista de tarefas filtrada por ele, e "Nova tarefa" a partir dela já vem com o time marcado; o lápis abre a edição; criar com cor da paleta e com hexadecimal; nome repetido mostra o erro no campo.
8. **Excluir:** pede confirmação; excluir um time com tarefas mostra o toast explicando o motivo.
9. **Ir para o início:** a casa no header (fora da Home) volta direto para a Home, inclusive de telas fundas como a edição de uma tarefa.
10. **Sem conexão:** com a API parada, puxar para atualizar mantém os dados e mostra o aviso; salvar mostra o toast de erro e o formulário continua aberto; trocar status volta ao anterior.
11. **Rodapés fixos:** nos formulários, os botões ficam visíveis com o teclado aberto e respeitam a área inferior da tela.
