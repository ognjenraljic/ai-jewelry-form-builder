-- Metal movement upozorenja timu (4.12.2026): SMS preko Quo-a na brojeve koje radnja upiše i tag `jl metal alert` u GHL-u
-- (workflow šalje In-App obavještenje u LeadConnector aplikaciju). Jedan red po slanju; Quo webhook upisuje isporuku.
CREATE TABLE IF NOT EXISTS metal_alert_sends (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  at INTEGER NOT NULL,
  channel TEXT NOT NULL,
  target TEXT,
  body TEXT,
  ext_id TEXT,
  status TEXT NOT NULL,
  error TEXT,
  done_at INTEGER
);
CREATE INDEX IF NOT EXISTS metal_alert_sends_client ON metal_alert_sends (client_id, at);
CREATE INDEX IF NOT EXISTS metal_alert_sends_ext ON metal_alert_sends (client_id, ext_id);
