import type { Finding, ServerRule } from '../../types.js';
import { redactArgs } from '../redact.js';
import { isLocalhostUrl, makeFinding } from './helpers.js';

// 5. MCP-NET-001: Insecure Remote Transport / Disabled TLS
export const ruleInsecureTransport: ServerRule = {
  id: 'MCP-NET-001',
  severity: 'HIGH',
  title: 'Insecure remote transport or disabled TLS verification',
  evaluate(server, config) {
    const findings: Finding[] = [];

    if (server.url && /^http:\/\//i.test(server.url) && !isLocalhostUrl(server.url)) {
      findings.push(
        makeFinding(
          this,
          config,
          server.name,
          `Remote MCP URL "${server.url}" uses unencrypted HTTP.`,
          'Use HTTPS ("https://") for all non-localhost MCP endpoints to protect tokens and tool payloads in transit.',
          `url = ${server.url}`,
        ),
      );
    }

    if (server.env.NODE_TLS_REJECT_UNAUTHORIZED === '0' || server.env.PYTHONHTTPSVERIFY === '0') {
      findings.push(
        makeFinding(
          this,
          config,
          server.name,
          'TLS certificate verification is disabled via environment variable.',
          'Remove NODE_TLS_REJECT_UNAUTHORIZED=0 / PYTHONHTTPSVERIFY=0 and configure proper CA trust instead.',
          server.env.NODE_TLS_REJECT_UNAUTHORIZED === '0'
            ? 'NODE_TLS_REJECT_UNAUTHORIZED=0'
            : 'PYTHONHTTPSVERIFY=0',
        ),
      );
    }

    if (server.args.some((a) => a === '--insecure' || a === '-k')) {
      findings.push(
        makeFinding(
          this,
          config,
          server.name,
          'TLS verification bypass flag ("--insecure" / "-k") passed in server args.',
          'Remove the insecure TLS flag and use valid certificates.',
          redactArgs(server.args).join(' '),
        ),
      );
    }

    return findings;
  },
};
