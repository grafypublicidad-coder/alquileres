// Piezas 3D de "Un local para tu emprendimiento". Mismos ejes que piezas.ts: el frente mira hacia -y.
import * as THREE from 'three';
import {C, mezcla} from './marca';
import {VIDRIO_CLARO, arbol, caja, cartel, cartelVenta, mat, poner} from './piezas';
import {base, en, persona} from './piezasCampo';
import {VEREDA, barra} from './piezasVenta';

const METAL = mezcla(C.gris, C.arena, 0.55);
const PUERTA = mezcla(C.ladrillo, C.tinta, 0.35);
const PISO = mezcla(C.arena, C.naranja, 0.22);
const LUZ = mezcla(C.solClaro, C.blanco, 0.3);

const toldo = (g: THREE.Object3D, w: number, y: number, z: number, color: string, x = 0) => {
	const n = Math.round(w / 6);
	for (let i = 0; i < n; i++) {
		const o = poner(g, new THREE.BoxGeometry(w / n, 10, 0.9), mat(i % 2 ? C.blanco : color), x - w / 2 + (w / n) * (i + 0.5), y - 4.4, z);
		o.rotation.x = 0.42;
	}
};

type Frente = {w: number; d: number; h: number; pared: string; tono: string; letrero: string; vidrios: [number, number][]; puerta: number; toldo?: boolean};
// Un local a la calle: paredes, letrero, vidrieras [x, ancho] y puerta. El frente queda en y = -d/2.
const local = ({w, d, h, pared, tono, letrero, vidrios, puerta, toldo: conToldo = true}: Frente) => {
	const g = new THREE.Group();
	const f = -d / 2;
	caja(g, w, d, h, 0, 0, 0, pared);
	caja(g, w + 2.4, d + 2.4, 2, 0, 0, h, C.blanco);
	for (const [x, a] of vidrios) {
		caja(g, a + 2.4, 1, h * 0.5 + 2.4, x, f - 0.2, 3.4, C.blanco);
		caja(g, a, 1.4, h * 0.5, x, f - 0.3, 4.6, VIDRIO_CLARO);
		caja(g, 0.8, 1.6, h * 0.5, x, f - 0.4, 4.6, C.blanco);
	}
	caja(g, 11, 1, 17.6, puerta, f - 0.2, 0, C.blanco);
	caja(g, 8.6, 1.4, 16, puerta, f - 0.4, 0.4, PUERTA);
	caja(g, 5.6, 1.8, 9, puerta, f - 0.4, 5.6, VIDRIO_CLARO);
	if (conToldo) toldo(g, w, f, h - 5, tono);
	caja(g, w * 0.94, 2.4, 11.4, 0, f - 1.6, h - 1, tono);
	const t = cartel(letrero, w * 0.9, 9.6, tono, C.blanco);
	t.position.set(0, f - 3, h + 4.7);
	g.add(t);
	return g;
};
const maceta = () => {
	const g = new THREE.Group();
	poner(g, new THREE.CylinderGeometry(2.6, 1.9, 4, 18).rotateX(Math.PI / 2), mat(C.hondo), 0, 0, 2);
	poner(g, new THREE.IcosahedronGeometry(3.4, 2), mat(C.monte), 0, 0, 6.6);
	return g;
};

