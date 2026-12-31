// Piezas 3D de "Más de 2.800 avisos". Mismos ejes que piezas.ts: el frente mira hacia -y.
import * as THREE from 'three';
import {C, mezcla} from './marca';
import {VIDRIO_CLARO, arbol, caja, cartelVenta, mat, perfil, poner} from './piezas';
import {MAQUETAS, MAQUETAS_LARGO, PASTO, base, en, persona} from './piezasCampo';
import {MAQUETAS_VENTA, VEREDA, barra, parada} from './piezasVenta';

const METAL = mezcla(C.gris, C.arena, 0.55);
const PUERTA = mezcla(C.ladrillo, C.tinta, 0.35);

// Departamentos de dos plantas con el cartel de alquiler
export const mAlquiler = () => {
	const {g, s} = base(VEREDA);
	caja(s, 98, 26, 0.5, 0, 22, 0.2, PASTO);
	const e = new THREE.Group();
	caja(e, 62, 26, 19, 0, 0, 0, C.blanco);
	caja(e, 62, 26, 19, 0, 0, 19, mezcla(C.naranja, C.arena, 0.55));
	caja(e, 65, 29, 2.4, 0, 0, 38, C.hondo);
	caja(e, 64, 8, 1.6, 0, -16, 18.4, C.hondo);
	for (const x of [-20, 0, 20]) {
		caja(e, 7, 1, 13, x - 4.5, -13.2, 0, PUERTA);
		for (const z of [6.5, 25.5]) {
			caja(e, 8, 0.8, 8.4, x + 5, -13.1, z - 1, C.arena);
			caja(e, 6.4, 1.2, 6.8, x + 5, -13.1, z - 0.2, VIDRIO_CLARO);
		}
		caja(e, 7, 1, 13, x - 4.5, -13.2, 20, PUERTA);
	}
	for (let i = 0; i < 25; i++) caja(e, 0.7, 0.7, 6, -31 + (i * 62) / 24, -19.4, 20, C.ladrillo);
	caja(e, 63, 1, 1, 0, -19.4, 26, C.ladrillo);
	en(s, e, 8, 14);
	en(s, cartelVenta('SE ALQUILA'), -29, -24, 1.35, 0.1);
	en(s, arbol(1.7), -38, 20);
	en(s, arbol(0.8), 42, -22);
	return g;
};

// Caja de herramientas abierta, martillo, serrucho y escalera
export const mHerramientas = () => {
	const {g, s} = base(VEREDA);
	const c = new THREE.Group();
	caja(c, 50, 24, 17, 0, 0, 0, C.hondo);
	caja(c, 51, 25, 2, 0, 0, 16, mezcla(C.hondo, C.tinta, 0.3));
	caja(c, 47, 21, 0.6, 0, 0, 17.8, mezcla(C.ladrillo, C.tinta, 0.55));
	for (const x of [-14, 14]) caja(c, 6, 1.4, 6, x, -12.4, 9.5, C.sol);
	for (const x of [-22, 22]) barra(c, [x, 0, 16], [x, 0, 34], 1.3, C.tinta);
	barra(c, [-23, 0, 34], [23, 0, 34], 1.9, C.tinta);
	// Asoman destornilladores y una llave
	for (const [x, y, col] of [[-15, -4, C.sol], [-8, 3, C.monte], [13, -4, C.naranja]] as const) {
		barra(c, [x, y, 14], [x + 1, y, 23], 0.7, METAL);
		barra(c, [x + 1, y, 22.5], [x + 1.8, y, 31], 1.9, col);
	}
	const ll = new THREE.Group();
	caja(ll, 3, 1.8, 16, 0, 0, 0, METAL);
	poner(ll, new THREE.TorusGeometry(3.4, 1.5, 12, 28, 4.9).rotateX(Math.PI / 2), mat(METAL, {roughness: 0.35}), 0, 0, 18.5).rotation.y = -0.95;
	ll.position.z = 12;
	en(c, ll, 3, -3);
	en(s, c, -11, 8, 1.12, 0.12);
	// Martillo acostado adelante
	const m = new THREE.Group();
	barra(m, [-17, 0, 2.6], [12, 0, 2.6], 1.9, mezcla(C.ladrillo, C.solClaro, 0.4));
	barra(m, [-17, 0, 2.6], [-5, 0, 2.6], 2.3, C.monte);
	barra(m, [13, -6, 3], [13, 3, 3], 2.9, METAL);
	poner(m, new THREE.ConeGeometry(2.7, 8, 4), mat(METAL, {roughness: 0.35}), 13, 7, 3);
	en(s, m, -14, -24, 1.15, 0.16);
	// Serrucho
	const q = new THREE.Group();
	poner(q, perfil([[-20, 0], [10, 0], [10, 10], [-20, 4]], 1, 0.1), mat(METAL, {roughness: 0.35}));
	for (let i = 0; i < 14; i++) poner(q, new THREE.ConeGeometry(1.1, 2, 4).rotateX(-Math.PI / 2), mat(METAL), -18.5 + i * 2.1, 0, -0.7);
	poner(q, new THREE.TorusGeometry(4.6, 1.9, 12, 26).rotateX(Math.PI / 2), mat(C.hondo), 14, 0, 5);
	q.position.z = 2.4;
	en(s, q, 28, -22, 0.95, 0.1);
	// Escalera
	const h = new THREE.Group();
	for (const l of [-1, 1]) {
		barra(h, [l * 8, -7, 0], [l * 6, 0, 50], 1.2, C.sol);
		barra(h, [l * 8, 9, 0], [l * 6, 0, 50], 1, mezcla(C.sol, C.tinta, 0.2));
	}
	for (let i = 1; i < 7; i++) caja(h, 16 - i * 0.6, 3.6, 1.2, 0, -7 + i, i * 7, C.sol);
	en(s, h, 35, 15, 1, -0.2);
	return g;
};

