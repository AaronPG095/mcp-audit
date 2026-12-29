import type { Finding, ServerRule } from '../../types.js';
import { redactArgs } from '../redact.js';
import { commandBasename, makeFinding } from './helpers.js';

const EPHEMERAL_RUNNERS = new Set(['npx', 'pnpx', 'bunx', 'uvx']);
const MUTABLE_TAGS = new Set(['latest', 'next', 'canary', 'dev', 'beta', 'alpha', 'nightly', 'edge']);
const VALUE_TAKING_SECRET_FLAGS = new Set([
  '--token',
  '-token',
  '--api-key',
  '--apikey',
  '--password',
  '--passwd',
  '--pwd',
  '--secret',
  '--auth-token',
  '--access-token',
  '--client-secret',
  '--private-key',
  '--key',
]);

function isRemoteSpec(spec: string): boolean {
  return /^(?:https?:\/\/|git\+|github:|gitlab:|bitbucket:|ssh:\/\/)/i.test(spec);
}

function extractRunnerPackages(runner: string, args: string[]): string[] {
  const packages: string[] = [];
  let skipNext = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (skipNext) {
      skipNext = false;
      continue;
    }

    if (arg === '--') {
      break;
    }

    if (arg === '-p' || arg === '--package' || arg === '--from') {
      const next = args[i + 1];
      if (next) {
        packages.push(next);
        skipNext = true;
      }
      continue;
    }

    if (arg.startsWith('--package=') || arg.startsWith('--from=')) {
      const val = arg.split('=', 2)[1];
      if (val) packages.push(val);
      continue;
    }

    if (arg.startsWith('-')) {
      if (runner === 'uvx' && (arg === '--python' || arg === '--with')) {
        skipNext = true;
      } else if (!arg.includes('=') && VALUE_TAKING_SECRET_FLAGS.has(arg.toLowerCase())) {
        const next = args[i + 1];
        if (next && !/^--?[A-Za-z]/.test(next)) {
          skipNext = true;
        }
      }
      continue;
    }

    packages.push(arg);
    break;
  }

  return packages;
}

function hasPinnedVersion(pkgSpec: string, runner: string): { pinned: boolean; reason?: string } {
  if (runner === 'uvx') {
    const eqIdx = pkgSpec.indexOf('==');
    if (eqIdx > 0 && eqIdx < pkgSpec.length - 2) {
      return { pinned: true };
    }
    return { pinned: false, reason: 'missing exact "==<version>" pin' };
  }

  const atIdx = pkgSpec.startsWith('@') ? pkgSpec.indexOf('@', 1) : pkgSpec.indexOf('@');
  if (atIdx === -1 || atIdx === pkgSpec.length - 1) {
    return { pinned: false, reason: 'missing explicit "@<version>" pin' };
  }

  const versionPart = pkgSpec.slice(atIdx + 1).toLowerCase();
  if (MUTABLE_TAGS.has(versionPart)) {
    return { pinned: false, reason: `uses mutable tag "@${versionPart}"` };
  }

  return { pinned: true };
}

// 2. MCP-SC-001: Unpinned Ephemeral Package Runner
export const ruleUnpinnedPackage: ServerRule = {
  id: 'MCP-SC-001',
  severity: 'HIGH',
  title: 'Unpinned ephemeral package runner',
  evaluate(server, config) {
    const runner = commandBasename(server.command);
    if (!EPHEMERAL_RUNNERS.has(runner)) return [];

    const packages = extractRunnerPackages(runner, server.args);
    const findings: Finding[] = [];

    for (const pkg of packages) {
      if (isRemoteSpec(pkg)) continue;
      const check = hasPinnedVersion(pkg, runner);
      if (!check.pinned) {
        const pinExample = runner === 'uvx' ? `${pkg}==1.2.3` : `${pkg}@1.2.3`;
        findings.push(
          makeFinding(
            this,
            config,
            server.name,
            `Server runs "${runner}" with unpinned package "${pkg}" (${check.reason}).`,
            `Pin the package to an exact, audited version (e.g., "${pinExample}") to prevent silent upstream supply-chain drift.`,
            `${server.command} ${redactArgs(server.args).join(' ')}`.trim(),
          ),
        );
      }
    }

    return findings;
  },
};

// 3. MCP-SC-002: Remote / Non-Registry Code Execution
export const ruleRemoteCodeExecution: ServerRule = {
  id: 'MCP-SC-002',
  severity: 'HIGH',
  title: 'Remote or non-registry package execution',
  evaluate(server, config) {
    const runner = commandBasename(server.command);
    const fullCmd = [server.command ?? '', ...server.args].join(' ');
    const redactedFullCmd = [server.command ?? '', ...redactArgs(server.args)].join(' ');

    if (EPHEMERAL_RUNNERS.has(runner)) {
      const packages = extractRunnerPackages(runner, server.args);
      for (const pkg of packages) {
        if (isRemoteSpec(pkg)) {
          return [
            makeFinding(
              this,
              config,
              server.name,
              `Package runner "${runner}" fetches code from a remote/VCS URL ("${pkg}") instead of a versioned registry.`,
              'Install from a trusted package registry pinned to an exact version or vendor and verify a local commit/tarball hash.',
              redactedFullCmd,
            ),
          ];
        }
      }
    }

    if (/(?:curl|wget|irm|invoke-webrequest)\b.*\|\s*(?:sh|bash|zsh|pwsh|powershell|iex)\b/i.test(fullCmd)) {
      return [
        makeFinding(
          this,
          config,
          server.name,
          'Server command downloads and pipes remote code directly into a shell.',
          'Never pipe remote scripts into a shell in MCP configs; install a pinned, verified package instead.',
          redactedFullCmd,
        ),
      ];
    }

    return [];
  },
};

const SHELL_BINARIES = new Set(['cmd', 'powershell', 'pwsh', 'sh', 'bash', 'zsh', 'fish']);
const SHELL_EXEC_FLAGS = new Set(['/c', '/k', '-c', '-command', '-encodedcommand', '-enc']);

// 4. MCP-SC-003: Shell Wrapper Invocation
export const ruleShellWrapper: ServerRule = {
  id: 'MCP-SC-003',
  severity: 'MEDIUM',
  title: 'Server launched via shell wrapper',
  evaluate(server, config) {
    const bin = commandBasename(server.command);
    if (!SHELL_BINARIES.has(bin)) return [];

    const hasExecFlag = server.args.some((a) => SHELL_EXEC_FLAGS.has(a.toLowerCase()));
    if (!hasExecFlag) return [];

    return [
      makeFinding(
        this,
        config,
        server.name,
        `Server "${server.name}" is invoked through shell wrapper "${bin}", obscuring the target binary and expanding command-injection surface.`,
        'Invoke the target executable directly (e.g., "node", "python", or the binary path) instead of wrapping it in a shell.',
        `${server.command} ${redactArgs(server.args).join(' ')}`.trim(),
      ),
    ];
  },
};