// 1. La persiana sube y el local queda listo para abrir
const mAbrir = () => {
	const {g, s} = base(VEREDA);
	const l = new THREE.Group();
	// Adentro se ve iluminado: caja abierta al frente
	caja(l, 66, 2, 34, 0, 14, 0, LUZ);
	for (const x of [-32, 32]) caja(l, 2, 30, 34, x, 0, 0, C.arena);
	caja(l, 66, 30, 0.8, 0, 0, 0, PISO);
	caja(l, 69, 34, 2.4, 0, 0, 34, C.blanco);
	for (const x of [-18, 0, 18]) for (const z of [9, 17]) caja(l, 14, 4, 1, x, 11, z, mezcla(C.ladrillo, C.arena, 0.4));
	caja(l, 24, 7, 9, 12, 0, 0.8, C.hondo);
	caja(l, 26, 9, 1.2, 12, 0, 9.8, C.blanco);
	for (const x of [-32, 32]) caja(l, 4, 3, 34, x, -15, 0, C.blanco);
	const persiana = new THREE.Group();
	for (let i = 0; i < 13; i++) caja(persiana, 61, 1, 1.8, 0, -14.6, i * 2.05, i % 2 ? METAL : mezcla(METAL, C.blanco, 0.35));
	const corre = new THREE.Group();
	corre.add(persiana);
	l.add(corre);
	caja(l, 66, 3.4, 13, 0, -16.4, 25, C.hondo);
	const t = cartel('TU NEGOCIO', 62, 11, C.hondo, C.blanco);
	t.position.set(0, -18.3, 31.5);
	l.add(t);
	en(s, l, 0, 14);
	const p = persona(C.monte, C.naranja, true);
	en(s, p, -30, -20, 1.75, 0.15);
	en(s, maceta(), 39, -6, 1.2);
	en(s, arbol(1.5), 42, 26);
	g.userData.mover = (q: number) => {
		const k = Math.min(1, Math.max(0, (q - 14) / 26));
		const e = k * k * (3 - 2 * k);
		// Cada tablilla se guarda atrás del letrero.
		persiana.children.forEach((o, i) => {
			const z = i * 2.05 + e * 25;
			o.position.z = z + 0.9;
			o.visible = z < 27;
		});
		p.userData.saludar(q);
	};
	return g;
};

// 2. Hermoso Campo: local comercial
const mHermoso = () => {
	const {g, s} = base(VEREDA);
	en(s, local({w: 58, d: 30, h: 27, pared: C.blanco, tono: C.hondo, letrero: 'LOCAL COMERCIAL', vidrios: [[-14, 22]], puerta: 14}), 8, 14);
	en(s, cartelVenta('SE ALQUILA'), -31, -20, 1.3, 0.12);
	en(s, arbol(1.7), -38, 20);
	en(s, maceta(), 42, -8, 1.2);
	return g;
};

// 3. Las Breñas: local sobre la calle
const mBrenas = () => {
	const {g, s} = base(VEREDA);
	en(s, local({w: 66, d: 30, h: 30, pared: mezcla(C.naranja, C.arena, 0.5), tono: C.ladrillo, letrero: 'LOCAL', vidrios: [[-20, 20], [20, 20]], puerta: 0}), -4, 14);
	// Cartel de esquina
	const p = new THREE.Group();
	barra(p, [0, 0, 0], [0, 0, 25], 0.9, METAL);
	caja(p, 26, 1.4, 8, 0, 0, 24, C.monte);
	const t = cartel('VEDIA', 24, 7, C.monte, C.blanco);
	t.position.set(0, -1, 28);
	p.add(t);
	en(s, p, 33, -25, 1.12, 0.05);
	en(s, cartelVenta('SE ALQUILA'), -31, -24, 1.05, 0.1);
	en(s, arbol(1.6), 42, 25);
	return g;
};

