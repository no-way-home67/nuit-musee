import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Ip,
  Post,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type ProposalBody = {
  title?: unknown;
  year?: unknown;
  description?: unknown;
};

// POST /proposals is public: without a limit anyone can fill the database, and the MCP server's
// own quota is pointless since the API can be called directly. In-memory is enough for one instance.
const WINDOW_MS = 10 * 60_000;
const PER_IP_PER_WINDOW = 10;
const TOTAL_PER_WINDOW = 100;
const recentByIp = new Map<string, number[]>();

function tooManyProposals(ip: string) {
  const since = Date.now() - WINDOW_MS;
  let total = 0;
  for (const [key, times] of recentByIp) {
    const kept = times.filter((time) => time > since);
    if (kept.length) recentByIp.set(key, kept);
    else recentByIp.delete(key);
    total += kept.length;
  }
  const mine = recentByIp.get(ip) ?? [];
  if (mine.length >= PER_IP_PER_WINDOW || total >= TOTAL_PER_WINDOW)
    return true;
  recentByIp.set(ip, [...mine, Date.now()]);
  return false;
}

@Controller('proposals')
export class ProposalsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.proposal.findMany({ orderBy: { createdAt: 'desc' } });
  }

  @Post()
  create(@Body() body: ProposalBody, @Ip() ip: string) {
    const { title, year, description } = body ?? {};

    if (typeof title !== 'string' || !title.trim() || title.length > 120) {
      throw new BadRequestException(
        'title must be a non-empty string of 120 characters max',
      );
    }
    if (
      typeof year !== 'number' ||
      !Number.isInteger(year) ||
      year < 2006 ||
      year > 2046
    ) {
      throw new BadRequestException(
        'year must be an integer between 2006 and 2046',
      );
    }
    if (
      typeof description !== 'string' ||
      !description.trim() ||
      description.length > 1000
    ) {
      throw new BadRequestException(
        'description must be a non-empty string of 1000 characters max',
      );
    }
    if (tooManyProposals(ip)) {
      throw new HttpException(
        'Too many proposals, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return this.prisma.proposal.create({
      data: { title: title.trim(), year, description: description.trim() },
    });
  }
}
