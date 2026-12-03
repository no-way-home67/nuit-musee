import { Controller, Get, NotFoundException, Param, ParseIntPipe, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('exhibits')
export class ExhibitsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  findAll(
    @Query('q') q?: string,
    @Query('room') room?: string,
    @Query('year', new ParseIntPipe({ optional: true })) year?: number,
  ) {
    return this.prisma.exhibit.findMany({
      where: {
        OR: q
          ? [
              { title: { contains: q, mode: 'insensitive' } },
              { summary: { contains: q, mode: 'insensitive' } },
            ]
          : undefined,
        room: room ? { slug: room } : undefined,
        year,
      },
      orderBy: { year: 'asc' },
      include: { room: true },
    });
  }

  @Get(':slug')
  async findOne(@Param('slug') slug: string) {
    const exhibit = await this.prisma.exhibit.findUnique({
      where: { slug },
      include: { room: true },
    });
    if (!exhibit) throw new NotFoundException();
    return exhibit;
  }
}
