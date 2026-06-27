import {
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsInt,
  Min,
  IsBoolean,
  IsOptional,
} from 'class-validator';

export class CreateColumnDto {
  @IsString()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'key debe ser un slug',
  })
  key: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  label: string;

  @IsInt()
  @Min(0)
  order: number;

  @IsOptional()
  @IsBoolean()
  isInitial?: boolean;

  @IsOptional()
  @IsBoolean()
  isTerminal?: boolean;
}