// Toda la tarde mirando el celu: el reloj corre y el vecino no levanta la vista
const mTarde = () => {
	const {g, s} = base(VEREDA);
	caja(s, 98, 22, 0.5, 0, 25, 0.2, PASTO);
	const r = new THREE.Group();
	r.position.set(17, 16, 33);
	poner(r, new THREE.CylinderGeometry(27, 27, 7, 64), mat(C.hondo));
	poner(r, new THREE.CylinderGeometry(23.5, 23.5, 7.6, 64), mat(C.blanco));
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2;
		const m = caja(r, i % 3 ? 1.2 : 2, 0.6, i % 3 ? 3 : 5, Math.sin(a) * 19.5, -4, 0, C.tinta);
		m.position.z = Math.cos(a) * 19.5;
		m.rotation.y = a;
	}
	const aguja = (largo: number, ancho: number, y: number, color: string) => {
		const h = new THREE.Group();
		caja(h, ancho, 0.8, largo, 0, y, -2, color);
		r.add(h);
		return h;
	};
	const hora = aguja(13, 2.6, -4.6, C.tinta);
	const minuto = aguja(20, 1.9, -5.4, C.hondo);
	poner(r, new THREE.CylinderGeometry(2.2, 2.2, 3, 24), mat(C.tinta), 0, -4.6, 0);
	s.add(r);
	for (const x of [3, 31]) caja(s, 5, 9, 9, x, 16, 0, C.ladrillo);
	const p = persona(C.monte, C.hondo, true);
	// El brazo adelante, con el teléfono en la mano
	p.userData.brazo.rotation.set(1.25, 0, 0.55);
	const t = new THREE.Group();
	parada(t, 4.6, 8, 0.9, 0.8, 0, 0, C.tinta);
	parada(t, 4, 7.2, 0.6, 0.3, 0.5, 0.4, C.solClaro);
	t.scale.setScalar(0.72);
	t.position.set(0.7, -6.6, 8.6);
	t.rotation.x = -0.75;
	p.add(t);
	en(s, p, -27, -14, 2.9, 0.12);
	en(s, arbol(1.6), -40, 26);
	en(s, arbol(0.8), 42, -22);
	g.userData.mover = (q: number) => {
		minuto.rotation.y = q * 0.42;
		hora.rotation.y = 0.4 + q * 0.035;
		p.rotation.x = 0.05 + 0.02 * Math.sin(q * 0.2);
	};
	return g;
};

export const MAQUETAS_AVISOS = [MAQUETAS[0], MAQUETAS[1], MAQUETAS[2], MAQUETAS_VENTA.moto, mAlquiler, mHerramientas, MAQUETAS_LARGO[5], mTarde];
