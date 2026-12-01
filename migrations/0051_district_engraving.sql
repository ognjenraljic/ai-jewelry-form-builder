-- District Jewelers Denver (1.12.2026): Enrique "Engravings are $50/per letter". Graviranje natpisa sa forme po slovu;
-- ime na privjesku (script / block letters) je sam komad, bez naknade. Mijenja se u Pricing → Quote & alerts → Engraving.
UPDATE clients SET data = json_set(data, '$.pricing.engraving', json('{"perLetter":50}'))
  WHERE id = 'district-jewelers-denver-enrique-gon' AND json_type(data, '$.pricing') = 'object';
