import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateSystemConfigDto {
  @ApiProperty({
    description: 'The preferred LLM provider name.',
    example: 'gemini',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'LLM provider must be a string' })
  llm_provider?: string;

  @ApiProperty({
    description: 'The API key for the Gemini LLM service.',
    example: 'AIzaSy...',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Gemini API key must be a string' })
  gemini_api_key?: string;

  @ApiProperty({
    description: 'The background cron scheduler execution interval.',
    example: '0 0 * * *',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Scheduler interval must be a string' })
  scheduler_interval?: string;

  @ApiProperty({
    description: 'The maximum allowable hours logged weekly (e.g. 40). Minimum 1, maximum 168.',
    example: 40,
    required: false,
    minimum: 1,
    maximum: 168,
  })
  @IsOptional()
  @IsInt({ message: 'Max weekly hours must be an integer' })
  @Min(1, { message: 'Max weekly hours must be at least 1 hour' })
  @Max(168, { message: 'Max weekly hours cannot exceed 168 hours' })
  max_weekly_hours?: number;

  @ApiProperty({
    description: 'The URL for the self-hosted LLM service.',
    example: 'http://localhost:11434/api/generate',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Self-hosted LLM URL must be a string' })
  self_hosted_llm_url?: string;

  @ApiProperty({
    description: 'The API key for the self-hosted LLM service.',
    example: 'your-secret-api-key',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Self-hosted LLM API key must be a string' })
  self_hosted_llm_key?: string;

  @ApiProperty({
    description: 'The model name for the self-hosted LLM service.',
    example: 'gemma3:12b-it-q8_0',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Self-hosted LLM model name must be a string' })
  self_hosted_llm_model?: string;

  @ApiProperty({
    description: 'The header name used for transmitting the self-hosted LLM API key.',
    example: 'apikey',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Self-hosted LLM API key header name must be a string' })
  self_hosted_llm_header?: string;
}
