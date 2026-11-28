import type { UnifiedPostPayload } from '../types';

export interface SocialPlatformAdapter<TRaw = unknown> {
  normalizePost(raw: TRaw): UnifiedPostPayload;
}
