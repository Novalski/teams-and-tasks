import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { Task } from "../../../domain/entities/task.js";
import { API_PREFIX } from "../api-prefix.js";
import { dataEnvelope, pageEnvelope, toData, toPage } from "../envelope.js";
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
        querystring: listTasksQuerySchema,
        response: { 200: pageEnvelope(taskResponseSchema) },
      },
    },
    async (request) => {
      const page = await tasks.list.execute(request.query);
      const teamsById = await tasks.resolveTeams.execute(page.items);
      return toPage(page, request.query, (task) => presentTask(task, teamsById));
    },
  );

  app.get(
    "/tasks/:id",
    { schema: { params: idParamsSchema, response: { 200: taskEnvelope } } },
    async (request) => presentOne(await tasks.get.execute(request.params.id)),
  );

  app.post(
    "/tasks",
    { schema: { body: createTaskBodySchema, response: { 201: taskEnvelope } } },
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
        params: idParamsSchema,
        body: updateTaskBodySchema,
        response: { 200: taskEnvelope },
      },
    },
    async (request) =>
      presentOne(await tasks.update.execute({ taskId: request.params.id, ...request.body })),
  );

  app.patch(
    "/tasks/:id/status",
    {
      schema: {
        params: idParamsSchema,
        body: updateTaskStatusBodySchema,
        response: { 200: taskEnvelope },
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

  app.delete("/tasks/:id", { schema: { params: idParamsSchema } }, async (request, reply) => {
    await tasks.delete.execute(request.params.id);
    return reply.code(204).send();
  });
};
