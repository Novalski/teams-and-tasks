import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { Task } from "../../../domain/entities/task.js";
import { API_PREFIX } from "../api-prefix.js";
import {
  dataEnvelope,
  errorResponses,
  noContentSchema,
  pageEnvelope,
  toData,
  toPage,
} from "../envelope.js";
import { presentTask } from "../presenters/task.presenter.js";
import { idParamsSchema } from "../schemas/params.schemas.js";
import {
  createTaskBodySchema,
  listTasksQuerySchema,
  taskResponseSchema,
  updateTaskBodySchema,
  updateTaskStatusBodySchema,
} from "../schemas/task.schemas.js";
import type { ApiRoutesOptions } from "./api.routes.js";

const taskEnvelope = dataEnvelope(taskResponseSchema);
const tags = ["tasks"];

export const tasksRoutes: FastifyPluginAsyncZod<ApiRoutesOptions> = async (app, { container }) => {
  const { tasks } = container;

  /** Uma consulta de times por resposta, inclusive nas listagens. */
  async function presentOne(task: Task) {
    const teamsById = await tasks.resolveTeams.execute([task]);
    return toData(presentTask(task, teamsById));
  }

  app.get(
    "/tasks",
    {
      schema: {
        tags,
        summary: "Lista tarefas com filtros, busca, ordenação e paginação",
        description: "Um `teamId` inexistente responde 404 TEAM_NOT_FOUND.",
        querystring: listTasksQuerySchema,
        response: { 200: pageEnvelope(taskResponseSchema), ...errorResponses(400, 404) },
      },
    },
    async (request) => {
      const { status, ...query } = request.query;
      const page = await tasks.list.execute({ ...query, statuses: status });
      const teamsById = await tasks.resolveTeams.execute(page.items);
      return toPage(page, request.query, (task) => presentTask(task, teamsById));
    },
  );

  app.get(
    "/tasks/:id",
    {
      schema: {
        tags,
        summary: "Busca uma tarefa",
        params: idParamsSchema,
        response: { 200: taskEnvelope, ...errorResponses(400, 404) },
      },
    },
    async (request) => presentOne(await tasks.get.execute(request.params.id)),
  );

  app.post(
    "/tasks",
    {
      schema: {
        tags,
        summary: "Cria uma tarefa",
        description: "Um time inexistente em `teamIds` responde 404 TEAM_NOT_FOUND.",
        body: createTaskBodySchema,
        response: { 201: taskEnvelope, ...errorResponses(400, 404) },
      },
    },
    async (request, reply) => {
      const task = await tasks.create.execute(request.body);
      return reply
        .code(201)
        .header("location", `${API_PREFIX}/tasks/${task.id}`)
        .send(await presentOne(task));
    },
  );

  app.put(
    "/tasks/:id",
    {
      schema: {
        tags,
        summary: "Substitui uma tarefa",
        description:
          "Edição completa: `description`, `dueDate` e `teamIds` omitidos são limpos; `status` omitido mantém o atual.",
        params: idParamsSchema,
        body: updateTaskBodySchema,
        response: { 200: taskEnvelope, ...errorResponses(400, 404) },
      },
    },
    async (request) =>
      presentOne(await tasks.update.execute({ taskId: request.params.id, ...request.body })),
  );

  app.patch(
    "/tasks/:id/status",
    {
      schema: {
        tags,
        summary: "Altera só o status da tarefa",
        params: idParamsSchema,
        body: updateTaskStatusBodySchema,
        response: { 200: taskEnvelope, ...errorResponses(400, 404) },
      },
    },
    async (request) =>
      presentOne(
        await tasks.updateStatus.execute({
          taskId: request.params.id,
          status: request.body.status,
        }),
      ),
  );

  app.delete(
    "/tasks/:id",
    {
      schema: {
        tags,
        summary: "Exclui uma tarefa",
        params: idParamsSchema,
        response: { 204: noContentSchema, ...errorResponses(400, 404) },
      },
    },
    async (request, reply) => {
      await tasks.delete.execute(request.params.id);
      return reply.code(204).send(null);
    },
  );
};
