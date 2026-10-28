-- ---------------------------------------------------------------------------
-- Migration 0006: Remove "Abike" from the name of record
-- Mama Lydia Aderonke Ojo (Née Ariyibi)
--
-- The family asked for "Abike" to be removed from the name wherever it
-- appears. Migration 0001/0004 define the new canonical name for fresh
-- installs, but the live programme_config row still carries the older
-- uppercase spelling. This migration corrects the live row so the printed
-- programme cover matches.
-- ---------------------------------------------------------------------------

update public.programme_config
   set cover_subject = 'MAMA LYDIA ADERONKE OJO (NÉE ARIYIBI)',
       updated_at = now()
 where id = 1
   and cover_subject = 'MAMA LYDIA ADERONKE ABIKE OJO (NÉE ARIYIBI)';
