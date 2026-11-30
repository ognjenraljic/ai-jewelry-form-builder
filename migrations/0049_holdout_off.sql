-- Kontrolna grupa (holdout) je bila podrazumijevano 10%: svaki deseti nov lead nije dobijao poruke ponude.
-- Od 30.11.2026. podrazumijevano je 0 (Ognjen: "ispravi sve"); radnje koje su je imale na 10% prelaze na 0.
-- Može se ponovo uključiti u tabu Workflows (Control group: Off / 10% / 20%).
UPDATE clients SET data = json_set(data, '$.automation.holdout', 0)
  WHERE json_valid(data) AND json_type(data, '$.automation') = 'object' AND json_extract(data, '$.automation.holdout') = 10;
