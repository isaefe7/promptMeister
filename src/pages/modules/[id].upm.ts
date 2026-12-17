import type { APIRoute } from 'astro';
import { modules } from '../../lib/guide-files';
import { locales } from '../../i18n/config';

export function getStaticPaths() {
  return locales.flatMap(lang=>modules(lang).map(({id,text})=>({
    params:{id:lang+'-'+id},props:{text}
  })));
}
export const GET:APIRoute = ({props})=>new Response(props.text,{headers:{'Content-Type':'text/plain; charset=utf-8'}});
