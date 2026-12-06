import { IsIn } from 'class-validator';
import type { SagaMode } from '../saga-mode.service.js';

export class UpdateSagaModeDto {
  @IsIn(['orchestration', 'choreography'])
  mode: SagaMode;
}
