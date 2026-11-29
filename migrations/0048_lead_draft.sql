-- Skica leada (30.11.2026): Calculator prvo pravi sliku i video, kontakt kupca se upisuje tek na "Create unique page".
-- Skica je red u leads sa draft_at i istovremeno postavljenim archived_at, pa je svi upiti koji isključuju arhivirane preskaču.
ALTER TABLE leads ADD COLUMN draft_at INTEGER;
