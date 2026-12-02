import { z } from 'zod';

const taskStatus = z.enum(['TODO', 'IN_PROGRESS', 'DONE']);
const taskPriority = z.enum(['LOW', 'MEDIUM', 'HIGH']);

export const createTaskSchema = z.strictObject({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().optional(),
  status: taskStatus.default('TODO'),
  priority: taskPriority.default('MEDIUM'),
  dueDate: z.coerce.date().optional(),
  assigneeId: z.number().int().positive().optional(),
});

export const updateTaskSchema = z
  .strictObject({
    title: z.string().trim().min(1, 'Title cannot be empty').max(200),
    description: z.string().nullable(),
    status: taskStatus,
    priority: taskPriority,
    dueDate: z.coerce.date().nullable(),
    assigneeId: z.number().int().positive().nullable(),
  })
  .partial()
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'Provide at least one field to update',
  });

export const taskParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export const listTasksQuerySchema = z.object({
  status: taskStatus.optional(),
  priority: taskPriority.optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;