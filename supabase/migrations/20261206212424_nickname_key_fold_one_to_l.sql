create or replace function public.nickname_key(p_nickname text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    lower(translate(normalize(btrim(p_nickname), nfc), 'İIıÇçĞğÖöŞşÜüÂâÎîÛû01', 'iiiccggoossuuaaiiuuol')),
    '[._-]', '', 'g'
  );
$$;
comment on function public.nickname_key(text) is
  'Comparison key for nicknames: NFC, Turkish letters folded to ASCII, 0->o, 1->l, lower case, . _ - removed.';
update public.nicknames set nickname_key = public.nickname_key(nickname);
