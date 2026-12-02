import { prisma } from "../config/prisma";
import { Prisma, ProjectRole } from "../generated/prisma/client";
import { ApiError } from "../utils/ApiError";
import {
  getMembership,
  requireAdmin,
  requireMember,
} from "./membership.services";
import type {
  CreateTaskInput,
  UpdateTaskInput,
  ListTasksQuery
} from "../validators/task.validator";

const taskInclude = {
  assignee: { select: { id: true, name: true, email: true } },
} satisfies Prisma.TaskInclude;

async function assertAssigneeIsMember(
  db: Prisma.TransactionClient,
  projectId: number,
  assigneeId: number,
) {
  const membership = await getMembership(db, projectId, assigneeId);
  if (!membership) {
    throw new ApiError(400, "Assignee must be a member of this project");
  }
}

async function findTaskInProject(
  db: Prisma.TransactionClient,
  projectId: number,
  taskId: number,
) {
  const task = await db.task.findFirst({ where: { id: taskId, projectId } });
  if (!task) throw new ApiError(404, "Task not found");
  return task;
}

export async function createTask(
  projectId: number,
  userId: number,
  input: CreateTaskInput,
) {
  return prisma.$transaction(async (tx) => {
    await requireAdmin(tx, projectId, userId);

    if (input.assigneeId !== undefined) {
      await assertAssigneeIsMember(tx, projectId, input.assigneeId);
    }

    return tx.task.create({
      data: { ...input, projectId },
      include: taskInclude,
    });
  });
}


export async function listTasks(
  projectId: number,
  userId: number,
  query: ListTasksQuery,
) {
  await requireMember(prisma, projectId, userId);

  const { status, priority, search, page, limit } = query;

  const where: Prisma.TaskWhereInput = {
    projectId,
    ...(status && { status }),
    ...(priority && { priority }),
    ...(search && {
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const [data, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      include: taskInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.task.count({ where }),
  ]);

  return {
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getTask(
  projectId: number,
  taskId: number,
  userId: number,
) {
  await requireMember(prisma, projectId, userId);

  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId },
    include: taskInclude,
  });
  if (!task) throw new ApiError(404, "Task not found");
  return task;
}

export async function updateTask(
  projectId: number,
  taskId: number,
  userId: number,
  input: UpdateTaskInput,
) {
  return prisma.$transaction(async (tx) => {
    const membership = await requireMember(tx, projectId, userId);
    const task = await findTaskInProject(tx, projectId, taskId);

    if (membership.role !== ProjectRole.ADMIN) {
      if (task.assigneeId !== userId) {
        throw new ApiError(403, "You can only update tasks assigned to you");
      }

      const allowedFields = ["status"];

      const invalidFields = Object.keys(input).filter(
        (field) => !allowedFields.includes(field),
      );

      if (invalidFields.length > 0) {
        throw new ApiError(403, "Members can only update task status");
      }
    }

    if (input.assigneeId !== undefined && input.assigneeId !== null) {
      await assertAssigneeIsMember(tx, projectId, input.assigneeId);
    }

    return tx.task.update({
      where: { id: taskId },
      data: input,
      include: taskInclude,
    });
  });
}

export async function deleteTask(
  projectId: number,
  taskId: number,
  userId: number,
) {
  await requireAdmin(prisma, projectId, userId);

  const { count } = await prisma.task.deleteMany({
    where: { id: taskId, projectId },
  });
  if (count === 0) throw new ApiError(404, "Task not found");
}
