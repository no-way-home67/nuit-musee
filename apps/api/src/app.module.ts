import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { RoomsController } from './rooms/rooms.controller';
import { ExhibitsController } from './exhibits/exhibits.controller';
import { ToursController } from './tours/tours.controller';
import { ProposalsController } from './proposals/proposals.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
  controllers: [RoomsController, ExhibitsController, ToursController, ProposalsController],
})
export class AppModule {}
