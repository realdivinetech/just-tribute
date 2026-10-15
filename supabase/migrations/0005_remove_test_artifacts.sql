-- ---------------------------------------------------------------------------
-- Migration 0005: Remove test submission artifacts
--
-- A connectivity test produced one throwaway tribute row and one test photo.
-- The photo has already been removed from the tribute-photos bucket with
-- `supabase storage rm`; this removes the matching database row so it stops
-- appearing in the administrator's pending review queue.
--
-- Scoped to the exact reference number and the exact test file path, so it
-- cannot touch a real tribute. Safe to run twice: if the row is already gone
-- it simply matches nothing.
-- ---------------------------------------------------------------------------

delete from public.tributes
 where reference_no = 'TRB-261012-87A55'
    or photo_path = 'pending/upload-test-a1b2c3d4.jpg';
