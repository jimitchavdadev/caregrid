import { ApiProperty } from '@nestjs/swagger';
import { BedStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateBedStatusDto {
  @ApiProperty({ enum: BedStatus })
  @IsEnum(BedStatus)
  status: BedStatus;
}
