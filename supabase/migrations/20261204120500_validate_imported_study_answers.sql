ALTER TABLE public.study_answers
  ADD COLUMN import_validated boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT study_answers_import_validation CHECK (NOT import_validated OR origin = 'imported');

-- These privileges exist only inside the migration transaction.
GRANT SELECT ON TABLE public.study_answers TO ensinamath_owner;
GRANT UPDATE (correct, import_validated) ON TABLE public.study_answers TO ensinamath_owner;
CREATE POLICY backfill_imported_answers_read ON public.study_answers FOR SELECT TO ensinamath_owner
  USING (origin = 'imported');
CREATE POLICY backfill_imported_answers_update ON public.study_answers FOR UPDATE TO ensinamath_owner
  USING (origin = 'imported') WITH CHECK (origin = 'imported');

SET LOCAL ROLE ensinamath_owner;

UPDATE public.study_answers saved
SET correct = selected.id = answer.correct_alternative_id, import_validated = true
FROM challenge_admin.daily_challenge_items i
JOIN challenge_admin.daily_challenges d ON d.id = i.challenge_id
JOIN question_catalog.question_alternatives selected ON selected.version_id = i.version_id
JOIN question_grading.question_answers answer ON answer.version_id = i.version_id
WHERE saved.origin = 'imported' AND NOT saved.import_validated
  AND saved.item_id = i.id AND saved.challenge_id = d.id AND saved.challenge_date = d.challenge_date
  AND saved.alternative_id = selected.id
  AND d.published_at IS NOT NULL AND d.status IN ('published', 'withdrawn')
  AND d.challenge_date <= challenge_admin.logical_date_at(clock_timestamp());

CREATE OR REPLACE FUNCTION challenge_access.record_study_answers(owner uuid, entries jsonb, source text)
RETURNS boolean
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  matching integer;
BEGIN
  IF $1 IS NULL OR $3 IS NULL OR $3 NOT IN ('server', 'imported')
    OR jsonb_typeof($2) IS DISTINCT FROM 'array' THEN
    RETURN false;
  END IF;
  IF jsonb_array_length($2) NOT BETWEEN 1 AND 100 THEN
    RETURN false;
  END IF;

  WITH valid AS MATERIALIZED (
    SELECT i.id AS item_id, i.challenge_id, d.challenge_date, a.id AS alternative_id,
      i.difficulty, coalesce(rectification.subject_id, s.id) AS subject_id,
      coalesce(rectification.subject, v.subject) AS subject_label,
      CASE WHEN $3 = 'imported' THEN a.id = answer.correct_alternative_id ELSE e.correct END AS correct,
      e."elapsedMs" AS elapsed_ms
    FROM jsonb_to_recordset($2) AS e("itemId" uuid, "challengeId" uuid, date date,
      "alternativeId" text, correct boolean, "elapsedMs" integer)
    JOIN challenge_admin.daily_challenge_items i ON i.id = e."itemId" AND i.challenge_id = e."challengeId"
    JOIN challenge_admin.daily_challenges d ON d.id = i.challenge_id AND d.challenge_date = e.date
    JOIN question_catalog.question_versions v ON v.id = i.version_id
    JOIN question_catalog.question_alternatives a ON a.version_id = v.id AND a.id = e."alternativeId"
    LEFT JOIN question_grading.question_answers answer ON $3 = 'imported' AND answer.version_id = v.id
    LEFT JOIN question_catalog.subtopics t ON t.id = v.primary_subtopic_id
    LEFT JOIN question_catalog.subjects s ON s.id = t.subject_id
    LEFT JOIN LATERAL question_editorial.item_classification_at(i.id, d.challenge_date) rectification ON true
    WHERE d.published_at IS NOT NULL AND d.status IN ('published', 'withdrawn')
      AND d.challenge_date <= challenge_admin.logical_date_at(clock_timestamp())
      AND CASE WHEN $3 = 'imported' THEN answer.version_id IS NOT NULL ELSE e.correct IS NOT NULL END
      AND (e."elapsedMs" IS NULL OR e."elapsedMs" BETWEEN 0 AND 86400000)
  ), inserted AS (
    INSERT INTO public.study_answers (owner_id, item_id, challenge_id, challenge_date, alternative_id,
      difficulty, subject_id, subject_label, correct, elapsed_ms, origin, import_validated)
    SELECT $1, item_id, challenge_id, challenge_date, alternative_id,
      difficulty, subject_id, subject_label, correct, elapsed_ms, $3, $3 = 'imported'
    FROM valid
    WHERE (SELECT count(DISTINCT item_id) FROM valid) = jsonb_array_length($2)
    ORDER BY item_id
    ON CONFLICT DO NOTHING
  )
  SELECT count(DISTINCT item_id) INTO matching FROM valid;

  RETURN matching = jsonb_array_length($2);
END;
$$;

RESET ROLE;
DROP POLICY backfill_imported_answers_read ON public.study_answers;
DROP POLICY backfill_imported_answers_update ON public.study_answers;
REVOKE SELECT ON TABLE public.study_answers FROM ensinamath_owner;
REVOKE UPDATE (correct, import_validated) ON TABLE public.study_answers FROM ensinamath_owner;
