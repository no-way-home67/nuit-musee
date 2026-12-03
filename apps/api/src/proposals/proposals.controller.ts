import { BadRequestException, Body, Controller, Get, Post } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type ProposalBody = {
  title?: unknown;
  year?: unknown;
  description?: unknown;
};

@Controller('proposals')
export class ProposalsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.proposal.findMany({ orderBy: { createdAt: 'desc' } });
  }

  @Post()
  create(@Body() body: ProposalBody) {
    const { title, year, description } = body;

    if (typeof title !== 'string' || !title.trim() || title.length > 120) {
      throw new BadRequestException('title must be a non-empty string of 120 characters max');
    }
    if (typeof year !== 'number' || !Number.isInteger(year) || year < 2006 || year > 2046) {
      throw new BadRequestException('year must be an integer between 2006 and 2046');
    }
    if (typeof description !== 'string' || !description.trim() || description.length > 1000) {
      throw new BadRequestException('description must be a non-empty string of 1000 characters max');
    }

    return this.prisma.proposal.create({
      data: { title: title.trim(), year, description: description.trim() },
    });
  }
}
