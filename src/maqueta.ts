// Arma, a partir de los datos reales, las piezas en relieve: sombras, veredas, manzanas y campo.
type Pos = GeoJSON.Position;
type FC = GeoJSON.FeatureCollection<GeoJSON.Polygon>;

export const ALTURA = 3.4; // cuánto se exagera la altura de cada manzana
const SOL = (120 * Math.PI) / 180; // hacia dónde caen las sombras (luz desde el noroeste)
const GRADO = 111320;

const fc = (features: FC['features']): FC => ({type: 'FeatureCollection', features});
const pieza = (coordinates: Pos[][], properties: Record<string, number>): FC['features'][number] => ({
	type: 'Feature',
	properties,
	geometry: {type: 'Polygon', coordinates},
});

const envolvente = (pts: Pos[]): Pos[] => {
	const o = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const cruz = (a: Pos, b: Pos, c: Pos) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
	const media = (lista: Pos[]) => {
		const r: Pos[] = [];
		for (const p of lista) {
			while (r.length > 1 && cruz(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop();
			r.push(p);
		}
		return r.slice(0, -1);
	};
	const anillo = [...media(o), ...media(o.reverse())];
	return [...anillo, anillo[0]];
};

const azar = (x: number, y: number) => Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;

// Manzana de cuatro lados: se reparte en lotes de distinta altura, con el patio libre en el medio.
// Es relieve de maqueta: la forma de la manzana es real, la altura de cada lote no representa edificios.
const lotes = (q: Pos[], h: number): FC['features'] => {
	const en = (u: number, v: number): Pos =>
		[0, 1].map(
			(k) => (1 - u) * (1 - v) * q[0][k] + u * (1 - v) * q[1][k] + u * v * q[2][k] + (1 - u) * v * q[3][k],
		);
	const cortes = [0, 0.36, 0.64, 1];
	const r: FC['features'] = [];
	for (let i = 0; i < 3; i++) {
		for (let j = 0; j < 3; j++) {
			if (i === 1 && j === 1) continue;
			const s = azar(q[0][0] * 9973 + i, q[0][1] * 7919 + j);
			if (s < 0.1) continue;
			const g = 0.012;
			const [a, b, c, d] = [cortes[i] + g, cortes[i + 1] - g, cortes[j] + g, cortes[j + 1] - g];
			const p = [en(a, c), en(b, c), en(b, d), en(a, d)];
			r.push(pieza([[...p, p[0]]], {h: Math.round(h * (0.45 + 0.85 * s) * 10) / 10}));
		}
	}
	return r;
};

export const armarManzanas = (manzanas: FC) => {
	const sombras: FC['features'] = [];
	const cuerpos: FC['features'] = [];
	for (const f of manzanas.features) {
		const anillo = f.geometry.coordinates[0];
		const h = Number(f.properties?.h);
		const n = anillo.length - 1;
		const cx = anillo.slice(0, n).reduce((s, p) => s + p[0], 0) / n;
		const cy = anillo.slice(0, n).reduce((s, p) => s + p[1], 0) / n;
		const escalar = (k: number): Pos[] => anillo.map((p) => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
		const cuerpo = escalar(0.9);
		const largo = h * ALTURA * 0.8;
		const dx = (Math.sin(SOL) * largo) / (GRADO * Math.cos((cy * Math.PI) / 180));
		const dy = (Math.cos(SOL) * largo) / GRADO;
		sombras.push(pieza([envolvente([...cuerpo, ...cuerpo.map((p) => [p[0] + dx, p[1] + dy])])], {h}));
		if (n === 4) cuerpos.push(...lotes(cuerpo, h));
		else cuerpos.push(pieza([cuerpo], {h: h * 0.75}));
	}
	return {sombras: fc(sombras), cuerpos: fc(cuerpos)};
};

const adentro = ([x, y]: Pos, anillo: Pos[]) => {
	let d = false;
	for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
		const [xi, yi] = anillo[i];
		const [xj, yj] = anillo[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
	}
	return d;
};

// Textura de campo: cuadrícula decorativa y pareja, para que en los vuelos se sienta el movimiento.
export const armarCampo = (provincia: FC): FC => {
	const anillo = provincia.features[0].geometry.coordinates[0];
	const L = 0.06;
	const r: FC['features'] = [];
	for (let i = 0; i < 86; i++) {
		for (let j = 0; j < 70; j++) {
			const x = -63.5 + i * L;
			const y = -28.08 + j * L;
			const c: Pos[] = [
				[x, y],
				[x + L, y],
				[x + L, y + L],
				[x, y + L],
			];
			if (!c.every((p) => adentro(p, anillo))) continue;
			r.push(pieza([[...c, c[0]]], {tono: Math.floor(azar(i, j) * 5)}));
		}
	}
	return fc(r);
};
