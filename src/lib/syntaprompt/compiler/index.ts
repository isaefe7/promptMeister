// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
// Browser entry: the parts of @syntaprompt/compiler that the Prompt Laboratuvarı uses (token counting lives in ./tokens).
export { parsePrompt, PARSER_ID, type ParseOptions, type ParseReport, type UnitReport, type GoalSource, type Lang } from './parser.js';
export { compile, type CompileOptions, type CompiledPrompt, type CompiledStep, type CompiledMessage } from './transpile.js';
export { getProfile, listProfiles, registerProfile } from './targets/registry.js';
export type { TargetProfile, Part } from './targets/types.js';
export { compress, compressText, type CompressionReport, type Level } from './compress.js';
export { estimateTokens, recommendLevel } from './estimate.js';
