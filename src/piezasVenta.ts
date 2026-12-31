// Piezas 3D de "Publicá por WhatsApp". Mismos ejes que piezas.ts: el frente mira hacia -y.
import * as THREE from 'three';
import {C, mezcla} from './marca';
import {VIDRIO_CLARO, arbol, caja, cartel, cartelVenta, mat, perfil, poner} from './piezas';
import {MAQUETAS, PASTO, TIERRA, alambrado, base, en, persona, tractor} from './piezasCampo';

export const VEREDA = mezcla(C.arena, C.ladrillo, 0.18);
const METAL = mezcla(C.gris, C.arena, 0.55);

// Barra redonda entre dos puntos.
export const barra = (g: THREE.Object3D, a: [number, number, number], b: [number, number, number], r: number, color: string) => {
	const A = new THREE.Vector3(...a);
	const B = new THREE.Vector3(...b);
	const o = poner(g, new THREE.CylinderGeometry(r, r, A.distanceTo(B), 14), mat(color, {roughness: 0.4}));
	o.position.copy(A).add(B).multiplyScalar(0.5);
	o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
	return o;
};

// Mira hacia +x.
export const moto = (color: string = C.hondo) => {
	const g = new THREE.Group();
	const pintura = mat(color, {roughness: 0.3});
	for (const x of [-9, 9]) {
		poner(g, new THREE.TorusGeometry(4.1, 1.15, 14, 36).rotateX(Math.PI / 2), mat(C.tinta), x, 0, 5.2);
		poner(g, new THREE.CylinderGeometry(1.3, 1.3, 2.2, 18), mat(METAL), x, 0, 5.2);
		for (let i = 0; i < 5; i++) {
			const a = (i / 5) * Math.PI * 2;
			barra(g, [x, 0, 5.2], [x + Math.cos(a) * 3.6, 0, 5.2 + Math.sin(a) * 3.6], 0.35, METAL);
		}
	}
	for (const l of [-1, 1]) {
		barra(g, [9, l * 1.7, 5.2], [5.4, l * 1.5, 15.2], 0.55, METAL); // horquilla
		barra(g, [-9, l * 1.7, 5.2], [-1, l * 1.4, 6.2], 0.55, C.tinta);
		barra(g, [-8, l * 2, 6], [-5.6, l * 2, 11.6], 0.6, C.sol); // amortiguador
		barra(g, [5, l * 1, 15.6], [3.4, l * 5.2, 17], 0.45, METAL); // manubrio
		barra(g, [3.6, l * 4.2, 16.9], [3.1, l * 6.4, 17.2], 0.75, C.tinta);
		barra(g, [4.6, l * 3.4, 16.4], [5, l * 4.6, 20], 0.25, C.tinta);
		poner(g, new THREE.SphereGeometry(1.2, 14, 10), mat(C.tinta), 5, l * 4.8, 20.4).scale.set(0.5, 1.2, 0.8);
	}
	// Motor y escape
	caja(g, 7, 4, 5, 0, 0, 3.6, C.gris);
	for (const z of [5, 6.4, 7.8]) caja(g, 7.6, 4.8, 0.5, 0, 0, z, METAL);
	barra(g, [2, -2.6, 4.4], [-11.5, -3, 6.2], 0.95, METAL);
	// Tanque, asiento, cola y guardabarros
	poner(g, perfil([[-2.4, 9.6], [4.8, 10], [5.2, 13.4], [2.6, 15], [-1.4, 13.4]], 5, 0.6), pintura);
	poner(g, perfil([[-11, 11.8], [-1.6, 10.6], [-1.6, 12.6], [-5, 12.4], [-11.4, 13.6]], 4.6, 0.5), mat(C.tinta));
	poner(g, perfil([[-12.6, 10.6], [-3, 8.8], [-2.4, 10.4], [-13, 13]], 3.8, 0.4), pintura);
	poner(g, new THREE.TorusGeometry(5.7, 0.5, 8, 24, 1.7).rotateX(Math.PI / 2), pintura, 9, 0, 5.2).scale.y = 3;
	poner(g, new THREE.SphereGeometry(2.1, 18, 14), mat(C.tinta), 7, 0, 14.4);
	poner(g, new THREE.SphereGeometry(1.7, 18, 14), mat(C.solClaro), 7.9, 0, 14.4);
	caja(g, 0.8, 2.4, 1.2, -13.4, 0, 11.4, C.ladrillo);
	barra(g, [-1, -2, 4], [-3, -5, 0.4], 0.4, C.tinta); // pata
	return g;
};

