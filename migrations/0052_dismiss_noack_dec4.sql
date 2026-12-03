-- 4.12.2026 (Ognjen: "no confirmation kartice izbriši"): kartice "No confirmation from GHL" iz Needs attention se odbacuju,
-- isto kao dugme "Dismiss all" u portalu. Velik dio je nastao zbog greške u potvrdi (kupac sa više upita, popravljeno istim deployem).
-- Istorija slanja se ne mijenja (acked_at ostaje prazan); samo id reda ide u $.automation.dismissed (portal čuva zadnjih 300).
UPDATE clients SET data = json_set(data, '$.automation.dismissed', json((
  SELECT json_group_array(v) FROM (
    SELECT value AS v, 0 AS o, key AS k FROM json_each(COALESCE(json_extract(clients.data, '$.automation.dismissed'), '[]'))
    UNION ALL
    SELECT e.id AS v, 1 AS o, e.at AS k FROM ghl_events e
      WHERE e.client_id = clients.id AND e.ev != 'test' AND e.status = 'sent' AND COALESCE(e.channel, 'ghl') = 'ghl' AND e.acked_at IS NULL
        AND e.at > (CAST(strftime('%s', 'now') AS INTEGER) - 8 * 86400) * 1000
        AND COALESCE(json_extract(e.delivery, '$.sms.status'), '') NOT IN ('failed', 'undelivered', 'bounced')
        AND COALESCE(json_extract(e.delivery, '$.email.status'), '') NOT IN ('failed', 'undelivered', 'bounced')
        AND e.id NOT IN (SELECT value FROM json_each(COALESCE(json_extract(clients.data, '$.automation.dismissed'), '[]')))
    ORDER BY o, k
  ))))
WHERE json_valid(data) AND json_type(data, '$.automation') = 'object'
  AND EXISTS (SELECT 1 FROM ghl_events e WHERE e.client_id = clients.id AND e.ev != 'test' AND e.status = 'sent' AND COALESCE(e.channel, 'ghl') = 'ghl'
    AND e.acked_at IS NULL AND e.at > (CAST(strftime('%s', 'now') AS INTEGER) - 8 * 86400) * 1000);
