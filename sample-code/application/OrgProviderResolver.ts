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