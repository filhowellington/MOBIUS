// Public endpoint metadata only. Credentials stay in the server process.
export const providers = {
  OpenAI: ['https://api.openai.com/v1', 'gpt-4o-mini'],
  OpenRouter: ['https://openrouter.ai/api/v1', 'openai/gpt-4o-mini'],
  Anthropic: ['https://api.anthropic.com/v1', ''],
  Gemini: ['https://generativelanguage.googleapis.com/v1beta/openai', ''],
  DeepSeek: ['https://api.deepseek.com', ''],
  Kimi: ['https://api.moonshot.ai/v1', ''],
  xAI: ['https://api.x.ai/v1', ''],
  OpenCode: ['https://opencode.ai/inference/openai/v1', ''],
  Personalizado: ['', '']
};
