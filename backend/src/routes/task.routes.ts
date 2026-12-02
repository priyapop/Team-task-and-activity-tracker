import { Router } from 'express';
import { validateBody, validateParams ,validateQuery} from '../middleware/validate.middleware';
import { projectIdSchema } from '../validators/project.validators';
import {
  createTaskSchema,
  taskParamsSchema,
  updateTaskSchema,
  listTasksQuerySchema
} from '../validators/task.validator';
import * as taskController from '../controllers/task.controller';

export const router = Router({ mergeParams: true });

router.post(
  '/',
  validateParams(projectIdSchema),
  validateBody(createTaskSchema),
  taskController.createTask,
);
router.get(
  '/',
  validateParams(projectIdSchema),
  validateQuery(listTasksQuerySchema),
  taskController.listTasks,
);

router.get('/:taskId', validateParams(taskParamsSchema), taskController.getTask);
router.patch(
  '/:taskId',
  validateParams(taskParamsSchema),
  validateBody(updateTaskSchema),
  taskController.updateTask,
);
router.delete('/:taskId', validateParams(taskParamsSchema), taskController.deleteTask);