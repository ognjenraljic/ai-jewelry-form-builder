// Required steps, shared by the form and the server.
// step.required: the customer must answer at least one question of the step. field.required: that question must be answered.
// step.optionalFor: pieces for which neither applies (the jeweler made this step optional for that piece).
import { teethOptional } from './grillz-selection.js';

const skipped = (step, a) => (step.optionalFor || []).includes(a.type);
export const stepNeedsAnswer = (step, a) => step.required === true && !skipped(step, a);
export const fieldRequired = (form, step, field, a) => !!field.required && !skipped(step, a) && !(field.type === 'teeth' && teethOptional(form, a));

// Display conditions. field.showIf is the main one (often the piece: { field: 'type', in: ['grillz'] }),
// field.andIf adds more, and every one must hold (e.g. grillz cut only when the grill is not iced).
//   in: shown when the answer is one of the values
//   notIn: shown when the question is answered with something else
//   not: hidden when the answer is one of the values (unanswered or skipped counts as shown)
export const CONDITION_MODES = ['in', 'notIn', 'not'];
export function conditionMet(c, a) {
  if (!c || typeof c !== 'object') return true;
  const v = a[c.field];
  if (Array.isArray(c.in)) return c.in.includes(v);
  if (Array.isArray(c.notIn)) return v != null && v !== '' && !c.notIn.includes(v);
  if (Array.isArray(c.not)) return !c.not.includes(v);
  return true;
}
// Dental gold (District 4.12.2026, Ricky: "no ice and no engravings on dental gold"): pitanja o ledu (kamen, koliko iced,
// ugradnja, čistoća, boja kamena) i o natpisu (tekst, stil slova) se ne prikazuju, bez obzira na uslove u formi.
// Važi i za formu i za server (odgovori skrivenih pitanja se brišu, pa ih ni cijena ni AI ne vide).
export const isDentalGold = (a) => /dental/i.test(String(a?.metal || ''));
const ICE_FIELD = /(^|_)(stones?|coverage|clarity|stone_setting|stone_color|setting_style|ice|iced)$/;
const ENGRAVING_FIELD = /(^|_)(inscription|engraving|font)$/;
export const dentalHides = (field) => ICE_FIELD.test(String(field?.id || '')) || ENGRAVING_FIELD.test(String(field?.id || '')) || field?.lettering === true;
export const conditionsMet = (field, a) => !(isDentalGold(a) && dentalHides(field)) && conditionMet(field.showIf, a) && (Array.isArray(field.andIf) ? field.andIf : []).every((c) => conditionMet(c, a));
export const conditionsOf = (field) => [field.showIf, ...(Array.isArray(field.andIf) ? field.andIf : [])].filter(Boolean);