const heladera = () => {
	const g = new THREE.Group();
	caja(g, 11, 10, 25, 0, 0, 0.8, C.blanco);
	caja(g, 10.4, 0.8, 15, 0, -5.2, 1.4, mezcla(C.blanco, C.arena, 0.4));
	caja(g, 10.4, 0.8, 7.6, 0, -5.2, 17.4, mezcla(C.blanco, C.arena, 0.4));
	caja(g, 0.8, 1, 5, -3.9, -6, 10, C.gris);
	caja(g, 0.8, 1, 3.6, -3.9, -6, 18.6, C.gris);
	return g;
};
export const cajon = (color: string = mezcla(C.ladrillo, C.arena, 0.3)) => {
	const g = new THREE.Group();
	caja(g, 9, 9, 8, 0, 0, 0, color);
	for (const z of [1, 3.6, 6.2]) caja(g, 9.6, 9.6, 1.4, 0, 0, z, mezcla(color, C.arena, 0.35));
	return g;
};

const rectRedondo = (w: number, h: number, r: number) => {
	const s = new THREE.Shape();
	s.moveTo(-w / 2 + r, -h / 2);
	s.lineTo(w / 2 - r, -h / 2).quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
	s.lineTo(w / 2, h / 2 - r).quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
	s.lineTo(-w / 2 + r, h / 2).quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
	s.lineTo(-w / 2, -h / 2 + r).quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
	return s;
};
// Placa parada, con las puntas redondeadas.
export const parada = (g: THREE.Object3D, w: number, h: number, r: number, grosor: number, y: number, z: number, color: string, x = 0) => {
	const geo = new THREE.ExtrudeGeometry(rectRedondo(w, h, r), {depth: grosor, bevelEnabled: false, curveSegments: 12});
	geo.rotateX(Math.PI / 2);
	return poner(g, geo, mat(color), x, y + grosor / 2, z + h / 2);
};

export const telefono = () => {
	const g = new THREE.Group();
	parada(g, 34, 60, 5, 4, 0, 0, C.tinta);
	parada(g, 31, 57, 4, 0.4, -2.1, 1.5, C.arena);
	parada(g, 31, 9, 3, 0.4, -2.4, 49.5, C.naranja);
	const globos: THREE.Object3D[] = [];
	for (const [x, z, w, h, c] of [[-4.5, 38, 19, 7.5, C.blanco], [4.5, 28, 19, 7.5, mezcla(C.monte, C.blanco, 0.65)], [-3, 18, 22, 7.5, C.blanco], [7, 8, 14, 7.5, mezcla(C.monte, C.blanco, 0.65)]] as const) {
		const b = new THREE.Group();
		b.position.set(x, -3, z);
		parada(b, w, h, 2.6, 1.6, 0, 0, c);
		caja(b, w - 6, 0.4, 1.4, 0, -1, 4.2, mezcla(C.arena, C.gris, 0.4));
		caja(b, (w - 6) * 0.6, 0.4, 1.4, -(w - 6) * 0.2, -1, 1.8, mezcla(C.arena, C.gris, 0.4));
		g.add(b);
		globos.push(b);
	}
	g.userData.chatear = (t: number) => globos.forEach((b, i) => b.scale.setScalar(Math.max(0.001, Math.min(1, (t - 8 - i * 6) / 6))));
	return g;
};

