import type { ProviderType } from '../domain/types';
import type { IMessageProvider } from '../domain/IMessageProvider';
import { ProviderFactory } from '../infrastructure/ProviderFactory';

export interface OrgProviderSettingRepository {
  getProviderTypeByOrgId(orgId: string): Promise<ProviderType>;
}

// In-memory repo (샘플용)
export class InMemoryOrgProviderSettingRepository
  implements OrgProviderSettingRepository
{
  private readonly map = new Map<string, ProviderType>();

  constructor() {
    // 기본값: 모든 org는 CLOUD_MESSAGE
    this.map.set('org-1', 'CLOUD_MESSAGE');
    this.map.set('org-2', 'CLOUD_MESSAGE');
  }

  async getProviderTypeByOrgId(orgId: string): Promise<ProviderType> {
    return this.map.get(orgId) ?? 'CLOUD_MESSAGE';
  }
}

export class OrgProviderResolver {
  constructor(
    private readonly repo: OrgProviderSettingRepository,
    private readonly factory: ProviderFactory,
  ) {}

  async resolve(orgId: string): Promise<IMessageProvider> {
    const type = await this.repo.getProviderTypeByOrgId(orgId);
    return this.factory.create(type);
  }
}

import type { SendMessageCommand, SendMessageResult } from '../domain/types';
import type { IMessageProvider } from '../domain/IMessageProvider';
import { OrgProviderResolver } from './OrgProviderResolver';

export interface MessageLogRepository {
  createRequest(command: SendMessageCommand): Promise<{ requestId: string }>;
  addAttempt(input: {
    requestId: string;
    success: boolean;
    providerMessageId?: string;
    providerErrorCode?: string;
    providerErrorMessage?: string;
    providerRawResponse?: unknown;
  }): Promise<void>;
  updateStatus(requestId: string, status: 'SUCCESS' | 'FAILED'): Promise<void>;
}

// In-memory log repo (샘플용)
export class InMemoryMessageLogRepository implements MessageLogRepository {
  private seq = 1;

  async createRequest(_: SendMessageCommand): Promise<{ requestId: string }> {
    return { requestId: `req-${this.seq++}` };
  }

  async addAttempt(_: any): Promise<void> {
    // noop
  }

  async updateStatus(_: string, __: 'SUCCESS' | 'FAILED'): Promise<void> {
    // noop
  }
}

export class SendMessageUseCase {
  constructor(
    private readonly resolver: OrgProviderResolver,
    private readonly logRepo: MessageLogRepository,
    // retry 정책은 과제 스코프에서는 단순화 (필요 시 확장 포인트)
    private readonly maxRetry: number = 1,
  ) {}

  async execute(command: SendMessageCommand): Promise<SendMessageResult> {
    const { requestId } = await this.logRepo.createRequest(command);
    const provider: IMessageProvider = await this.resolver.resolve(command.orgId);

    let lastResult: SendMessageResult = {
      success: false,
      error: { code: 'UNKNOWN', message: 'Not attempted', retryable: false },
    };

    for (let attempt = 0; attempt <= this.maxRetry; attempt++) {
      lastResult = await provider.sendMessage(command);

      await this.logRepo.addAttempt({
        requestId,
        success: lastResult.success,
        providerMessageId: lastResult.providerMessageId,
        providerErrorCode: lastResult.error?.code,
        providerErrorMessage: lastResult.error?.message,
        providerRawResponse: lastResult.error?.raw,
      });

      if (lastResult.success) {
        await this.logRepo.updateStatus(requestId, 'SUCCESS');
        return lastResult;
      }

      // retryable이면 한번 더 시도
      if (!lastResult.error?.retryable) break;
    }

    await this.logRepo.updateStatus(requestId, 'FAILED');
    return lastResult;
  }
}
