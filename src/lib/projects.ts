import {parseSession,size as sizeOf, type Session, type Summary,type Version} from './context';

export function tasks(summary:Summary) {
  const result:{text:string; done:boolean; index:number}[] = [];
  for (const key of ['next','done'] as const) {
    summary[key].split('\n').forEach((line,index)=>{
      if (line.trim()) result.push({text:line.trim(),done:key==='done',index});
    });
  }
  return result;
}

export function moveTask(summary:Summary, done:boolean, index:number, first=false) {
  const from = done ? 'done' : 'next';
  const to = first ? 'next' : done ? 'next' : 'done';
  const lines = summary[from].split('\n');
  if (!lines[index]?.trim()) throw Error('task');
  const [line] = lines.splice(index,1);
  const updated = {...summary,[from]:lines.join('\n')};
  updated[to] = (first ? [line,updated[to]] : [updated[to],line]).filter(Boolean).join('\n');
  return updated;
}

export type Project = {id:string; revision:string; session:Session; backups:Version[]};
export function checkpoints(previous:Project|null,next:Session) {
  if (!previous) return [];
  const prior = previous.session.current;
  if (!sizeOf(prior.summary) || JSON.stringify(prior.summary)===JSON.stringify(next.current.summary)) return previous.backups;
  return [prior,...previous.backups].slice(0,3);
}
export const conflict = new Error('conflict');
const directory = async (create=false) => (await navigator.storage.getDirectory()).getDirectoryHandle('pm-projects',{create});
const missing = (e:unknown) => e instanceof DOMException && e.name === 'NotFoundError';

async function read(dir:FileSystemDirectoryHandle,id:string):Promise<Project>{
  const file = await (await dir.getFileHandle(id)).getFile();
  const data = JSON.parse(await file.text());
  if (typeof data.revision !== 'string') throw Error('revision');
  const session = parseSession(data.session);
  const backups = parseSession({...session,versions:data.backups ?? []}).versions.slice(0,3);
  return {id,revision:data.revision,session,backups};
}

export async function projects() {
  let dir;
  try { dir = await directory(); }
  catch(e) { if (missing(e)) return []; throw e; }
  const entries = dir as FileSystemDirectoryHandle & {keys():AsyncIterable<string>};
  const list:{id:string;title:string;at:string}[] = [];
  for await(const id of entries.keys()) {
    if (!/^[a-f0-9-]{36}\.json$/.test(id)) continue;
    try {
      const {title,at} = (await read(dir,id)).session.current;
      list.push({id,title,at});
    } catch { list.push({id,title:'',at:''}); }
  }
  return list.sort((a,b)=>b.at.localeCompare(a.at));
}

export async function openProject(id:string) {
  return read(await directory(),id);
}

// Compare revisions inside the same cross-tab lock as the write or deletion.
export async function commit(previous:Project|null,session:Session|null) {
  const id = previous?.id ?? crypto.randomUUID()+'.json';
  return navigator.locks.request('pm-project:'+id,async()=>{
    const dir = await directory(!previous);
    if (previous) {
      try {
        if ((await read(dir,id)).revision !== previous.revision) throw conflict;
      } catch(e) { if (missing(e)) throw conflict; throw e; }
    }
    if (!session) {
      if (!previous) throw conflict;
      await dir.removeEntry(id);
      return null;
    }
    const project = {id,revision:crypto.randomUUID(),session:parseSession(session),backups:checkpoints(previous,session)};
    const handle = await dir.getFileHandle(id,{create:true});
    const stream = await handle.createWritable();
    try {
      await stream.write(JSON.stringify(project));
      await stream.close();
    } catch(e) { await stream.abort().catch(()=>{}); throw e; }
    return project;
  });
}
