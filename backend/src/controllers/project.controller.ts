import { Request, Response } from 'express';
import * as projectService from '../services/project.service';

export async function createProject(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const project = await projectService.createProject(req.body, userId);
  res.status(201).json(project);
}

export async function getUserProjects(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const projects = await projectService.getUserProjects(userId);
  res.status(200).json(projects);
}

export async function getProjectById(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id } = res.locals.params as { id: number };
  const project = await projectService.getProjectById(id, userId);
  res.status(200).json(project);
}

export async function updateProject(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id } = res.locals.params as { id: number };
  const project = await projectService.updateProject(id, userId, req.body);
  res.status(200).json(project);
}

export async function deleteProject(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id } = res.locals.params as { id: number };
  await projectService.deleteProject(id, userId);
  res.status(204).send();
}

export async function addProjectMember(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id } = res.locals.params as { id: number };
  const member = await projectService.addProjectMember(id, userId, req.body);
  res.status(201).json(member);
}

export async function removeProjectMember(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const { id, userId: targetUserId } = res.locals.params as {
    id: number;
    userId: number;
  };
  await projectService.removeProjectMember(id, userId, targetUserId);
  res.status(204).send();
}