// 4. Charata: salón de 4 por 10 (el salón guarda esa proporción), con habitación y baño. Sin techo, para verlo por dentro.
const mCharata = () => {
	const {g, s} = base(VEREDA);
	const l = new THREE.Group();
	const U = 6.1; // unidades por metro
	const [L, A] = [10 * U, 4 * U];
	const H = 13;
	const pared = C.blanco;
	const x0 = -43;
	const x1 = x0 + L; // fin del salón
	const x2 = x1 + 25;
	const cx = (x0 + x1) / 2;
	caja(l, L, A, 0.8, cx, 0, 0, PISO);
	caja(l, x2 - x1, A, 0.8, (x1 + x2) / 2, 0, 0, mezcla(C.solClaro, C.blanco, 0.2));
	caja(l, x2 - x0 + 1.6, 1.6, H, (x0 + x2) / 2, A / 2, 0, pared);
	caja(l, x2 - x0 + 1.6, 1.6, 2.4, (x0 + x2) / 2, -A / 2, 0, pared);
	for (const x of [x0, x2]) caja(l, 1.6, A, H, x, 0, 0, pared);
	// Tabique del fondo, con la puerta
	caja(l, 1.4, A * 0.62, H, x1, A * 0.19, 0, C.hondo);
	// Habitación atrás, baño adelante
	caja(l, x2 - x1, 1.2, H * 0.62, (x1 + x2) / 2, -A * 0.12, 0, pared);
	caja(l, x2 - x1 - 1, A * 0.36, 0.3, (x1 + x2) / 2, -A * 0.31, 0.8, mezcla(C.monte, C.blanco, 0.6));
	const cama = new THREE.Group();
	caja(cama, 15, 9, 3, 0, 0, 0.8, C.ladrillo);
	caja(cama, 14.4, 8.4, 2, 0, 0, 3.8, C.blanco);
	caja(cama, 9.6, 8.8, 2.3, -2.4, 0, 3.8, C.monte);
	caja(cama, 3, 6, 1.4, 5.4, 0, 5.4, C.arena);
	en(l, cama, x1 + 15, A * 0.25);
	const inodoro = new THREE.Group();
	caja(inodoro, 2.4, 4.4, 6.4, 2.4, 0, 0.8, C.blanco);
	poner(inodoro, new THREE.CylinderGeometry(2.3, 1.6, 3.4, 20).rotateX(Math.PI / 2), mat(C.blanco), -0.8, 0, 2.6);
	en(l, inodoro, x2 - 5, -A * 0.31);
	poner(l, new THREE.CylinderGeometry(2.6, 1.4, 1.8, 20).rotateX(Math.PI / 2), mat(C.blanco), x1 + 8, -A * 0.29, 6.4);
	caja(l, 1.4, 1.4, 5, x1 + 8, -A * 0.29, 0.8, C.blanco);
	// Medidas en el piso
	const cota = (texto: string, a: [number, number], b: [number, number], giro: number, en10 = 0.5) => {
		const m = new THREE.Group();
		barra(m, [a[0], a[1], 1.8], [b[0], b[1], 1.8], 0.55, C.hondo);
		for (const [p, q] of [[a, b], [b, a]]) {
			const c = poner(m, new THREE.ConeGeometry(1.7, 4, 16), mat(C.hondo), p[0], p[1], 1.8);
			c.rotation.z = Math.atan2(p[1] - q[1], p[0] - q[0]) - Math.PI / 2;
		}
		const t = cartel(texto, 14, 10.5, C.hondo, C.blanco);
		t.rotation.set(-Math.PI / 2 + 0.55, 0, 0);
		const placa = new THREE.Group();
		placa.add(t);
		placa.rotation.z = giro;
		placa.position.set(a[0] + (b[0] - a[0]) * en10, (a[1] + b[1]) / 2, 5.6);
		m.add(placa);
		l.add(m);
	};
	cota('10', [x0 + 3, -A * 0.18], [x1 - 4, -A * 0.18], 0, 0.62);
	cota('4', [x0 + 11, -A / 2 + 3], [x0 + 11, A / 2 - 3], 0);
	en(s, l, 3, 9, 1.06);
	en(s, cartelVenta('SE ALQUILA'), 26, -29, 0.95, -0.06);
	en(s, arbol(1), -42, -26);
	en(s, arbol(1.3), -42, 31);
	return g;
};

// 5. Villa Ángela: local comercial
const mVilla = () => {
	const {g, s} = base(VEREDA);
	const l = local({w: 78, d: 30, h: 33, pared: C.arena, tono: C.monte, letrero: 'LOCAL COMERCIAL', vidrios: [[-24, 24], [24, 24]], puerta: 0});
	en(s, l, 0, 14);
	en(s, cartelVenta('SE ALQUILA'), 27, -24, 1.2, -0.1);
	for (const x of [-8, 8]) en(s, maceta(), x, -8, 1.1);
	en(s, arbol(1.3), -42, -20);
	return g;
};

