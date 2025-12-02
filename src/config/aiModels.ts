// Central AI models configuration
// Add here flags to enable/disable AI models per client or globally.

export type AiModelConfig = {
  // enable Claude Haiku 4.5 for all clients when true
  enableClaudeHaiku45: boolean;

  // optional: list of clients this applies to; 'all' means every client
  clients: string[] | 'all';
};

const aiModelsConfig: AiModelConfig = {
  enableClaudeHaiku45: true,
  clients: 'all',
};

export default aiModelsConfig;
