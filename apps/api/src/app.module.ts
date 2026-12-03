import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { RoomsController } from './rooms/rooms.controller';
import { ExhibitsController } from './exhibits/exhibits.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
  controllers: [RoomsController, ExhibitsController],
})
export class AppModule {}
