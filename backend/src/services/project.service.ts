import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import {
  CreateProjectInput,
  UpdateProjectInput,
  AddProjectMemberInput,
} from "../validators/project.validators";
import { ProjectRole } from "../generated/prisma/client";
import { ApiError } from "../utils/ApiError";

export async function createProject(input: CreateProjectInput, userId: number) {
  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        name: input.name,
        description: input.description,
      },
    });

    await tx.projectMember.create({
      data: {
        projectId: project.id,
        userId,
        role: ProjectRole.ADMIN,
      },
    });

    return project;
  });
}

export async function getUserProjects(userId: number) {
  const memberships = await prisma.projectMember.findMany({
    where: { userId },
    include: { project: true },
    orderBy: { joinedAt: "desc" },
  });

  return memberships.map((m) => ({ ...m.project, myRole: m.role }));
}

async function getMembership(
  db: Prisma.TransactionClient,
  projectId: number,
  userId: number,
) {
  return db.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
}

async function requireMember(
  db: Prisma.TransactionClient,
  projectId: number,
  userId: number,
) {
  const membership = await getMembership(db, projectId, userId);
  if (!membership) throw new ApiError(404, "Project not found");
  return membership;
}

export async function getProjectById(projectId: number, userId: number) {
  const membership = await requireMember(prisma, projectId, userId);

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        select: {
          role: true,
          joinedAt: true,
          user: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });

  if (!project) throw new ApiError(404, "Project not found");
  return { ...project, myRole: membership.role };
}

async function requireAdmin(
  db: Prisma.TransactionClient,
  projectId: number,
  userId: number,
) {
  const membership = await requireMember(db, projectId, userId);
  if (membership.role !== ProjectRole.ADMIN) {
    throw new ApiError(403, "Only project admins can do this");
  }
  return membership;
}

export async function updateProject(
  projectId: number,
  userId: number,
  input: UpdateProjectInput,
) {
  await requireAdmin(prisma, projectId, userId);
  return prisma.project.update({ where: { id: projectId }, data: input });
}

export async function deleteProject(projectId: number, userId: number) {
  await requireAdmin(prisma, projectId, userId);
  // Cascade
  await prisma.project.delete({ where: { id: projectId } });
}

export async function addProjectMember(
  projectId: number,
  actorId: number,
  input: AddProjectMemberInput,
) {
  try {
    return await prisma.$transaction(async (tx) => {
      await requireAdmin(tx, projectId, actorId);

      const user = await tx.user.findUnique({ where: { id: input.userId } });
      if (!user) throw new ApiError(404, 'User not found');

      const existing = await getMembership(tx, projectId, input.userId);
      if (existing) throw new ApiError(409, 'User is already a member');

      return tx.projectMember.create({
        data: { projectId, userId: input.userId, role: ProjectRole.MEMBER, },
        select: {
          role: true,
          joinedAt: true,
          user: { select: { id: true, name: true, email: true } },
        },
      });
    });
  } catch (error) {
    // Two admins adding the same user at once: the composite key rejects the second
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ApiError(409, 'User is already a member');
    }
    throw error;
  }
}

export async function removeProjectMember(
  projectId: number,
  actorId: number,
  targetUserId: number,
) {
  await prisma.$transaction(async (tx) => {
    const actor = await requireMember(tx, projectId, actorId);

    if (actorId !== targetUserId && actor.role !== ProjectRole.ADMIN) {
      throw new ApiError(403, "Only project admins can remove other members");
    }

    const target = await getMembership(tx, projectId, targetUserId);
    if (!target) throw new ApiError(404, "Member not found");

    if (target.role === ProjectRole.ADMIN) {
      const admins = await tx.$queryRaw<{ userId: number }[]>`
        SELECT "userId" FROM "ProjectMember"
        WHERE "projectId" = ${projectId} AND "role" = 'ADMIN'
        FOR UPDATE
      `;

      if (admins.length <= 1) {
        throw new ApiError(
          409,
          "Cannot remove the last admin. Promote another member first, or delete the project.",
        );
      }
    }

    await tx.task.updateMany({
      where: { projectId, assigneeId: targetUserId },
      data: { assigneeId: null },
    });

    await tx.projectMember.delete({
      where: { userId_projectId: { userId: targetUserId, projectId } },
    });
  });
}
