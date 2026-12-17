import {expect,it} from 'vitest';
import {catalog,guides,ids} from './guide-catalog';
import {example,modules} from './guide-files';
import {upmSummary,upmFlow} from './upm-bridge';
import {locales} from '../i18n/config';
import {alternatePaths,pathTo} from '../i18n/routes';

for(const lang of locales){
  it('validates the '+lang+' example and all workflow downloads',()=>{
    expect(upmSummary(example(lang)).summary.goal).toBe(guides[lang].task);
    expect(guides[lang].items.length).toBe(ids.length);
    const files=modules(lang);
    expect(files.length).toBe(ids.length+1);
    for(const item of catalog(lang)){
      const source=files.find(file=>file.id===item.id)!.text;
      expect(upmSummary(source).title).toBe(item.title);
      expect(upmFlow(source,64).steps).toEqual(item.steps.map(action=>({action,budget:item.budget,output:''})));
    }
  });
}
it('localises the new guide routes',()=>{
  for(const page of ['start','workflows','upm'] as const)
    expect(alternatePaths(pathTo(page,'tr')).en).toBe(pathTo(page,'en'));
});