// 6. Peluquería
const mPeluqueria = () => {
	const {g, s} = base(VEREDA);
	en(s, local({w: 64, d: 26, h: 31, pared: C.blanco, tono: C.hondo, letrero: 'PELUQUERÍA', vidrios: [[-16, 24]], puerta: 16, toldo: false}), 0, 18);
	// Poste giratorio
	const poste = new THREE.Group();
	poner(poste, new THREE.CylinderGeometry(4.2, 4.2, 2.4, 24).rotateX(Math.PI / 2), mat(METAL), 0, 0, 1.2);
	poner(poste, new THREE.CylinderGeometry(4.2, 4.2, 2.4, 24).rotateX(Math.PI / 2), mat(METAL), 0, 0, 28);
	poner(poste, new THREE.SphereGeometry(3.6, 20, 14), mat(METAL), 0, 0, 31);
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const x = c.getContext('2d')!;
	x.fillStyle = C.blanco;
	x.fillRect(0, 0, 128, 128);
	[C.hondo, C.monte].forEach((col, i) => {
		x.fillStyle = col;
		for (const k of [-128, 0, 128]) {
			const a = k + i * 64;
			x.beginPath();
			x.moveTo(0, a + 128);
			x.lineTo(128, a);
			x.lineTo(128, a + 32);
			x.lineTo(0, a + 160);
			x.fill();
		}
	});
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.repeat.set(1, 1.6);
	poner(poste, new THREE.CylinderGeometry(3.4, 3.4, 24.4, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map: tex, roughness: 0.4}), 0, 0, 14.6);
	en(s, poste, 38, -4, 1.1);
	// Sillón
	const si = new THREE.Group();
	poner(si, new THREE.CylinderGeometry(5, 5.6, 1.4, 28).rotateX(Math.PI / 2), mat(METAL), 0, 0, 0.7);
	poner(si, new THREE.CylinderGeometry(1.3, 1.3, 6, 16).rotateX(Math.PI / 2), mat(METAL), 0, 0, 4);
	caja(si, 11, 11, 3, 0, 0, 7, C.ladrillo);
	caja(si, 11, 2.6, 13, 0, 5, 9, C.ladrillo);
	caja(si, 6.4, 2.6, 4, 0, 5, 22.6, C.ladrillo);
	for (const l of [-1, 1]) {
		caja(si, 1.8, 10, 1.6, l * 6, 0, 13, C.tinta);
		caja(si, 1.2, 1.2, 4, l * 6, -2, 9.4, METAL);
	}
	caja(si, 9, 3, 1, 0, -8.6, 3, METAL);
	en(s, si, -8, -19, 1.12, 0.3);
	const p = persona(C.sol, C.monte, true);
	en(s, p, -29, -17, 1.8, 0.2);
	g.userData.mover = (q: number) => {
		tex.offset.y = -q * 0.03;
		p.userData.saludar(q);
	};
	return g;
};

// 7. Kiosco
const mKiosco = () => {
	const {g, s} = base(VEREDA);
	const l = new THREE.Group();
	caja(l, 60, 26, 34, 0, 0, 0, C.sol);
	caja(l, 63, 29, 2.4, 0, 0, 34, C.blanco);
	// Ventana con golosinas y mostrador
	caja(l, 40, 1, 17, -6, -13.1, 10, C.blanco);
	caja(l, 37, 1.4, 15, -6, -13.2, 11, mezcla(C.ladrillo, C.tinta, 0.5));
	const tonos = [C.hondo, C.monte, C.sol, C.blanco, C.naranja, C.solClaro];
	for (let f = 0; f < 3; f++) {
		caja(l, 37, 2.4, 0.7, -6, -13.6, 11 + f * 4.8, C.blanco);
		for (let i = 0; i < 9; i++) caja(l, 2.9, 1.4, 2.6 + ((i * 7 + f) % 3) * 0.4, -22 + i * 4, -14.2, 11.7 + f * 4.8, tonos[(i + f * 2) % 6]);
	}
	caja(l, 43, 6, 1.6, -6, -15, 8.4, C.hondo);
	caja(l, 10, 1.4, 21, 22, -13.2, 0, PUERTA);
	toldo(l, 60, -13, 29, C.hondo);
	caja(l, 48, 2.4, 12, 0, -14.6, 33.6, C.hondo);
	const t = cartel('KIOSCO', 46, 10.4, C.hondo, C.blanco);
	t.position.set(0, -16, 39.6);
	l.add(t);
	en(s, l, -6, 15);
	// Heladera de bebidas
	const h = new THREE.Group();
	caja(h, 14, 11, 28, 0, 0, 0, C.monte);
	caja(h, 11.6, 0.8, 21, 0, -5.6, 2.6, VIDRIO_CLARO);
	for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) poner(h, new THREE.CylinderGeometry(1.05, 1.05, 4.6, 14).rotateX(Math.PI / 2), mat(tonos[(i + f) % 3]), -3.9 + i * 2.6, -6.2, 6 + f * 6.8);
	en(s, h, 38, -4, 1.05, -0.12);
	const p = persona(C.monte, C.hondo, true);
	en(s, p, -30, -20, 1.8, 0.2);
	en(s, maceta(), 12, -14, 1);
	g.userData.mover = (q: number) => p.userData.saludar(q);
	return g;
};

