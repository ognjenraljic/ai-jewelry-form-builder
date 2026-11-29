-- Izvor upita (29.11.2026): NULL = forma kupca; 'calculator' = zlatar ga je napravio u tabu Calculator (u radnji, uz kupca).
ALTER TABLE leads ADD COLUMN source TEXT;
