import type { IMessageProvider } from '../domain/IMessageProvider';
import type { SendMessageCommand, SendMessageResult } from '../domain/types';

export class CloudMessageProvider implements IMessageProvider {
  readonly type = 'CLOUD_MESSAGE' as const;

  // 실제 서비스에서는 여기서 CloudMessage API 호출 + 응답 매핑을 수행
  async sendMessage(command: SendMessageCommand): Promise<SendMessageResult> {
    // mock: 성공 응답
    return {
      success: true,
      providerMessageId: `cloud-${Date.now()}`,
    };
  }
}