import { fields, extract, emptySummary, type Field } from './context';

// Semantic anchors are model inputs, independent of interface language.
export const anchors = {
  goal: ['Our aim is to build a useful app for students.', 'Bu projeyle ulaşmak istediğimiz sonuç nedir?'],
  next: ['The next task is to add a feature. This still needs to be done.', 'Bundan sonra yapmamız gereken iş, sıradaki adım.'],
  rules: ['This is a mandatory requirement. Avoid paid services.', 'Bu şartlara uyulması zorunlu, bunun dışına çıkma.'],
  decisions: ['We chose this solution and agreed on the approach.', 'Bu yöntemi seçtik, bu şekilde ilerlemeye karar verdik.'],
  done: ['The work is complete, already implemented and tested.', 'Bu işi bitirdik ve çalıştığını doğruladık.'],
  questions: ['There is an unresolved question, we need clarification.', 'Hâlâ cevap bekleyen bir soru var, bu konu belirsiz.'],
  notes: ['Additional background and information about this project.', 'Proje hakkında ek bilgi ve açıklamalar.'],
} satisfies Record<Field, string[]>;

export function candidates(source: string) {
  const lines = new Set<string>();
  let fence = '';
  let skipped = 0;
  for (const raw of source.split(/\r?\n/)) {
    const text = raw.trim().replace(/^(user|human|assistant|kullanıcı|asistan|chatgpt|ai|model|claude|gemini)\s*:\s*/iu,'');
    const marker = text.match(/^(\x60{3,}|~{3,})/)?.[1];
    if (fence || marker) {
      if (!fence) fence = marker!;
      else if (marker?.startsWith(fence) && text === marker) fence = '';
      skipped++;
      continue;
    }
    for (const line of text.split(/(?<=[.!?])\s+(?=\p{Lu})/u)) {
      if (!line) continue;
      if (line.length > 600 || line.length < 4 || /^#.*[^:：]$/.test(line)) { skipped++; continue; }
      lines.add(line);
    }
  }
  const all = [...lines];
  const selected = all.length > 80 ? [...all.slice(0,12), ...all.slice(-68)] : all;
  return { lines:selected, skipped: skipped + all.length - selected.length };
}

export type Suggestion = { line:string; field:Field; include:boolean; similar:number };
export type Vector = Float32Array;
function dot(a:Vector, b:Vector) {
  let sum = 0;
  for (let i=0; i<a.length; i++) sum += a[i]! * b[i]!;
  return sum;
}

export function suggest(lines:string[], vectors:Vector[], reference:Vector[]) {
  const chosen = new Set<Field>();
  return lines.map((line,i):Suggestion => {
    const v = vectors[i]!;
    const {summary} = extract(line);
    const task = /(?:memiz|mamız|meniz|manız) gerekiyor(?:[.!]|$)|^we (?:still )?have to /iu.test(line);
    const explicit = fields.find(key => key !== 'notes' && summary[key]) ?? (task ? 'next' : undefined);
    const scores = fields.map((key,j) => ({
      key, score: Math.max(dot(v,reference[j*2]!),dot(v,reference[j*2+1]!)),
    })).sort((a,b)=>b.score-a.score);
    const first = scores[0]!;
    const confident = first.score >= .41 && first.score - scores[1]!.score >= .045;
    const field = explicit ?? (confident ? first.key : 'notes');
    let similar = -1, best = .84;
    for (let j=0; j<i; j++) {
      const score = dot(v,vectors[j]!);
      if (score > best) { similar = j; best = score; }
    }
    const include = !!explicit || (similar < 0 && confident && !chosen.has(field) && field !== 'notes');
    if (include) chosen.add(field);
    return {line,field,include,similar};
  });
}

export function assemble(rows:Suggestion[]) {
  const result = emptySummary();
  for (const {line,field,include} of rows) {
    if (!include) continue;
    const value = extract(line).summary[field] || line;
    result[field] += (result[field] ? '\n' : '') + value;
  }
  return result;
}
