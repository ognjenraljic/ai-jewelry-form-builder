-- District (4.12.2026, Ognjen): (720) 500-6398 je Districtov Quo broj, sa kojeg SMS alerti idu, a Quo ne šalje sam sebi.
-- Ta osoba alert dobija u LeadConnector appu (GHL workflow na tag jl metal alert); SMS ostaje samo na (720) 422-1911.
-- Samo ako lista nije mijenjana poslije migracije 0054.
UPDATE clients
  SET data = json_set(data, '$.metals.notify.sms', json('["+17204221911"]'))
  WHERE id = 'district-jewelers-denver-enrique-gon' AND json_extract(data, '$.metals.notify.sms') = '["+17205006398","+17204221911"]';
