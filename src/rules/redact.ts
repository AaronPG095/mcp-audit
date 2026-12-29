export interface SecretPattern {
  label: string;
  regex: RegExp;
}

export const KNOWN_SECRET_PATTERNS: SecretPattern[] = [
  { label: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: 'GitHub Token', regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/ },
  { label: 'GitHub Fine-Grained PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { label: 'Anthropic API Key', regex: /\bsk-ant-[A-Za-z0-9_-]{16,}\b/ },
  { label: 'OpenAI API Key', regex: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/ },
  { label: 'Google API Key', regex: /\bAIza[0-9A-Za-z_-]{30,}\b/ },
  { label: 'Slack Token', regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  { label: 'Stripe Key', regex: /\b(?:sk|rk)_live_[0-9A-Za-z]{16,}\b/ },
  { label: 'Private Key Header', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
];

const SECRET_KEY_NAME_PATTERN =
  '(?:key|token|secret|password|passwd|pwd|credential|auth|authorization|api_key|apikey|private)';

export const SECRET_KEY_NAME_REGEX = new RegExp(SECRET_KEY_NAME_PATTERN, 'i');

function redactKnownPatterns(input: string): string {
  let out = input;
  for (const pattern of KNOWN_SECRET_PATTERNS) {
    const globalRegex = new RegExp(pattern.regex.source, `${pattern.regex.flags.replace('g', '')}g`);
    out = out.replace(globalRegex, (match) => redactSecret(match));
  }
  return out;
}

function redactSecretFlagName(flagName: string): string {
  return redactKnownPatterns(flagName);
}
const INLINE_ASSIGN_SECRET_REGEX = new RegExp(
  `\\b([A-Za-z_]?[A-Za-z0-9_]*${SECRET_KEY_NAME_PATTERN}[A-Za-z0-9_]*)=("[^"]*"|'[^']*'|[^\\s"']+)`,
  'gi',
);
const INLINE_AUTH_HEADER_REGEX =
  /\b(Authorization:[ \t]*)(?:([A-Za-z][A-Za-z0-9_-]*[ \t]+))?("[^"\r\n]*"|'[^'\r\n]*'|[^\s"']+)/gi;
const INLINE_HEADER_SECRET_REGEX = new RegExp(
  `\\b(?!Authorization:)([A-Za-z0-9_-]*${SECRET_KEY_NAME_PATTERN}[A-Za-z0-9_-]*:[ \\t]*)("[^"\\r\\n]*"|'[^'\\r\\n]*'|[^"'\\r\\n]+)`,
  'gi',
);

const ENV_REF_VALUE_REGEX =
  /^(?:\$\{[A-Za-z_][A-Za-z0-9_]*\}|%[A-Za-z_][A-Za-z0-9_]*%|\$[A-Za-z_][A-Za-z0-9_]*|\{\{[A-Za-z0-9_.\s-]+\}\}|op:\/\/\S+|env:[A-Za-z_][A-Za-z0-9_]*)$/;

/**
 * Redacts a secret value so raw credentials are never emitted in findings, JSON, or terminal output.
 */
export function redactSecret(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 10) {
    return '[REDACTED]';
  }
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-2)}`;
}

export function isEnvReferenceValue(value: string): boolean {
  return ENV_REF_VALUE_REGEX.test(value.trim());
}

/**
 * Scrubs known credential patterns, Bearer tokens, and secret-named flag assignments from free text.
 */
export function redactSecretsInText(input: string): string {
  let out = input;

  // Scrub complete PEM private key blocks (and truncated blocks without END marker)
  out = out.replace(
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
    (block) => redactSecret(block),
  );

  for (const pattern of KNOWN_SECRET_PATTERNS) {
    const globalRegex = new RegExp(pattern.regex.source, `${pattern.regex.flags.replace('g', '')}g`);
    out = out.replace(globalRegex, (match) => redactSecret(match));
  }

  out = out.replace(/\b(Bearer\s+)([^\s"']+)/gi, (full, prefix: string, token: string) => {
    if (isEnvReferenceValue(token)) return full;
    return `${prefix}${redactSecret(token)}`;
  });

  // Header-style "Authorization: <Scheme> <value>" and "X-API-Key: <value>" (single-line only)
  // Run BEFORE assignment regex so padded base64 values (e.g. X-API-Key:abc==) aren't split at '='
  out = out.replace(
    INLINE_AUTH_HEADER_REGEX,
    (full, headerPrefix: string, schemePart: string | undefined, val: string) => {
      const stripped = val.replace(/^['"]|['"]$/g, '');
      if (isEnvReferenceValue(stripped)) return full;
      return `${headerPrefix}${schemePart ?? ''}${redactSecret(stripped)}`;
    },
  );
  out = out.replace(
    INLINE_HEADER_SECRET_REGEX,
    (full, headerPrefix: string, val: string) => {
      const stripped = val.replace(/^['"]|['"]$/g, '');
      if (isEnvReferenceValue(stripped)) return full;
      return `${headerPrefix}${redactSecret(stripped)}`;
    },
  );

  // Process inline flags with quote-aware tokenization so quoted multiword values
  // (e.g. client --password "correct horse battery staple") and consecutive flags
  // (e.g. client --token --password opaqueValue12345) are both redacted cleanly.
  out = out.replace(/[^\r\n]+/g, (line) => {
    const tokens = line.match(/(?:[^\s"'=]+=(?:"[^"]*"|'[^']*'|[^\s"']+))|"[^"]*"|'[^']*'|[^\s"']+|[ \t]+/g) ?? [line];
    let expectSecret = false;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i] ?? '';
      if (!tok || /^[ \t]+$/.test(tok)) continue;
      if (expectSecret) {
        if (isSecretValueFlag(tok) || KNOWN_BOOLEAN_SECRET_FLAGS.has(tok.toLowerCase())) {
          expectSecret = isSecretValueFlag(tok);
          continue;
        }
        const stripped = tok.replace(/^['"]|['"]$/g, '');
        if (!isEnvReferenceValue(stripped)) {
          const leadQuote = tok.startsWith('"') || tok.startsWith("'") ? tok[0] : '';
          const trailQuote = tok.endsWith('"') || tok.endsWith("'") ? tok[tok.length - 1] : '';
          tokens[i] = `${leadQuote}${redactSecret(stripped)}${trailQuote}`;
        }
        expectSecret = false;
        continue;
      }
      const unquotedTok = tok.replace(/^['"]|['"]$/g, '');
      const eqIdx = unquotedTok.indexOf('=');
      if (eqIdx > 0 && unquotedTok.startsWith('-')) {
        const flagName = unquotedTok.slice(0, eqIdx);
        const val = unquotedTok.slice(eqIdx + 1);
        const stripped = val.replace(/^['"]|['"]$/g, '');
        if (isSecretValueFlag(flagName) && !isEnvReferenceValue(stripped)) {
          tokens[i] = `${redactSecretFlagName(flagName)}=${redactSecret(stripped)}`;
        }
        continue;
      }
      if (isSecretValueFlag(unquotedTok)) {
        tokens[i] = redactSecretFlagName(tok);
        expectSecret = true;
      }
    }
    return tokens.join('');
  });

  out = out.replace(
    INLINE_ASSIGN_SECRET_REGEX,
    (full, keyName: string, val: string) => {
      const stripped = val.replace(/^['"]|['"]$/g, '');
      if (isEnvReferenceValue(stripped)) return full;
      return `${keyName}=${redactSecret(stripped)}`;
    },
  );

  return out;
}

const KNOWN_BOOLEAN_SECRET_FLAGS = new Set([
  '--no-auth',
  '--always-auth',
  '--disable-auth',
  '--enable-auth',
  '--skip-auth',
  '--without-auth',
  '--no-key',
  '--no-token',
  '--no-secret',
  '--no-password',
]);

const SHORT_SECRET_FLAGS = new Set([
  '-token',
  '-password',
  '-passwd',
  '-pwd',
  '-secret',
  '-key',
  '-apikey',
  '-api-key',
  '-auth-token',
  '-access-token',
  '-client-secret',
  '-private-key',
  '-auth',
]);

/**
 * Single source of truth for whether a CLI flag likely takes a secret value argument.
 * Shared by redactArgs() and supply-chain package extraction so they cannot diverge.
 */
export function isSecretValueFlag(arg: string): boolean {
  if (SHORT_SECRET_FLAGS.has(arg.toLowerCase())) return true;
  if (
    /^-[A-Za-z][A-Za-z0-9_.-]+$/.test(arg) &&
    (/[._-]/.test(arg.slice(1)) || /^-[a-z]+(?:Token|Key|Secret|Password|Passwd|Pwd|Auth|Credential)$/.test(arg)) &&
    SECRET_KEY_NAME_REGEX.test(arg)
  ) {
    return true;
  }
  if (!/^--[A-Za-z0-9_.-]+$/.test(arg)) return false;
  if (KNOWN_BOOLEAN_SECRET_FLAGS.has(arg.toLowerCase())) return false;
  return SECRET_KEY_NAME_REGEX.test(arg);
}

/**
 * Redacts a sequence of CLI args while preserving non-secret flags and env var references.
 */
export function redactArgs(args: string[]): string[] {
  const out: string[] = [];
  let redactNext = false;

  for (const arg of args) {
    if (redactNext) {
      if (!isSecretValueFlag(arg) && !KNOWN_BOOLEAN_SECRET_FLAGS.has(arg.toLowerCase())) {
        out.push(isEnvReferenceValue(arg) ? arg : redactSecret(arg));
        redactNext = false;
        continue;
      }
      redactNext = false;
    }

    if (/^--?[A-Za-z0-9_.-]+$/.test(arg) && SECRET_KEY_NAME_REGEX.test(arg)) {
      out.push(redactSecretsInText(arg));
      redactNext = isSecretValueFlag(arg);
      continue;
    }

    const eqIdx = arg.indexOf('=');
    if (eqIdx > 0) {
      const keyOrFlag = arg.slice(0, eqIdx);
      const val = arg.slice(eqIdx + 1);
      if (/^[A-Za-z0-9_.-]+$/.test(keyOrFlag) && SECRET_KEY_NAME_REGEX.test(keyOrFlag)) {
        out.push(`${redactSecretsInText(keyOrFlag)}=${isEnvReferenceValue(val) ? val : redactSecret(val)}`);
        continue;
      }
    }

    out.push(redactSecretsInText(arg));
  }

  return out;
}

/**
 * Computes Shannon entropy (bits per character) of a string.
 */
export function shannonEntropy(value: string): number {
  if (value.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const ch of value) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / value.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}
