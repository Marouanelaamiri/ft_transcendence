import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "prisma/prisma.service";
import { UpdateUserDto } from "./dto/updateUser.dto";
import { Prisma } from "@prisma/client";

/// [start] iaskour 
/// from this 
// import { fileTypeFromBuffer } from "file-type";
/// to this :
import { fromBuffer } from "file-type";
/// [end]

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

  async uploadAvatar(userId: string, file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException("Please upload an image.");
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    /// [start] iaskour
    /// from this 
    // const fileType = await fileTypeFromBuffer(file.buffer);
    /// to this :
    const fileType = await fromBuffer(file.buffer);

    if (
      !fileType ||
      !allowedTypes.includes(fileType.mime) ||
      file.mimetype !== fileType.mime
    ) {
      throw new BadRequestException(
        "Only valid JPEG, PNG and WebP images are allowed.",
      );
    }

    return this.prisma.userAvatar.upsert({
      where: { userId },
      create: {
        userId,
        data: file.buffer,
        mimeType: file.mimetype,
        size: file.size,
      },
      update: {
        data: file.buffer,
        mimeType: file.mimetype,
        size: file.size,
      },
      select: {
        id: true,
        mimeType: true,
        size: true,
        updatedAt: true,
      },
    });
  }

  async getAvatar(userId: string) {
    const avatar = await this.prisma.userAvatar.findUnique({
      where: { userId },
    });

    if (!avatar) {
      throw new NotFoundException("Avatar not found.");
    }

    return avatar;
  }

  async deleteAvatar(userId: string) {
    const avatar = await this.prisma.userAvatar.findUnique({
      where: { userId },
    });

    if (!avatar) {
      throw new NotFoundException("Avatar not found.");
    }

    await this.prisma.userAvatar.delete({ where: { userId } });

    return { message: "Avatar deleted successfully." };
  }
}
