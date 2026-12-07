import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanTags, COMMUNITY_TAGS, communityAddress, tagName } from './community-tags';

describe('community tags', () => {
  it('match the list seeded in the migration', () => {
    const sql = readFileSync(new URL('../../supabase/migrations/20261208090000_community_registry.sql', import.meta.url), 'utf8');
    const seeded = [...sql.matchAll(/^\s*\('([a-z0-9-]+)', '([^']+)', '([^']+)', \d+\)/gm)].map(([, slug, tr, en]) => ({ slug, tr, en }));
    expect(seeded).toEqual([...COMMUNITY_TAGS]);
  });

  it('keeps known tags only, without repeats, at most three', () => {
    expect(cleanTags(['kod', 'kod', 'x', 'yazi', 'ozet', 'is', 3])).toEqual(['kod', 'yazi', 'ozet']);
    expect(cleanTags('kod')).toEqual([]);
  });

  it('names tags and builds addresses', () => {
    expect(tagName('kod', 'en')).toBe('Code');
    expect(tagName('unknown', 'tr')).toBe('unknown');
    expect(communityAddress('ayşe', 'blog-yazisi')).toBe('@ayşe/blog-yazisi');
  });
});
