import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";
import { UpdateUserDto } from "./dto/updateUser.dto";
import { Prisma } from "@prisma/client";
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findUserByID(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
      },
    });
    if (!user) {
      throw new NotFoundException("User not found.");
    }
    return user;
  }

  async updateUserProfile(userId: string, dto: UpdateUserDto) {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: {
          name: dto.name,
          avatarUrl: dto.avatarUrl,
        },
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        throw new NotFoundException("User not found.");
      }

      throw error;
    }
  }
}
