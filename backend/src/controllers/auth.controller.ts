import { Request, Response } from "express";
import * as authService from "../services/auth.services";

export async function registerController(req: Request, res: Response) {
  const user = await authService.register(req.body);
  res.status(201).json({
    status: "success",
    data: { user },
  });
}

export async function loginController(req: Request, res: Response) {
  const result = await authService.login(req.body);
  res.status(200).json({
    status: "success",
    data: result,
  });
}

export async function getCurrentUser(req: Request, res: Response) {
  const userId = res.locals.userId as number;
  const user = await authService.getCurrentUser(userId);
  res.status(200).json({
    status: "success",
    data: { user },
  });
}
