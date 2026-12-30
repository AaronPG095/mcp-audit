import type { InspectionRule } from '../types.js';
import {
  ruleCrossToolShadowing,
  ruleExfiltrationDirective,
  ruleHiddenUnicode,
  rulePromptInjectionDirective,
} from './dynamic/injection.js';
import {
  evaluateSchemaTokenBloat,
  ruleSchemaTokenBloat,
  SCHEMA_BLOAT_TOKEN_THRESHOLD,
  SCHEMA_BLOAT_TOOL_THRESHOLD,
} from './dynamic/performance.js';
import { estimateToolSchemaTokens } from './dynamic/helpers.js';
import { evaluateDynamicToxicCombination } from './dynamic/toxic.js';

export {
  estimateToolSchemaTokens,
  evaluateDynamicToxicCombination,
  evaluateSchemaTokenBloat,
  ruleCrossToolShadowing,
  ruleExfiltrationDirective,
  ruleHiddenUnicode,
  rulePromptInjectionDirective,
  ruleSchemaTokenBloat,
  SCHEMA_BLOAT_TOKEN_THRESHOLD,
  SCHEMA_BLOAT_TOOL_THRESHOLD,
};

export const DYNAMIC_INSPECTION_RULES: InspectionRule[] = [
  rulePromptInjectionDirective,
  ruleExfiltrationDirective,
  ruleCrossToolShadowing,
  ruleHiddenUnicode,
  ruleSchemaTokenBloat,
];
