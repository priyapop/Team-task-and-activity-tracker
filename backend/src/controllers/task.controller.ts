import { Request, Response } from 'express';
import * as taskService from '../services/task.service';
import type { ListTasksQuery } from '../validators/task.validator';

type Params = { id: number; taskId: number };

export async function createTask(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id } = res.locals.params as Params;
  const task = await taskService.createTask(id, userId, req.body);
  res.status(201).json(task);
}

export async function getTask(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id, taskId } = res.locals.params as Params;
  res.status(200).json(await taskService.getTask(id, taskId, userId));
}

export async function updateTask(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id, taskId } = res.locals.params as Params;
  res.status(200).json(await taskService.updateTask(id, taskId, userId, req.body));
}

export async function deleteTask(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id, taskId } = res.locals.params as Params;
  await taskService.deleteTask(id, taskId, userId);
  res.status(204).send();
}

export async function listTasks(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id } = res.locals.params as Params;
  const query = res.locals.query as ListTasksQuery;
  res.status(200).json(await taskService.listTasks(id, userId, query));
}