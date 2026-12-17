import { catalog, guides } from './guide-catalog';
import { upmSummary, flowUpm } from './upm-bridge';
import { startWorkflow } from './workflow';
import type { Locale } from '../i18n/config';

export function example(locale:Locale) {
  const d = guides[locale];
  const text = [
    '---','upm: "0.1"','id: study-plan','name: '+d.sample,'lang: '+locale,'---','',
    '## @goal', d.task,'','## @constraints','- MUST: '+d.rule,'','## @output',d.output,''
  ].join('\n');
  upmSummary(text);
  return text;
}

export function modules(locale:Locale) {
  return [{id:'example',text:example(locale)}, ...catalog(locale).map(item=>({
    id:item.id,
    text:flowUpm(startWorkflow(item.steps,item.budget)).replace('name: Prompt Meister\n','name: '+JSON.stringify(item.title)+'\n'),
  }))];
}
