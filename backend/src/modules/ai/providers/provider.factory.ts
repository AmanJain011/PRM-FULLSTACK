import { LlmProvider } from './llm-provider.interface';
import { GeminiProvider } from './gemini.provider';
import { SelfHostedProvider } from './self-hosted.provider';

export class LlmProviderFactory {
  static create(config: {
    llm_provider: string;
    gemini_api_key?: string;
    self_hosted_llm_url?: string;
    self_hosted_llm_key?: string;
    self_hosted_llm_model?: string;
    self_hosted_llm_header?: string;
  }): LlmProvider | null {
    const provider = (config.llm_provider || 'gemini').toLowerCase();

    if (provider === 'gemini') {
      if (!config.gemini_api_key) {
        return null;
      }
      return new GeminiProvider(config.gemini_api_key);
    }

    if (provider === 'self_hosted') {
      if (!config.self_hosted_llm_url) {
        return null;
      }
      return new SelfHostedProvider(
        config.self_hosted_llm_url,
        config.self_hosted_llm_key,
        config.self_hosted_llm_model,
        config.self_hosted_llm_header,
      );
    }

    return null;
  }
}