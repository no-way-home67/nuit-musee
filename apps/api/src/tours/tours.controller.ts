import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('tours')
export class ToursController {
  constructor(private prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.tour.findMany({ orderBy: { id: 'asc' } });
  }

  @Get(':slug')
  async findOne(@Param('slug') slug: string) {
    const tour = await this.prisma.tour.findUnique({
      where: { slug },
      include: {
        steps: {
          orderBy: { order: 'asc' },
          include: { exhibit: { include: { room: true } } },
        },
      },
    });
    if (!tour) throw new NotFoundException();
    return tour;
  }
}
