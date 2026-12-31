// Identidad Chaco Al Toque (paleta Tierra y Sol). No inventar colores nuevos.
export const C = {
	tinta: '#1F2421', // texto principal
	naranja: '#F59E3F', // naranja sol: color de la marca
	hondo: '#D9711E', // naranja hondo: precios y "al toque"
	ladrillo: '#A8520F', // texto chico naranja sobre claro
	sol: '#F6C343',
	solClaro: '#FFE29A',
	monte: '#2E6B45', // verde, solo detalles
	arena: '#F6F1EA',
	blanco: '#FFFFFF',
	gris: '#4A4F4B',
};

export const TITULO = "'Manrope', sans-serif"; // Manrope ExtraBold 800
export const TEXTO = "'Inter', sans-serif"; // Inter 500 y 700

export const pesos = (n: number) => '$' + n.toLocaleString('es-AR').replace(/,/g, '.');

// Tonos intermedios: siempre mezcla de dos colores de la marca (t = cuánto del segundo).
export const mezcla = (a: string, b: string, t: number) => {
	const n = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
	return '#' + [0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, '0')).join('');
};
export const alfa = (c: string, a: number) => c + Math.round(a * 255).toString(16).padStart(2, '0');
