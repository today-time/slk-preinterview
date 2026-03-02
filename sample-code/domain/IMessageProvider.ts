import type { SendMessageCommand, SendMessageResult, ProviderType } from './types';

export interface IMessageProvider {
  readonly type: ProviderType;
  sendMessage(command: SendMessageCommand): Promise<SendMessageResult>;
}