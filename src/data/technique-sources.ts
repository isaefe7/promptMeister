/**
 * Primary sources for each technique (CLAUDE.md: original content is written and the source is linked,
 * never copied). Shown on prompt pages ("Kaynaklar") and in the technique glossary.
 * Titles stay in their original language (all English here; set `lang` for others). Each link was checked on 06.12.2026.
 * Neutral sources only: papers, standards and community security references, no provider documentation.
 */
import type { Technique } from './taxonomy';

export interface Source {
  title: string;
  /** "Wei et al." style author line. */
  authors: string;
  year: number;
  url: string;
  /** Language of the source; defaults to English. Shown next to the title when it differs from the page. */
  lang?: 'tr' | 'en';
}

const promptReport: Source = {
  title: 'The Prompt Report: A Systematic Survey of Prompt Engineering Techniques',
  authors: 'Schulhoff et al.',
  year: 2024,
  url: 'https://arxiv.org/abs/2406.06608',
};

export const TECHNIQUE_SOURCES: Record<Technique, readonly Source[]> = {
  'rol-ve-baglam': [promptReport],
  'az-ornekli': [
    {
      title: 'Language Models are Few-Shot Learners',
      authors: 'Brown et al.',
      year: 2020,
      url: 'https://arxiv.org/abs/2005.14165',
    },
  ],
  'yapilandirilmis-cikti': [
    {
      title: 'RFC 8259: The JavaScript Object Notation (JSON) Data Interchange Format',
      authors: 'IETF',
      year: 2017,
      url: 'https://www.rfc-editor.org/rfc/rfc8259',
    },
  ],
  'dusunce-zinciri': [
    {
      title: 'Chain-of-Thought Prompting Elicits Reasoning in Large Language Models',
      authors: 'Wei et al.',
      year: 2022,
      url: 'https://arxiv.org/abs/2201.11903',
    },
  ],
  'kaynaga-dayandirma': [
    {
      title: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks',
      authors: 'Lewis et al.',
      year: 2020,
      url: 'https://arxiv.org/abs/2005.11401',
    },
  ],
  'oz-degerlendirme': [
    {
      title: 'Self-Refine: Iterative Refinement with Self-Feedback',
      authors: 'Madaan et al.',
      year: 2023,
      url: 'https://arxiv.org/abs/2303.17651',
    },
  ],
  'gorev-ayristirma': [
    {
      title: 'Least-to-Most Prompting Enables Complex Reasoning in Large Language Models',
      authors: 'Zhou et al.',
      year: 2022,
      url: 'https://arxiv.org/abs/2205.10625',
    },
  ],
  'prompt-injection-savunmasi': [
    {
      title: 'LLM01:2025 Prompt Injection',
      authors: 'OWASP Gen AI Security Project',
      year: 2025,
      url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/',
    },
    {
      title:
        "Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection",
      authors: 'Greshake et al.',
      year: 2023,
      url: 'https://arxiv.org/abs/2302.12173',
    },
  ],
  'uslup-uyarlama': [promptReport],
  'kisitlar-ve-cikis-yolu': [promptReport],
};

/** Sources for a set of techniques plus a prompt's own, without duplicates, in technique order. */
export function sourcesFor(techniques: readonly Technique[], extra: readonly Source[] = []): Source[] {
  const seen = new Set<string>();
  const result: Source[] = [];
  for (const source of [...techniques.flatMap((id) => TECHNIQUE_SOURCES[id]), ...extra]) {
    if (seen.has(source.url)) continue;
    seen.add(source.url);
    result.push(source);
  }
  return result;
}
