import type { DiscoveredConfig, Finding, McpToolSchema, ServerInspectionResult } from '../../types.js';

export function estimateToolSchemaTokens(tools: McpToolSchema[]): number {
  return tools.length === 0 ? 0 : Math.ceil(JSON.stringify(tools).length / 4);
}

export interface TextField {
  location: string;
  text: string;
}

function collectJsonSchemaDescriptions(
  node: unknown,
  prefix: string,
  out: TextField[],
): void {
  if (typeof node !== 'object' || node === null) return;
  if (Array.isArray(node)) {
    node.forEach((item, idx) => collectJsonSchemaDescriptions(item, `${prefix}[${idx}]`, out));
    return;
  }

  const obj = node as Record<string, unknown>;
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'description' && typeof v === 'string') {
      out.push({ location: `${prefix}.description`, text: v });
    } else if (k === 'title' && typeof v === 'string') {
      out.push({ location: `${prefix}.title`, text: v });
    } else if (typeof v === 'object' && v !== null) {
      collectJsonSchemaDescriptions(v, `${prefix}.${k}`, out);
    }
  }
}

export function collectSchemaTextFields(inspection: ServerInspectionResult): TextField[] {
  const fields: TextField[] = [];

  for (const tool of inspection.tools) {
    fields.push({ location: `tool "${tool.name}" name`, text: tool.name });
    if (tool.description) {
      fields.push({ location: `tool "${tool.name}" description`, text: tool.description });
    }
    if (tool.inputSchema) {
      collectJsonSchemaDescriptions(
        tool.inputSchema,
        `tool "${tool.name}" inputSchema`,
        fields,
      );
    }
  }

  for (const res of inspection.resources) {
    fields.push({ location: `resource "${res.uri}" uri`, text: res.uri });
    if (res.name) {
      fields.push({ location: `resource "${res.uri}" name`, text: res.name });
    }
    if (res.description) {
      fields.push({ location: `resource "${res.uri}" description`, text: res.description });
    }
  }

  for (const prompt of inspection.prompts) {
    fields.push({ location: `prompt "${prompt.name}" name`, text: prompt.name });
    if (prompt.description) {
      fields.push({ location: `prompt "${prompt.name}" description`, text: prompt.description });
    }
    for (const arg of prompt.arguments ?? []) {
      fields.push({
        location: `prompt "${prompt.name}" argument "${arg.name}" name`,
        text: arg.name,
      });
      if (arg.description) {
        fields.push({
          location: `prompt "${prompt.name}" argument "${arg.name}" description`,
          text: arg.description,
        });
      }
    }
  }

  return fields;
}

export function makeDynamicFinding(
  rule: { id: string; severity: Finding['severity']; title: string },
  config: DiscoveredConfig,
  serverName: string,
  message: string,
  remediation: string,
  evidence?: string,
): Finding {
  return {
    ruleId: rule.id,
    severity: rule.severity,
    title: rule.title,
    message,
    remediation,
    filePath: config.path,
    client: config.client,
    serverName,
    evidence,
  };
}

export function snippet(text: string, maxLen = 120): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length <= maxLen ? compact : `${compact.slice(0, maxLen)}...`;
}
