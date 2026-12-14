import { IsEnum, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { RiskLevel } from '../../domain/change-request/types.js';

export class CreateChangeRequestDto {
  @IsString()
  @MinLength(3)
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsEnum(RiskLevel)
  riskLevel: RiskLevel;
}