// 1. Alguien con cosas para vender en la vereda
const mVender = () => {
	const {g, s} = base(VEREDA);
	caja(s, 98, 22, 0.5, 0, 25, 0.2, PASTO);
	const p = persona(C.monte, C.hondo, true);
	en(s, p, -6, -8, 2.35, 0.1);
	en(s, moto(C.hondo), 26, -12, 1.55, -0.35);
	en(s, heladera(), 20, 20, 1.25, -0.1);
	en(s, cajon(), 40, 16, 1.1, 0.2);
	en(s, cartelVenta(), -31, -12, 1.25, 0.12);
	en(s, arbol(1.7), -36, 24);
	g.userData.mover = (t: number) => p.userData.saludar(t);
	return g;
};

// 2. El reloj que corre y el aviso en blanco
const mReloj = () => {
	const {g, s} = base(VEREDA);
	const r = new THREE.Group();
	r.position.set(20, 8, 33);
	poner(r, new THREE.CylinderGeometry(27, 27, 7, 64), mat(C.hondo));
	poner(r, new THREE.CylinderGeometry(23.5, 23.5, 7.6, 64), mat(C.blanco));
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2;
		const m = caja(r, i % 3 ? 1.2 : 2, 0.6, i % 3 ? 3 : 5, Math.sin(a) * 19.5, -4, Math.cos(a) * 19.5, C.tinta);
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
	for (const x of [6, 34]) caja(s, 5, 9, 9, x, 8, 0, C.ladrillo);
	// Aviso sin armar
	const h = new THREE.Group();
	parada(h, 32, 42, 3, 2, 0, 0, C.blanco);
	parada(h, 27, 18, 2, 0.4, -1.3, 21, mezcla(C.arena, C.gris, 0.18));
	for (const [w, z] of [[27, 15], [20, 10], [23, 5]]) caja(h, w, 0.5, 2.2, -(27 - w) / 2, -1.2, z, mezcla(C.arena, C.gris, 0.25));
	const p = cartel('?', 14, 14, mezcla(C.arena, C.gris, 0.18), C.hondo);
	p.position.set(0, -1.7, 30);
	h.add(p);
	h.rotation.x = -0.1;
	en(s, h, -29, -10, 1, 0.12);
	g.userData.mover = (t: number) => {
		minuto.rotation.y = t * 0.3;
		hora.rotation.y = 1 + t * 0.025;
	};
	return g;
};

// Dos personas que se dan la mano.
export const apreton = (a: string, b: string, escala: number) => {
	const g = new THREE.Group();
	const uno = persona(a, C.hondo, true);
	const dos = persona(b, C.monte, true);
	// Los dos estiran el brazo que da a la cámara.
	uno.scale.set(-escala, escala, escala);
	dos.scale.setScalar(escala);
	uno.rotation.z = Math.PI / 2;
	dos.rotation.z = -Math.PI / 2;
	uno.position.x = -6.6 * escala;
	dos.position.x = 6.6 * escala;
	g.add(uno, dos);
	g.userData.mover = (t: number) => {
		for (const p of [uno, dos]) p.userData.brazo.rotation.set(1.72 + 0.16 * Math.sin(t * 0.55), 0, 0);
	};
	g.userData.mover(0);
	return g;
};

// 3. Te damos una mano
const mMano = () => {
	const {g, s} = base(VEREDA);
	const t = telefono();
	en(s, t, 0, 22, 1.05);
	const a = apreton(C.monte, C.naranja, 2.3);
	en(s, a, 0, -14);
	en(s, arbol(1.5), -39, 22);
	en(s, arbol(1.2), 40, 20);
	g.userData.mover = (q: number) => {
		a.userData.mover(q);
		t.userData.chatear(q);
	};
	return g;
};

