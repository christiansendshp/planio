import { IsString } from 'class-validator';

export class TransitionDto {
  @IsString()
  status: string;
}
