import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type SagaMode = 'orchestration' | 'choreography';

@Injectable()
export class SagaModeService {
  private mode: SagaMode;

  constructor(configService: ConfigService) {
    this.mode =
      configService.get<string>('SAGA_MODE') === 'choreography'
        ? 'choreography'
        : 'orchestration';
  }

  getMode() {
    return this.mode;
  }

  isChoreographyEnabled() {
    return this.mode === 'choreography';
  }

  setMode(mode: SagaMode) {
    this.mode = mode;
    return this.mode;
  }
}
