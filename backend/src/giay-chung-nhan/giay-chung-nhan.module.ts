import { Module } from '@nestjs/common';
import { GiayChungNhanController } from './giay-chung-nhan.controller';
import { GiayChungNhanService } from './giay-chung-nhan.service';

@Module({
  controllers: [GiayChungNhanController],
  providers: [GiayChungNhanService],
  exports: [GiayChungNhanService],
})
export class GiayChungNhanModule {}
