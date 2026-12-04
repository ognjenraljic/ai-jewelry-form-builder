-- District Jewelers Denver (4.12.2026, Ognjen): metal alerti timu SMS-om na (720) 500-6398 i (720) 422-1911 + LeadConnector app.
-- Samo ako radnja još nije sama upisala brojeve. Mijenja se u Metal movement → Price alerts → Also text these numbers.
UPDATE clients
  SET data = json_set(data, '$.metals', json(json_patch(COALESCE(json_extract(data, '$.metals'), '{}'), '{"notify":{"sms":["+17205006398","+17204221911"],"ghl":true}}')))
  WHERE id = 'district-jewelers-denver-enrique-gon' AND json_extract(data, '$.metals.notify') IS NULL;
