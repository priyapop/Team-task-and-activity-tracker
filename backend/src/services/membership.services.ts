import { Prisma, ProjectRole } from '../generated/prisma/client';
import { ApiError } from '../utils/ApiError';

export async function getMembership(
  db: Prisma.TransactionClient,
  projectId: number,
  userId: number,
) {
  return db.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
}

export async function requireMember(
  db: Prisma.TransactionClient,
  projectId: number,
  userId: number,
) {
  const membership = await getMembership(db, projectId, userId);
  if (!membership) throw new ApiError(404, 'Project not found');
  return membership;
}

export async function requireAdmin(
  db: Prisma.TransactionClient,
  projectId: number,
  userId: number,
) {
  const membership = await requireMember(db, projectId, userId);
  if (membership.role !== ProjectRole.ADMIN) {
    throw new ApiError(403, 'Only project admins can do this');
  }
  return membership;
}