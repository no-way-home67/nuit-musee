import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('rooms')
export class RoomsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.room.findMany({ orderBy: { order: 'asc' } });
  }

  @Get(':slug')
  async findOne(@Param('slug') slug: string) {
    const room = await this.prisma.room.findUnique({
      where: { slug },
      include: { exhibits: { orderBy: { year: 'asc' } } },
    });
    if (!room) throw new NotFoundException();
    return room;
  }
}