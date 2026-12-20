import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class AddChargeItemDto {
  @ApiProperty({ example: 'DIAG-MRI' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'Cardiac MRI Scan' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 42000 })
  @IsInt()
  @Min(1)
  unitCents: number;
}
