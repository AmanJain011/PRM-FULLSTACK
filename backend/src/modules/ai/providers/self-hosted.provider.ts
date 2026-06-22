import { LlmProvider } from './llm-provider.interface';

export class SelfHostedProvider implements LlmProvider {
  constructor(
    private readonly url: string,
    private readonly apiKey?: string,
    private readonly model = 'gemma3:12b-it-q8_0',
    private readonly headerName = 'apikey',
  ) { }

  async generateText(prompt: string): Promise<string> {
    if (!this.url) {
      throw new Error('Self-hosted LLM URL is not configured.');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.apiKey) {
      const hName = (this.headerName || 'apikey').trim();
      let cleanKey = this.apiKey.trim();

      const prefixPattern = new RegExp(`^${hName}:`, 'i');
      if (prefixPattern.test(cleanKey)) {
        cleanKey = cleanKey.replace(prefixPattern, '').trim();
      }

      if (hName.toLowerCase() !== 'authorization') {
        cleanKey = cleanKey.replace(/^bearer\s+/i, '').trim();
      }

      if (hName.toLowerCase() === 'authorization') {
        headers[hName] = cleanKey.startsWith('Bearer ')
          ? cleanKey
          : `Bearer ${cleanKey}`;
      } else {
        headers[hName] = cleanKey;
      }
    }

    const body = {
      model: this.model,
      prompt: prompt,
      stream: false,
    };

    const response = await fetch(this.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`Self-hosted LLM request failed with status ${response.status}: ${errorText || response.statusText}`);
    }

    const data = await response.json();

    if (data && typeof data.response === 'string') {
      return data.response;
    }

    if (data && Array.isArray(data.choices) && data.choices.length > 0) {
      const firstChoice = data.choices[0];
      if (typeof firstChoice.text === 'string') {
        return firstChoice.text;
      }
      if (firstChoice.message && typeof firstChoice.message.content === 'string') {
        return firstChoice.message.content;
      }
    }

    if (data && typeof data.text === 'string') {
      return data.text;
    }
    if (typeof data === 'string') {
      return data;
    }
    return JSON.stringify(data);
  }
}