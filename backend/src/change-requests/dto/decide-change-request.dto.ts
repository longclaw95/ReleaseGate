import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { DecisionType } from '../../domain/change-request/types.js';

export class DecideChangeRequestDto {
  @IsEnum(DecisionType)
  type: DecisionType;

  @IsString()
  @IsNotEmpty()
  justification: string;
}
