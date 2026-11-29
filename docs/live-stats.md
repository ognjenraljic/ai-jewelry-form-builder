# Live stats (Limbus)

`GET /api/live-stats` vraća zbirne brojeve za Limbus karticu "JewelryLead uživo". Samo brojke: nikakva imena, mejlovi, telefoni, odgovori kupaca ni id-jevi.

## Zaštita
- Zaseban secret `STATS_TOKEN`, zaglavlje `x-stats-token`, poređenje u konstantnom vremenu (`safeEqual`).
- `ADMIN_TOKEN` i admin kolačić se NE prihvataju (401).
- Bez secreta na Workeru ruta je isključena: 404.
- Jeftina: 6 upita u jednom D1 batch-u (+ jedan poziv Pika balansa ako je Pika uključena).

## Odgovor
`{ok, at, tz, leads:{today,d7,won7,archived_excluded}, renders:{today,failed24h,median_ms_today,cost_today}, films:{today,cost_today}, appointments:{today,upcoming7,noshow7}, deposits:{d7}, pika:{balance|null}, cost:{today,d7}}`

- "Danas" = od ponoći po zoni `America/Denver` (polje `tz`). `d7` = zadnjih 7 puta 24 h. `failed24h` = zadnja 24 h.
- Arhivirani leadovi se ne broje. Trošak = `cost_usd` renderi + filmovi.
- `appointments.today` = booked + done danas; `upcoming7` = booked u sljedećih 7 dana; `noshow7` = noshow u zadnjih 7 dana.
- `deposits.d7` = leadovi sa `deposit.paidAt` u zadnjih 7 dana.

## Paljenje
Terminal: `npx wrangler secret put STATS_TOKEN` (JewelryLead nalog), ili Cloudflare dashboard, Workers, ai-jewelry-form-builder, Settings, Variables and Secrets.
Istu vrijednost upisati u macOS Keychain za Limbus (vidi README Limbusa, "JewelryLead uživo").

## Provjera
`BASE=http://127.0.0.1:8811 node scripts/live-stats-check.mjs` (lokalni dev sa `STATS_TOKEN` u `.dev.vars`).
