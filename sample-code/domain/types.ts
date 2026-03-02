import type { MessageChannel } from './MessageChannel';

export type ProviderType = 'CLOUD_MESSAGE' | 'PROVIDER_B' | 'PROVIDER_C';

export interface SendMessageCommand {
  orgId: string;
  to: string;
  content: string;
  channel: MessageChannel;
}

export interface ProviderError {
  code: string;
  message: string;
  retryable: boolean;
  raw?: unknown;
}

export interface SendMessageResult {
  success: boolean;
  providerMessageId?: string;
  error?: ProviderError;
}