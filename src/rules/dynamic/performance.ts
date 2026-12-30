import type { DiscoveredConfig, Finding, InspectionRule, ServerInspectionResult } from '../../types.js';
import { estimateToolSchemaTokens, makeDynamicFinding } from './helpers.js';

export const SCHEMA_BLOAT_TOOL_THRESHOLD = 15;
export const SCHEMA_BLOAT_TOKEN_THRESHOLD = 2500;

export function evaluateSchemaTokenBloat(
  inspection: ServerInspectionResult,
  config: DiscoveredConfig,
  thresholds?: { maxTools?: number; maxTokens?: number },
): Finding[] {
  if (inspection.status !== 'ok') return [];
  const maxTools = thresholds?.maxTools ?? SCHEMA_BLOAT_TOOL_THRESHOLD;
  const maxTokens = thresholds?.maxTokens ?? SCHEMA_BLOAT_TOKEN_THRESHOLD;
  const toolCount = inspection.tools.length;
  const estimatedTokens =
    inspection.estimatedSchemaTokens ?? estimateToolSchemaTokens(inspection.tools);

  if (toolCount <= maxTools && estimatedTokens <= maxTokens) {
    return [];
  }

  return [
    makeDynamicFinding(
      ruleSchemaTokenBloat,
      config,
      inspection.serverName,
      `Server "${inspection.serverName}" exposes ${toolCount} tool(s) (~${estimatedTokens} estimated schema tokens), which inflates Turn-1 prompt context.`,
      'Wrap this server with a Code Mode proxy (e.g. contextplane proxy --code-mode) or prune unused tools to collapse the schema footprint.',
      `tools=${toolCount}, estimated_tokens=${estimatedTokens}`,
    ),
  ];
}

// 15. MCP-PERF-001: High MCP tool schema token footprint (Code Mode candidate)
export const ruleSchemaTokenBloat: InspectionRule = {
  id: 'MCP-PERF-001',
  severity: 'INFO',
  title: 'High MCP tool schema token footprint (Code Mode candidate)',
  evaluate(inspection, config) {
    return evaluateSchemaTokenBloat(inspection, config);
  },
};
