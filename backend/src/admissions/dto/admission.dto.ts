import { ApiProperty } from '@nestjs/swagger';
import { AcuityLevel } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateAdmissionDto {
  @ApiProperty()
  @IsUUID()
  patientId: string;

  @ApiProperty()
  @IsUUID()
  departmentId: string;

  @ApiProperty()
  @IsUUID()
  bedId: string;

  @ApiProperty()
  @IsUUID()
  attendingId: string;

  @ApiProperty({ enum: AcuityLevel })
  @IsEnum(AcuityLevel)
  acuity: AcuityLevel;

  @ApiProperty({ example: 'Chest tightness and elevated troponin' })
  @IsString()
  @IsNotEmpty()
  chiefComplaint: string;
}

export class TransferBedDto {
  @ApiProperty()
  @IsUUID()
  targetBedId: string;
}
