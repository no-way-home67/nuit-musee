import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('exhibits')
export class ExhibitsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  findAll(
    @Query('q') q?: unknown,
    @Query('room') room?: unknown,
    @Query('year', new ParseIntPipe({ optional: true })) year?: number,
  ) {
    // `?q=a&q=b` arrives as an array, which Prisma rejects with a 500: answer 400 instead.
    if (q !== undefined && (typeof q !== 'string' || q.length > 100)) {
      throw new BadRequestException(
        'q must be a single string of 100 characters max',
      );
    }
    if (room !== undefined && typeof room !== 'string') {
      throw new BadRequestException('room must be a single string');
    }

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