// 8. Verdulería: los cajones se van llenando
const mVerduleria = () => {
	const {g, s} = base(VEREDA);
	en(s, local({w: 74, d: 22, h: 33, pared: C.arena, tono: C.monte, letrero: 'VERDULERÍA', vidrios: [], puerta: 27}), 0, 22);
	const frutas = [C.naranja, mezcla(C.monte, C.sol, 0.35), C.hondo, C.sol, mezcla(C.ladrillo, C.hondo, 0.35), C.monte, mezcla(C.monte, C.solClaro, 0.5), C.naranja];
	const pilas: THREE.Object3D[] = [];
	for (let f = 0; f < 2; f++)
		for (let i = 0; i < 4; i++) {
			const c = new THREE.Group();
			const MAD = mezcla(C.ladrillo, C.arena, 0.4);
			caja(c, 14, 11, 1, 0, 0, 0, MAD);
			for (const l of [-1, 1]) {
				caja(c, 14, 0.9, 5, 0, l * 5.2, 0, MAD);
				caja(c, 0.9, 11, 5, l * 6.7, 0, 0, MAD);
			}
			const m = new THREE.Group();
			const r = [1.9, 1.7, 1.6, 2][(i + f) % 4];
			for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) poner(m, new THREE.SphereGeometry(r, 14, 10), mat(frutas[f * 4 + i], {roughness: 0.5}), -4.7 + a * 3.15, -3.2 + b * 3.2, 4.2);
			for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) poner(m, new THREE.SphereGeometry(r, 14, 10), mat(frutas[f * 4 + i], {roughness: 0.5}), -3.1 + a * 3.15, -1.6 + b * 3.2, 6.7);
			c.add(m);
			pilas.push(m);
			c.position.z = 4 + f * 7;
			c.rotation.x = 0.3;
			en(s, c, -29 + i * 15.4, -9 + f * 12);
			caja(s, 1.2, 1.2, 5 + f * 7, -35 + i * 15.4, -9 + f * 12, 0, C.ladrillo);
			caja(s, 1.2, 1.2, 5 + f * 7, -23 + i * 15.4, -9 + f * 12, 0, C.ladrillo);
		}
	const p = persona(C.hondo, C.monte, true);
	en(s, p, 36, -18, 1.85, -0.2);
	g.userData.mover = (q: number) => {
		pilas.forEach((m, i) => m.scale.setScalar(Math.max(0.001, Math.min(1, (q - 6 - i * 1.4) / 7))));
		p.userData.saludar(q);
	};
	return g;
};

// 9. ¿Qué falta?: el local todavía sin rubro
const mFalta = () => {
	const {g, s} = base(VEREDA);
	const l = local({w: 62, d: 28, h: 29, pared: C.blanco, tono: C.naranja, letrero: '¿ … ?', vidrios: [[-17, 20], [17, 20]], puerta: 0});
	en(s, l, 0, 14);
	const cubo = new THREE.Group();
	poner(cubo, new THREE.BoxGeometry(18, 18, 18), mat(C.hondo, {roughness: 0.45}));
	for (let i = 0; i < 4; i++) {
		const cara = new THREE.Group();
		const t = cartel('?', 17, 17, C.hondo, C.blanco);
		t.position.y = -9.2;
		cara.add(t);
		cara.rotation.z = (i * Math.PI) / 2;
		cubo.add(cara);
	}
	s.add(cubo);
	const p = persona(C.monte, C.hondo, true);
	en(s, p, -33, -18, 1.8, 0.2);
	const p2 = persona(C.sol, C.ladrillo, true);
	en(s, p2, 32, -20, 1.8, -0.2);
	en(s, arbol(1.4), 42, 24);
	g.userData.mover = (q: number) => {
		cubo.position.set(0, 12, 53 + Math.sin(q * 0.12) * 1.5);
		cubo.rotation.z = q * 0.06;
		p.userData.saludar(q);
		p2.userData.saludar(q + 9);
	};
	return g;
};

export const LOCALES_VIDEO = {abrir: mAbrir, hermoso: mHermoso, brenas: mBrenas, charata: mCharata, villa: mVilla, peluqueria: mPeluqueria, kiosco: mKiosco, verduleria: mVerduleria, falta: mFalta};
