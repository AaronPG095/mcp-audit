import type { ConfigRule, ServerRule } from '../types.js';
import { ruleInsecureTransport } from './static/network.js';
import {
  ruleBroadEnvForwarding,
  ruleToxicCombination,
  ruleUnrestrictedFilesystem,
  ruleUnsandboxedExecution,
} from './static/privilege.js';
import { ruleHardcodedSecrets } from './static/secrets.js';
import {
  ruleRemoteCodeExecution,
  ruleShellWrapper,
  ruleUnpinnedPackage,
} from './static/supplyChain.js';

export {
  ruleBroadEnvForwarding,
  ruleHardcodedSecrets,
  ruleInsecureTransport,
  ruleRemoteCodeExecution,
  ruleShellWrapper,
  ruleToxicCombination,
  ruleUnpinnedPackage,
  ruleUnrestrictedFilesystem,
  ruleUnsandboxedExecution,
};

export const STATIC_SERVER_RULES: ServerRule[] = [
  ruleHardcodedSecrets,
  ruleUnpinnedPackage,
  ruleRemoteCodeExecution,
  ruleShellWrapper,
  ruleInsecureTransport,
  ruleUnrestrictedFilesystem,
  ruleUnsandboxedExecution,
  ruleBroadEnvForwarding,
];

export const STATIC_CONFIG_RULES: ConfigRule[] = [ruleToxicCombination];
