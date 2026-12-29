-- Para que el muro, las fotos y el ranking de un evento no recorran tablas enteras.
CREATE INDEX aplausos_envio ON aplausos (envio_id);
CREATE INDEX envios_reto ON envios (reto_id);
CREATE INDEX envios_foto ON envios (foto);
CREATE INDEX movimientos_evento ON movimientos (evento_id);
