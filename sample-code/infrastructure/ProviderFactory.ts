import type { ProviderType } from '../domain/types';
import type { IMessageProvider } from '../domain/IMessageProvider';
import { CloudMessageProvider } from './CloudMessageProvider';

export class ProviderFactory {
  constructor(private readonly providers: IMessageProvider[]) {}

  create(type: ProviderType): IMessageProvider {
    const found = this.providers.find((p) => p.type === type);
    if (!found) {
      // 실서비스에서는 도메인 에러/운영 알림 등으로 확장
      throw new Error(`Provider not found: ${type}`);
    }
    return found;
  }

  static default(): ProviderFactory {
    // 실서비스에서는 NestJS DI로 Provider들을 주입 받는 형태가 자연스럽움.
    return new ProviderFactory([new CloudMessageProvider()]);
  }
}