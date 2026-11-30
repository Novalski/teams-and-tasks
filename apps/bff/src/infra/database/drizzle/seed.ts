import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { Task, type TaskStatus } from "../../../domain/entities/task.js";
import { Team } from "../../../domain/entities/team.js";
import { env } from "../../../main/env.js";
import { createDatabase } from "./client.js";
import { DrizzleTasksRepository } from "./repositories/drizzle-tasks-repository.js";
import { DrizzleTeamsRepository } from "./repositories/drizzle-teams-repository.js";

/**
 * Dados de avaliação: apaga tudo e recria 6 times e 30 tarefas.
 * As datas são relativas a hoje (criação espalhada nos últimos dias; prazos passados e futuros),
 * para que ordenação, paginação e filtros fiquem visíveis.
 */
if (env.NODE_ENV === "production" && !env.ALLOW_SEED) {
  console.error("❌ Seed apaga os dados: em production, rode com ALLOW_SEED=true.");
  process.exit(1);
}

const TEAMS = {
  frontend: { name: "Frontend", colorHex: "#3366FF", description: "Interfaces web e mobile" },
  backend: { name: "Backend", colorHex: "#22AA55", description: "APIs, integrações e banco" },
  devops: {
    name: "DevOps",
    colorHex: "#FF8800",
    description: "Infraestrutura, CI/CD e observabilidade",
  },
  ux: {
    name: "Experiência do Usuário",
    colorHex: "#AA33CC",
    description: "Pesquisa, design e acessibilidade",
  },
  qa: { name: "Qualidade", colorHex: "#E53935", description: "Qualidade e testes automatizados" },
  data: { name: "Dados", colorHex: "#00ACC1", description: null },
} as const;

type TeamKey = keyof typeof TEAMS;

/** [título, descrição, status, prazo em dias a partir de hoje (null = sem prazo), times] */
type TaskSeed = [string, string | null, TaskStatus, number | null, TeamKey[]];

// Da mais antiga para a mais recente.
const TASKS: TaskSeed[] = [
  [
    "Definir arquitetura do BFF",
    "Camadas, DI manual e contratos de repositório",
    "completed",
    -20,
    ["backend"],
  ],
  ["Configurar CI", "Lint, typecheck e testes no pipeline", "completed", -15, ["devops"]],
  [
    "Criar design system",
    "Cores, tipografia e componentes base",
    "completed",
    -12,
    ["ux", "frontend"],
  ],
  ["Modelar banco de dados", "Times, tarefas e vínculo N:N", "completed", -10, ["backend", "data"]],
  ["Pesquisa com usuários", "Entrevistas sobre o fluxo de tarefas", "cancelled", -8, ["ux"]],
  ["Endpoints de times", "CRUD com validação e nome único", "completed", -6, ["backend"]],
  [
    "Endpoints de tarefas",
    "Filtros por time e status, busca e paginação",
    "completed",
    -5,
    ["backend"],
  ],
  [
    "Testes de integração da API",
    "Rotas ponta a ponta com Postgres",
    "completed",
    -3,
    ["qa", "backend"],
  ],
  ["Ambiente de homologação", "Deploy do BFF e banco gerenciado", "in-progress", 3, ["devops"]],
  [
    "Tela de listagem de tarefas",
    "Lista com chips coloridos dos times",
    "in-progress",
    5,
    ["frontend"],
  ],
  ["Filtros na listagem", "Filtrar por time e status no app", "pending", 7, ["frontend", "ux"]],
  [
    "Formulário de tarefa",
    "Validação de título com no mínimo 3 caracteres",
    "in-progress",
    4,
    ["frontend"],
  ],
  [
    "Botão de alterar status",
    "Atualiza backend e UI sem recarregar",
    "pending",
    6,
    ["frontend", "backend"],
  ],
  ["Ícones de status", null, "pending", null, ["ux"]],
  [
    "Monitoramento de erros",
    "Alertas a partir do x-request-id nos logs",
    "pending",
    14,
    ["devops"],
  ],
  ["Testes E2E do app", "Fluxos principais no simulador", "pending", 10, ["qa", "frontend"]],
  [
    "Revisar acessibilidade",
    "Contraste das cores dos times e leitores de tela",
    "pending",
    12,
    ["ux", "qa"],
  ],
  ["Relatório de produtividade", "Tarefas concluídas por time na semana", "pending", 21, ["data"]],
  ["Ágil: planejar próxima sprint", "Priorizar o backlog com o time", "pending", 2, []],
  [
    "Otimizar busca",
    "Avaliar índices trigram com volume maior",
    "pending",
    null,
    ["backend", "data"],
  ],
  [
    "Corrigir login no Android",
    "Erro intermitente ao autenticar",
    "in-progress",
    -1,
    ["frontend", "qa"],
  ],
  [
    "Backup automático do banco",
    "Rotina diária com retenção de 7 dias",
    "pending",
    9,
    ["devops", "data"],
  ],
  ["Documentar API no README", "Exemplos de requests e respostas", "completed", -2, ["backend"]],
  ["Paginação infinita no app", "Carregar mais ao rolar a lista", "pending", 15, ["frontend"]],
  ["Migrar para cache HTTP", null, "cancelled", null, ["backend", "devops"]],
  ["Onboarding do app", "Telas de boas-vindas", "pending", 30, ["ux", "frontend"]],
  [
    "Testes de carga da API",
    "Medir latência das listagens com 10 mil tarefas",
    "pending",
    18,
    ["qa", "devops"],
  ],
  ["Exportar tarefas em CSV", "Para a área de dados", "pending", null, ["data"]],
  ["Ajustar ordenação alfabética", "Acentos em pt-BR (ICU)", "completed", -4, ["backend"]],
  [
    "Revisão de segurança",
    "CORS, validação de entrada e logs sem dados sensíveis",
    "in-progress",
    1,
    ["devops", "backend", "qa"],
  ],
];

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

/** `YYYY-MM-DD` a `days` dias de hoje. */
function dateFromToday(days: number): string {
  return new Date(now + days * DAY).toISOString().slice(0, 10);
}

const database = createDatabase({
  url: env.DATABASE_URL,
  maxConnections: 1,
  sslRejectUnauthorized: env.DATABASE_SSL_REJECT_UNAUTHORIZED,
});
const teamsRepository = new DrizzleTeamsRepository(database.db);
const tasksRepository = new DrizzleTasksRepository(database.db);

try {
  await database.db.execute(sql`TRUNCATE task_teams, tasks, teams`);

  const teamIds = {} as Record<TeamKey, string>;
  for (const [key, props] of Object.entries(TEAMS) as [TeamKey, (typeof TEAMS)[TeamKey]][]) {
    const team = Team.create(props);
    await teamsRepository.create(team);
    teamIds[key] = team.id;
  }

  // Criação espalhada: uma tarefa a cada ~18h até agora (a última é a mais recente).
  for (const [index, [title, description, status, dueInDays, teams]] of TASKS.entries()) {
    const createdAt = new Date(now - (TASKS.length - index) * 0.75 * DAY);
    await tasksRepository.create(
      Task.restore({
        id: randomUUID(),
        title,
        description,
        status,
        dueDate: dueInDays === null ? null : dateFromToday(dueInDays),
        teamIds: teams.map((key) => teamIds[key]),
        createdAt,
        updatedAt: createdAt,
      }),
    );
  }

  console.log(`✅ Seed concluído: ${Object.keys(TEAMS).length} times e ${TASKS.length} tarefas.`);
} catch (error) {
  console.error("❌ Seed falhou:", error);
  process.exitCode = 1;
} finally {
  await database.close();
}
