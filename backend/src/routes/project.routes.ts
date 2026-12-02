import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import {
  validateBody,
  validateParams,
} from "../middleware/validate.middleware";
import {
  addProjectMemberSchema,
  createProjectSchema,
  projectIdSchema,
  projectMemberParamsSchema,
  updateProjectSchema,
} from "../validators/project.validators";
import * as projectController from "../controllers/project.controller";
import { router as taskRouter } from './task.routes';

export const router = Router();

router.use(requireAuth);

router.post(
  "/",
  validateBody(createProjectSchema),
  projectController.createProject,
);
router.get("/", projectController.getUserProjects);

router.get(
  "/:id",
  validateParams(projectIdSchema),
  projectController.getProjectById,
);
router.patch(
  "/:id",
  validateParams(projectIdSchema),
  validateBody(updateProjectSchema),
  projectController.updateProject,
);
router.delete(
  "/:id",
  validateParams(projectIdSchema),
  projectController.deleteProject,
);

router.post(
  "/:id/members",
  validateParams(projectIdSchema),
  validateBody(addProjectMemberSchema),
  projectController.addProjectMember,
);
router.delete(
  "/:id/members/:userId",
  validateParams(projectMemberParamsSchema),
  projectController.removeProjectMember,
);
router.use('/:id/tasks', taskRouter);
export default router;
