import { z } from "zod";

/** `/:id` das rotas de times e tarefas. Um id que não é UUID responde 400. */
export const idParamsSchema = z.object({
  id: z.uuid(),
});

export type IdParams = z.infer<typeof idParamsSchema>;
