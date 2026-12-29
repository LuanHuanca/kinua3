-- Borrado lógico: lo borrado deja de verse, pero nadie pierde sus puntos ni sus badges.
ALTER TABLE comunidades ADD COLUMN borrado_en TEXT;
ALTER TABLE eventos ADD COLUMN borrado_en TEXT;
ALTER TABLE charlas ADD COLUMN borrado_en TEXT;
ALTER TABLE retos ADD COLUMN borrado_en TEXT;
ALTER TABLE articulos ADD COLUMN borrado_en TEXT;
ALTER TABLE badges ADD COLUMN borrado_en TEXT;
ALTER TABLE badges ADD COLUMN hasta TEXT;
