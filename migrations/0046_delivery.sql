-- Zdravlje isporuke (29.11.2026): šta je stvarno stiglo do kupca. JSON { sms: { status, error, at, final }, email: { ... },
-- checkedAt, tries, final, none, notified: [vrste obavještenja] }. Popunjava cron (razgovori kontakta u GHL-u) i Quo webhook.
ALTER TABLE ghl_events ADD COLUMN delivery TEXT;
