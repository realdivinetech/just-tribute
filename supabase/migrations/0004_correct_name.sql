-- ---------------------------------------------------------------------------
-- Migration 0004: Correct the name of record
-- Mama Lydia Aderonke Abike Ojo (Née Ariyibi)
--
-- 0001 seeded programme_config with the earlier spelling/order of the name.
-- Editing 0001 does not affect a row that already exists, so this migration
-- corrects the live row instead.
--
-- Only values that still contain the old name are touched, so any wording the
-- family has edited through Admin -> Settings is left alone apart from the name.
-- ---------------------------------------------------------------------------

-- Cover subject: printed on the exported programme cover.
update public.programme_config
   set cover_subject = 'MAMA LYDIA ADERONKE ABIKE OJO (NÉE ARIYIBI)',
       updated_at = now()
 where id = 1
   and cover_subject = 'MAMA ADERONKE LYDIA ABIKE OJO';

-- Cover subject: also correct it if it was set to the title-case spelling.
update public.programme_config
   set cover_subject = 'MAMA LYDIA ADERONKE ABIKE OJO (NÉE ARIYIBI)',
       updated_at = now()
 where id = 1
   and cover_subject = 'Mama Aderonke Lydia Abike Ojo';

-- Family announcement: replace the name wherever it still appears, leaving the
-- rest of the family's wording exactly as written.
update public.programme_config
   set family_announcement = replace(
         family_announcement,
         'Mama Aderonke Lydia Abike Ojo',
         'Mama Lydia Aderonke Abike Ojo (Née Ariyibi)'
       ),
       updated_at = now()
 where id = 1
   and family_announcement is not null
   and family_announcement like '%Mama Aderonke Lydia Abike Ojo%';
