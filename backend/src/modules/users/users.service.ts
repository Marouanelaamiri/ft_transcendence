import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";
import { UpdateUserDto } from "./dto/updateUser.dto";
import { GlobalRole, Prisma } from "@prisma/client";
import { fileTypeFromBuffer } from "file-type";

import { join } from "path";
import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly avatarDirectory = join(process.cwd(), "uploads", "avatars");

  async findUserByID(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        twoFactorEnabled: true,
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
        },
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          status: true,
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

  async uploadAvatar(userId: string, file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException("Please upload an image.");
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const fileType = await fileTypeFromBuffer(file.buffer);

    if (
      !fileType ||
      !allowedTypes.includes(fileType.mime) ||
      file.mimetype !== fileType.mime
    ) {
      throw new BadRequestException("Invalid image format.");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarUrl: true },
    });

    if (!user) {
      throw new NotFoundException("User not found.");
    }

    const filename = `${randomUUID()}.${fileType.ext}`;
    await mkdir(this.avatarDirectory, { recursive: true });

    const filePath = join(this.avatarDirectory, filename);

    await writeFile(filePath, file.buffer);

    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: { avatarUrl: filename },
        select: {
          id: true,
          avatarUrl: true,
        },
      });
    } catch (error) {
      await unlink(filePath);
      throw error;
    }

    if (user.avatarUrl) {
      const oldPath = join(this.avatarDirectory, user.avatarUrl);
      await unlink(oldPath).catch(() => undefined);
    }

    return {
      message: "Avatar uploaded successfully.",
      avatarUrl: filename,
    };
  }

  async deleteAvatar(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarUrl: true },
    });

    if (!user) {
      throw new NotFoundException("User not found.");
    }

    if (!user.avatarUrl) {
      throw new NotFoundException("Avatar not found.");
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: null },
    });
    const filePath = join(this.avatarDirectory, user.avatarUrl);

    await unlink(filePath);
    return { message: "Avatar deleted successfully." };
  }

  async deleteAccount(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          globalRole: true,
          avatarUrl: true,
        },
      });

      if (!user) {
        throw new NotFoundException("User not found");
      }

      if (user.globalRole === GlobalRole.SUPER_ADMIN) {
        throw new ForbiddenException("Cannot delete the Super Admin");
      }

      await tx.deletedUser.create({
        data: {
          userId: user.id,
        },
      });

      // Remove invitations addressed to this user.
      await tx.invitation.deleteMany({
        where: { email: user.email },
      });

      // Remove notifications triggered by this user.
      await tx.notification.deleteMany({
        where: { actorId: userId },
      });

      // Permanently delete the user.
      const result = await tx.user.deleteMany({
        where: {
          id: userId,
          globalRole: GlobalRole.USER,
        },
      });

      if (result.count !== 1) {
        throw new ConflictException("User status has changed");
      }

      //Delete the avatar from disk after the database transaction succeeds.
      if (user.avatarUrl) {
        const filePath = join(this.avatarDirectory, user.avatarUrl);

        await unlink(filePath).catch((error: NodeJS.ErrnoException) => {
          if (error.code !== "ENOENT") {
            throw error;
          }
        });
      }

      return {
        message: "User deleted successfully",
      };
    });
  }
}
