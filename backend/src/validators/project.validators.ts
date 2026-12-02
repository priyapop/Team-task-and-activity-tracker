import z from "zod"

export const createProjectSchema = z.object({
    name: z.string().trim().min(1, 'Project name is required').max(100),
    description:z.string().optional(),
})

export const updateProjectSchema = z
  .strictObject({
    name: z.string().trim().min(1, 'Name cannot be empty'),
    description: z.string().nullable(),
  })
  .partial()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: 'Provide at least one field to update' },
  );

export const projectIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const addProjectMemberSchema = z.strictObject({
  userId: z.number().int().positive(),
});

export const projectMemberParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type AddProjectMemberInput = z.infer<typeof addProjectMemberSchema>;