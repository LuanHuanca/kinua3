/** Colores de marca, tomados del AWS Community Day Kit (MIT). Único sitio donde se definen. */
export const TEMAS = {
  naranja: ["#FF9900", "#FFC266", "#6B3300"], lavanda: ["#C9A9FF", "#E0CCFF", "#4C1D95"], platano: ["#FFEC40", "#FFF599", "#6B5200"],
  menta: ["#7CF2B0", "#B8F8D4", "#0B5D36"], cielo: ["#7CC7FF", "#B8E0FF", "#0B4A7A"], coral: ["#FF8A7A", "#FFBDB3", "#7A1F12"],
  rosa: ["#FF9BD2", "#FFC7E6", "#7A1450"], lima: ["#C6F24E", "#DFF89C", "#3F5200"],
} as const;
export type Color = keyof typeof TEMAS;
export const COLORES = Object.keys(TEMAS) as Color[];
export const tema = (c: string) => TEMAS[c as Color] ?? TEMAS.naranja;
export const estiloTema = (c: string) => {
  const [acento, claro, profundo] = tema(c);
  return { "--acento": acento, "--claro": claro, "--profundo": profundo } as React.CSSProperties;
};

/** Trazos de 24×24 para los badges. */
export const ICONOS: Record<string, string> = {
  estrella: "M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z",
  fuego: "M12 3c1 4 5 5.500 5 11a5 5 0 0 1-10 0c0-2 1-3.500 2-4.500 0 2 1 2.500 1.500 2.500C11.500 9 10.500 6 12 3z",
  trofeo: "M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 4 1.500 5 3.500 5.500M17 5h3c0 4-1.500 5-3.500 5.500M12 14v4M8 20h8",
  mapa: "M12 21s6-6 6-11a6 6 0 0 0-12 0c0 5 6 11 6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  charla: "M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5",
  camara: "M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z",
  rayo: "M13 3L5 14h6l-1 7 8-11h-6z",
  microfono: "M12 4a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6",
  corazon: "M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z",
  cohete: "M12 3c4 2.500 5 7 4 12H8C7 10 8 5.500 12 3zM8 12l-3 4v3l4-2M16 12l3 4v3l-4-2M12 10.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM12 18v3",
  nube: "M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.500 4.300 4.300 0 0 1 17.500 18z",
  codigo: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14",
};