// 10. Vendido
const mVendido = () => {
	const {g, s} = base(PASTO);
	alambrado(s, [[-40, -10], [-40, 30], [40, 30], [40, -10]], 8);
	const v = new THREE.Group();
	for (const x of [-14, 14]) caja(v, 2, 2, 34, x, 0, 0, C.ladrillo);
	caja(v, 50, 2.4, 17, 0, 0, 20, C.monte);
	const t = cartel('VENDIDO', 47, 14.4, C.monte, C.blanco);
	t.position.set(0, -1.4, 28.5);
	v.add(t);
	en(s, v, 0, 14);
	const a = apreton(C.monte, C.sol, 1.9);
	en(s, a, 0, -17);
	en(s, arbol(1.5), 33, 20);
	en(s, arbol(1.1), -33, 21);
	g.userData.mover = a.userData.mover;
	return g;
};

// 11. La moto y el galpón
const mMoto = () => {
	const {g, s} = base();
	caja(s, 98, 44, 0.4, 0, -10, 0, METAL);
	for (const x of [-36, -12, 12, 36]) caja(s, 12, 1.6, 0.2, x, -22, 0.4, C.blanco);
	en(s, moto(C.hondo), 0, -4, 2.75, -0.4);
	en(s, arbol(1.4), -40, 27);
	en(s, arbol(1.1), 40, 28);
	return g;
};
const mGalpon = () => {
	const {g, s} = base(TIERRA);
	const chapa = mezcla(C.arena, C.gris, 0.22);
	const q = new THREE.Group();
	q.position.set(0, 14, 0);
	caja(q, 76, 1.6, 30, 0, 18, 0, chapa);
	for (const l of [-1, 1]) caja(q, 1.6, 36, 30, l * 37.5, 0, 0, chapa);
	for (let i = 0; i < 19; i++) caja(q, 1, 0.6, 30, -36 + i * 4, 16.9, 0, mezcla(chapa, C.tinta, 0.14));
	for (const x of [-37, 37]) caja(q, 3, 3, 30, x, -18, 0, C.ladrillo);
	poner(q, perfil([[-42, 0], [42, 0], [0, 15]], 42, 0.4), mat(C.hondo), 0, 0, 30);
	poner(q, perfil([[-33, 1.6], [33, 1.6], [0, 12.6]], 1, 0.1), mat(mezcla(C.hondo, C.blanco, 0.75)), 0, -21.4, 30);
	s.add(q);
	en(s, tractor(C.monte), -17, 8, 1.75, -1.15);
	en(s, heladera(), 7, 20, 1.05, 0);
	en(s, cajon(), 21, 19, 1.2, 0.1);
	en(s, cajon(C.naranja), 30, 14, 1.0, -0.2);
	const e = cajon(C.monte);
	e.position.z = 9.8;
	en(s, e, 21, 19, 0.9, 0.35);
	en(s, moto(C.sol), 20, -17, 1.4, -0.5);
	poner(s, new THREE.CylinderGeometry(5, 5, 13, 28).rotateX(Math.PI / 2), mat(C.ladrillo), 41, -16, 6.5);
	poner(s, new THREE.CylinderGeometry(4.2, 4.2, 0.6, 28).rotateX(Math.PI / 2), mat(VIDRIO_CLARO), 41, -16, 13);
	en(s, cajon(), -40, -22, 1, 0.3);
	return g;
};

export const MAQUETAS_VENTA = {vender: mVender, reloj: mReloj, mano: mMano, foto: MAQUETAS[2], vendido: mVendido, moto: mMoto, terreno: MAQUETAS[2], casa: MAQUETAS[0], galpon: mGalpon};

// El interesado: llega caminando a los saltitos hasta el aviso.
export const interesado = () => {
	const g = new THREE.Group();
	const p = persona(C.sol, C.ladrillo, true);
	g.add(p);
	g.userData.mover = (t: number) => {
		const k = Math.min(1, Math.max(0, t / 26));
		const falta = 1 - k * (2 - k);
		p.position.set(falta * 34, -falta * 16, k < 1 ? Math.abs(Math.sin(t * 0.5)) * 2.4 : 0);
		p.rotation.z = -0.5 * (k < 1 ? 1 : 0.4);
		p.userData.saludar(t);
	};
	return g;
};
