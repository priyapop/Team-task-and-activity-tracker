import bcrypt from 'bcryptjs';
import { Prisma } from '../generated/prisma/client';
import type { LoginInput, RegisterInput } from '../validators/auth.validators';
import {prisma} from '../config/prisma'
import { ApiError } from '../utils/ApiError';

export async function register(input: RegisterInput) {
  const email = input.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'Email is already registered');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  try {
    return await prisma.user.create({
      data: { name: input.name, email, passwordHash },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ApiError(409, 'Email is already registered');
    }
    throw error;
  }
}

export async function login(input: LoginInput){
    const email = input.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({where:{email}});
    
    if(!user){
       throw new ApiError(401, 'Invalid email or password'); 
    }
    const passwordMatch = await bcrypt.compare(
        input.password,
        user.passwordHash
    )

    if(!passwordMatch){
        throw new ApiError(401, 'Invalid email or password');
    }
    
    return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}