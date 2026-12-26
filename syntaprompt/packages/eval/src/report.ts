import type { Check, EvalReport } from './types.js';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const describe = (c: Check): string => {
  switch (c.type) {
    case 'forbidden':
    case 'required':
      return `${c.type}: ${c.label ?? c.pattern}`;
    case 'bullets':
      return `bullets ${c.min ?? 0}-${c.max ?? '∞'}`;
    case 'json_schema':
      return 'json_schema';
    case 'one_of':
      return `one_of: ${c.values.join('|')}`;
    case 'json':
      return 'json';
    default:
      return `${c.type}: ${c.value}`;
  }
};

export function toMarkdown(r: EvalReport): string {
  const lines: string[] = [];
  lines.push(`# SyntaPrompt eval: raw vs compiled`, '');
  lines.push(`Model: \`${r.model}\` · Judge: ${r.judge ? `\`${r.judge}\`` : 'none'} · Target profile: \`${r.target}\` · Repeats: ${r.repeats} · Tasks: ${r.tasks.length} · ${r.startedAt}`, '');
  lines.push('## Summary', '');
  lines.push('| Arm | Mean check score | All checks passed | Mean input tokens | Judge vs raw (W/L/T) | Errors |');
  lines.push('|---|---|---|---|---|---|');
  for (const s of r.summary) {
    const judge = s.wins === undefined ? '—' : `${s.wins}/${s.losses}/${s.ties}`;
    lines.push(`| ${s.arm} | ${pct(s.meanScore)} | ${pct(s.allPassRate)} | ${s.meanInputTokens} | ${judge} | ${s.errors} |`);
  }
  lines.push('', '## Per task', '');
  const arms = r.summary.map((s) => s.arm);
  lines.push(`| Task | Kind | ${arms.map((a) => `${a} score`).join(' | ')} | ${arms.map((a) => `${a} tokens`).join(' | ')} | Judge |`);
  lines.push(`|---|---|${arms.map(() => '---').join('|')}|${arms.map(() => '---').join('|')}|---|`);
  for (const t of r.tasks) {
    const score = (a: string) => {
      const runs = t.runs.filter((x) => x.arm === a);
      return runs.length ? pct(runs.reduce((s, x) => s + x.score, 0) / runs.length) : '—';
    };
    const tokens = (a: string) => t.runs.find((x) => x.arm === a)?.inputTokens ?? '—';
    const judge = t.judgements.map((j) => `${j.arm}: ${j.verdict}`).join(', ') || '—';
    lines.push(`| ${t.task.id} | ${t.task.kind} | ${arms.map(score).join(' | ')} | ${arms.map(tokens).join(' | ')} | ${judge} |`);
  }
  const failures = r.tasks.flatMap((t) =>
    t.runs.flatMap((run) =>
      run.error
        ? [`- ${t.task.id} · ${run.arm} #${run.repeat + 1}: error ${run.error}`]
        : run.checks.filter((c) => !c.passed).map((c) => `- ${t.task.id} · ${run.arm} #${run.repeat + 1}: ${describe(c.check)}${c.detail ? ` (${c.detail})` : ''}`),
    ),
  );
  lines.push('', '## Failed checks', '', ...(failures.length ? failures : ['None.']), '');
  return lines.join('\n');
}
