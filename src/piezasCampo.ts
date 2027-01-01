// Piezas 3D de "Todo en un lugar": casa, auto, terreno y las del campo. Mismos ejes que piezas.ts.
// Las que se mueven guardan en userData.mover una función que recibe su propio cuadro.
import * as THREE from 'three';
import {C, mezcla} from './marca';
import {VIDRIO, VIDRIO_CLARO, arbol, auto, caja, camioneta, cartelVenta, casa, mat, perfil, plataforma, poner} from './piezas';

export const PASTO = mezcla(C.monte, C.solClaro, 0.6);
export const TIERRA = mezcla(C.ladrillo, C.arena, 0.38);
const TRIGO = mezcla(C.sol, C.naranja, 0.35);
const MADERA = mezcla(C.ladrillo, C.tinta, 0.12);

export const base = (suelo?: string) => {
	const g = new THREE.Group();
	g.add(plataforma(104, 78));
	const s = new THREE.Group();
	s.position.z = 6;
	g.add(s);
	if (suelo) caja(s, 98, 72, 0.6, 0, 0, 0, suelo);
	return {g, s};
};
export const en = (g: THREE.Object3D, o: THREE.Object3D, x: number, y: number, escala = 1, giro = 0) => {
	o.position.set(x, y, o.position.z);
	o.scale.multiplyScalar(escala);
	o.rotation.z = giro;
	g.add(o);
	return o;
};
export const rueda = (g: THREE.Object3D, x: number, y: number, r: number, ancho: number, llanta: string = C.sol) => {
	const e = new THREE.Group();
	e.position.set(x, y, r);
	poner(e, new THREE.CylinderGeometry(r, r, ancho, 30), mat(C.tinta));
	poner(e, new THREE.CylinderGeometry(r * 0.55, r * 0.55, ancho + 0.3, 24), mat(llanta));
	for (let i = 0; i < 14; i++) {
		const a = (i / 14) * Math.PI * 2;
		const t = poner(e, new THREE.BoxGeometry(r * 0.16, ancho + 0.1, r * 0.14), mat(C.tinta), Math.cos(a) * r, 0, Math.sin(a) * r);
		t.rotation.y = -a;
	}
	g.add(e);
	return e;
};
export const alambrado = (g: THREE.Object3D, puntos: [number, number][], alto = 7) => {
	for (let k = 0; k < puntos.length - 1; k++) {
		const [a, b] = [puntos[k], puntos[k + 1]];
		const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const n = Math.max(1, Math.round(largo / 9));
		for (let i = 0; i <= n; i++) caja(g, 1.1, 1.1, alto, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, 0, MADERA);
		for (const z of [0.4, 0.8]) {
			const o = poner(g, new THREE.BoxGeometry(largo, 0.5, 0.8), mat(C.blanco), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, alto * z);
			o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
		}
	}
};

// ---- Máquinas (miran hacia +x) ----
export const tractor = (color: string = C.hondo) => {
	const g = new THREE.Group();
	const pintura = mat(color, {roughness: 0.4});
	poner(g, perfil([[-1, 4.4], [10.6, 4.4], [11, 9], [9.6, 10.2], [-1, 10.8]], 5.6, 0.5), pintura);
	caja(g, 0.5, 4.4, 3.6, 11.4, 0, 5.4, C.tinta);
	for (const l of [-1, 1]) caja(g, 0.5, 1.2, 1.1, 11.7, l * 1.7, 9, C.solClaro);
	caja(g, 9, 7, 5, -5, 0, 4.4, color);
	poner(g, perfil([[-9.4, 9.6], [-0.6, 9.6], [-1.8, 17.4], [-8.8, 17.4]], 7.4, 0.3), mat(VIDRIO_CLARO, {roughness: 0.2}));
	for (const x of [-9.2, -0.9]) for (const l of [-1, 1]) caja(g, 0.7, 0.7, 8, x + (x < -5 ? 0.3 : -0.5), l * 3.9, 9.6, color);
	caja(g, 10.6, 9.4, 1.2, -5.2, 0, 17.4, color);
	poner(g, new THREE.CylinderGeometry(0.5, 0.5, 6.5, 12).rotateX(Math.PI / 2), mat(C.tinta), 4, 1.8, 13);
	for (const l of [-1, 1]) {
		const guarda = poner(g, new THREE.CylinderGeometry(6.7, 6.7, 3, 24, 1, false, -Math.PI * 0.05, Math.PI * 0.9), pintura, -6, l * 4.8, 5.9);
		guarda.rotation.y = -Math.PI / 2 - 1.41 + Math.PI / 2;
	}
	const rs = [rueda(g, -6, 5.8, 5.9, 3.4), rueda(g, -6, -5.8, 5.9, 3.4), rueda(g, 7.8, 4.6, 3.5, 2.4), rueda(g, 7.8, -4.6, 3.5, 2.4)];
	g.userData.rodar = (d: number) => rs.forEach((r, i) => (r.rotation.y = d / (i < 2 ? 5.9 : 3.5)));
	return g;
};

export const cosechadora = () => {
	const g = new THREE.Group();
	const pintura = mat(C.monte, {roughness: 0.4});
	poner(g, perfil([[-15, 6], [7, 6], [9, 10], [7, 18], [-11, 18], [-15.5, 14]], 13, 0.6), pintura);
	poner(g, perfil([[-11, 18], [2, 18], [4, 22], [-13, 22]], 12, 0.3), mat(C.sol));
	poner(g, perfil([[6.6, 11], [13.5, 11], [15, 14], [13, 22], [6.6, 22]], 9.4, 0.4), mat(VIDRIO, {roughness: 0.15}));
	caja(g, 9.4, 10.6, 1.4, 10.2, 0, 22.2, C.monte);
	caja(g, 12, 13.4, 1.6, -4, 0, 11.6, C.sol);
	const tubo = poner(g, new THREE.CylinderGeometry(1.1, 1.1, 20, 14), mat(C.sol), -5, 9, 21);
	tubo.rotation.x = 0.25;
	// Plataforma de corte con molinete
	poner(g, perfil([[8, 4], [18, 2], [18, 5], [8, 9]], 5, 0.2), pintura);
	caja(g, 3, 34, 5, 18.5, 0, 1.2, C.sol);
	caja(g, 6, 34, 0.8, 21.5, 0, 0.9, mezcla(C.gris, C.arena, 0.4));
	for (const l of [-1, 1]) caja(g, 9, 0.8, 6, 21.4, l * 17, 1, C.sol);
	const mol = new THREE.Group();
	mol.position.set(23, 0, 6.2);
	poner(mol, new THREE.CylinderGeometry(0.5, 0.5, 33, 10), mat(C.ladrillo));
	for (let i = 0; i < 6; i++) {
		const a = (i / 6) * Math.PI * 2;
		poner(mol, new THREE.BoxGeometry(0.6, 32, 0.6), mat(C.hondo), Math.cos(a) * 3.9, 0, Math.sin(a) * 3.9);
		for (const y of [-14, 0, 14]) poner(mol, new THREE.BoxGeometry(3.9, 0.4, 0.4), mat(C.hondo), Math.cos(a) * 1.95, y, Math.sin(a) * 1.95).rotation.y = -a;
	}
	g.add(mol);
	const rs = [rueda(g, 6, 7.4, 6, 4), rueda(g, 6, -7.4, 6, 4), rueda(g, -11, 6, 3.9, 3), rueda(g, -11, -6, 3.9, 3)];
	g.userData.rodar = (d: number, t: number) => {
		rs.forEach((r, i) => (r.rotation.y = d / (i < 2 ? 6 : 3.9)));
		mol.rotation.y = t * 0.16;
	};
	return g;
};

export const sembradora = () => {
	const g = new THREE.Group();
	caja(g, 13, 1, 1, 7.5, 0, 3.4, C.tinta);
	caja(g, 3, 30, 1.6, 0, 0, 3.6, C.monte);
	poner(g, perfil([[-2.6, 5], [2.6, 5], [3.4, 10], [-3.4, 10]], 29, 0.3), mat(C.sol, {roughness: 0.45}));
	caja(g, 7.6, 30, 0.8, 0, 0, 10.2, C.hondo);
	for (let i = 0; i < 9; i++) poner(g, new THREE.CylinderGeometry(2.4, 2.4, 0.5, 20), mat(mezcla(C.gris, C.arena, 0.45)), -3, -13.6 + i * 3.4, 2.4);
	for (const l of [-1, 1]) rueda(g, 0, l * 16.6, 3.4, 2.2);
	return g;
};

export const vaca = (i = 0) => {
	const g = new THREE.Group();
	const cuero = [C.ladrillo, mezcla(C.ladrillo, C.tinta, 0.35), mezcla(C.hondo, C.ladrillo, 0.5)][i % 3];
	const blanco = mezcla(C.blanco, C.arena, 0.4);
	const cuerpo = poner(g, new THREE.CapsuleGeometry(3.1, 7.4, 8, 18).rotateZ(Math.PI / 2), mat(cuero), 0, 0, 7.6);
	cuerpo.scale.set(1, 0.86, 1.05);
	poner(g, new THREE.SphereGeometry(1.9, 16, 12), mat(cuero), 3.4, 0, 10.5); // cruz
	for (const x of [-4.4, 4]) for (const l of [-1, 1]) {
		poner(g, new THREE.CylinderGeometry(0.85, 0.7, 5.6, 10).rotateX(Math.PI / 2), mat(cuero), x, l * 1.6, 3.2);
		poner(g, new THREE.CylinderGeometry(0.78, 0.82, 1.5, 10).rotateX(Math.PI / 2), mat(blanco), x, l * 1.6, 0.8);
	}
	const cola = poner(g, new THREE.CylinderGeometry(0.28, 0.3, 6, 8).rotateX(Math.PI / 2), mat(cuero), -7.1, 0, 6.6);
	cola.rotation.y = 0.12;
	const cabeza = new THREE.Group();
	cabeza.position.set(5.8, 0, 9.6);
	poner(cabeza, new THREE.CapsuleGeometry(1.7, 3, 6, 14).rotateZ(Math.PI / 2), mat(cuero), 0.8, 0, 0.6).rotation.y = -0.4;
	poner(cabeza, new THREE.CapsuleGeometry(1.45, 2.4, 6, 14).rotateZ(Math.PI / 2), mat(blanco), 3.8, 0, 1.2).rotation.y = 0.5;
	poner(cabeza, new THREE.SphereGeometry(1.15, 14, 10), mat(mezcla(C.naranja, C.blanco, 0.55)), 5.4, 0, 0.2);
	for (const l of [-1, 1]) {
		poner(cabeza, new THREE.SphereGeometry(0.9, 12, 8), mat(cuero), 2.4, l * 2.2, 2).scale.set(0.5, 1.4, 0.6);
		poner(cabeza, new THREE.SphereGeometry(0.28, 10, 8), mat(C.tinta), 4, l * 1.25, 2);
	}
	g.add(cabeza);
	g.userData.cabecear = (t: number) => (cabeza.rotation.y = 0.28 + 0.34 * Math.sin(t * 0.07 + i * 1.9));
	return g;
};

export const molino = () => {
	const g = new THREE.Group();
	for (const x of [-1, 1]) for (const y of [-1, 1]) {
		const p = poner(g, new THREE.CylinderGeometry(0.35, 0.5, 36, 8).rotateX(Math.PI / 2), mat(C.blanco), x * 2.4, y * 2.4, 18);
		p.rotation.set(y * 0.1, -x * 0.1, 0);
	}
	for (const z of [8, 17, 26]) caja(g, 8.4 - z * 0.2, 8.4 - z * 0.2, 0.5, 0, 0, z, C.blanco);
	const r = new THREE.Group();
	r.position.set(0, -3, 36);
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2;
		const asp = poner(r, new THREE.BoxGeometry(6.4, 0.4, 2.3), mat(i % 2 ? C.hondo : C.blanco), Math.cos(a) * 4.8, 0, Math.sin(a) * 4.8);
		asp.rotation.set(0.45, -a, 0, 'YXZ');
	}
	poner(r, new THREE.CylinderGeometry(1.3, 1.3, 2, 16), mat(C.sol));
	g.add(r);
	caja(g, 0.6, 9, 0.6, 0, 3, 35.7, C.blanco);
	caja(g, 0.5, 5, 5, 0, 9, 33.6, C.hondo);
	g.userData.girar = (t: number) => (r.rotation.y = t * 0.07);
	return g;
};

export const persona = (ropa: string = C.naranja, gorra: string = C.monte, cara = false) => {
	const g = new THREE.Group();
	if (cara) {
		for (const l of [-1, 1]) poner(g, new THREE.SphereGeometry(0.3, 12, 10), mat(C.tinta), l * 0.75, -1.8, 15);
		const boca = poner(g, new THREE.TorusGeometry(0.5, 0.13, 8, 16, Math.PI).rotateX(-Math.PI / 2), mat(C.tinta), 0, -1.76, 14.35);
		boca.castShadow = false;
	}
	const piel = mezcla(C.ladrillo, C.solClaro, 0.5);
	for (const l of [-1, 1]) {
		poner(g, new THREE.CapsuleGeometry(0.95, 5, 6, 12).rotateX(Math.PI / 2), mat(mezcla(C.tinta, C.gris, 0.4)), l * 1.1, 0, 3.5);
		caja(g, 1.8, 2.9, 1.1, l * 1.1, -0.4, 0, C.ladrillo);
	}
	poner(g, new THREE.CapsuleGeometry(2.1, 3.6, 8, 16).rotateX(Math.PI / 2), mat(ropa), 0, 0, 9.6).scale.set(1.05, 0.8, 1);
	const br = poner(g, new THREE.CapsuleGeometry(0.72, 4.2, 6, 12).rotateX(Math.PI / 2), mat(ropa), -2.7, 0, 9.4);
	br.rotation.y = 0.22;
	poner(g, new THREE.SphereGeometry(0.8, 12, 10), mat(piel), -3.3, 0, 6.4);
	// Brazo que saluda
	const saluda = new THREE.Group();
	saluda.position.set(2.2, 0, 11.6);
	poner(saluda, new THREE.CapsuleGeometry(0.72, 4.4, 6, 12).rotateX(Math.PI / 2), mat(ropa), 0, 0, 2.6);
	poner(saluda, new THREE.SphereGeometry(0.95, 12, 10), mat(piel), 0, 0, 5.9);
	g.add(saluda);
	poner(g, new THREE.SphereGeometry(2, 20, 16), mat(piel), 0, 0, 15.2);
	const tapa = new THREE.Group();
	tapa.position.z = 15.4;
	poner(tapa, new THREE.SphereGeometry(2.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), mat(gorra), 0, 0, 0.2);
	poner(tapa, new THREE.CylinderGeometry(1.7, 1.7, 0.4, 20).rotateX(Math.PI / 2), mat(gorra), 0, -1.7, 0.3);
	if (cara) tapa.rotation.x = -0.42; // la gorra un poco para atrás, para que se vea la cara
	g.add(tapa);
	g.userData.brazo = saluda;
	g.userData.saludar = (t: number) => (saluda.rotation.y = 0.5 + 0.28 * Math.sin(t * 0.32));
	return g;
};

// ---- Las seis maquetas ----
const mCasa = () => {
	const {g, s} = base();
	caja(s, 92, 46, 0.5, 0, 11, 0, PASTO);
	const c = casa(C.blanco, C.hondo);
	en(s, c, -6, 8, 1.95);
	caja(s, 9, 26, 0.7, -6, -22, 0, mezcla(C.arena, C.ladrillo, 0.25));
	for (const x of [-1, 1]) alambrado(s, x < 0 ? [[-46, -34], [-14, -34]] : [[2, -34], [46, -34]], 6);
	en(s, arbol(1.7), 36, 14);
	en(s, arbol(1.15), -43, 20);
	en(s, arbol(0.7), 26, -22);
	return g;
};
const mAuto = () => {
	const {g, s} = base();
	caja(s, 98, 40, 0.4, 0, -8, 0, mezcla(C.gris, C.arena, 0.55));
	for (const x of [-36, -12, 12, 36]) caja(s, 12, 1.6, 0.2, x, -8, 0.4, C.blanco);
	en(s, auto(C.hondo), 0, -5, 3.1, -0.42);
	en(s, arbol(1.4), -40, 27);
	en(s, arbol(1.1), 40, 28);
	return g;
};
const mTerreno = () => {
	const {g, s} = base(PASTO);
	caja(s, 74, 50, 0.5, 0, 2, 0.6, mezcla(PASTO, C.solClaro, 0.5));
	alambrado(s, [[-37, -23], [-37, 27], [37, 27], [37, -23], [12, -23]], 8);
	alambrado(s, [[-37, -23], [-12, -23]], 8);
	for (const [x, y] of [[-37, -23], [37, -23], [37, 27], [-37, 27]]) caja(s, 2.6, 2.6, 11, x, y, 0, C.hondo);
	const v = cartelVenta();
	en(s, v, 0, 0, 1.7);
	en(s, arbol(1.5), 27, 15);
	en(s, arbol(1), -29, 17);
	return g;
};
const mMaquinaria = () => {
	const {g, s} = base(TIERRA);
	// Trigo en pie: se va cortando a medida que pasa la cosechadora.
	const N = 48;
	const filas: THREE.Object3D[] = [];
	const geo = new THREE.BoxGeometry(1.3, 1.5, 7);
	const m = [mat(TRIGO), mat(mezcla(TRIGO, C.solClaro, 0.5))];
	for (let i = 0; i < N; i++) {
		const x = -47 + i * 2;
		const f = new THREE.Group();
		for (let j = 0; j < 34; j++) {
			const y = -34 + j * 2.06;
			const alto = 0.8 + 0.3 * Math.abs(Math.sin(i * 12.9 + j * 78.2));
			const o = poner(f, geo, m[(i * 7 + j * 3) % 2], x, y, 0.6 + 3.5 * alto);
			o.scale.z = alto;
			o.userData.franja = Math.abs(y + 8) < 18;
		}
		filas.push(f);
		s.add(f);
	}
	const c = cosechadora();
	c.position.set(0, -8, 0.4);
	s.add(c);
	g.userData.mover = (t: number) => {
		const x = -20 + t * 0.26;
		c.position.x = x;
		c.userData.rodar(x, t);
		filas.forEach((f, i) => f.children.forEach((o) => (o.visible = !(o.userData.franja && -47 + i * 2 < x + 23))));
	};
	return g;
};
const mHacienda = () => {
	const {g, s} = base(PASTO);
	alambrado(s, [[-46, -33], [-46, 33], [46, 33], [46, -33]], 9);
	alambrado(s, [[-46, -33], [46, -33]], 6);
	const mo = molino();
	en(s, mo, 31, 20, 1.05);
	poner(s, new THREE.CylinderGeometry(10, 10, 5, 32).rotateX(Math.PI / 2), mat(mezcla(C.gris, C.arena, 0.55)), 12, 22, 3);
	poner(s, new THREE.CylinderGeometry(9.2, 9.2, 0.4, 32).rotateX(Math.PI / 2), mat(VIDRIO_CLARO, {roughness: 0.2}), 12, 22, 5.5);
	en(s, arbol(1.7), -36, 22);
	const vs = ([[-24, -17, -0.35, 1.5], [14, -20, 3.5, 1.5], [-5, 2, 0.25, 1.4], [30, -5, 3.0, 1.35], [-27, 8, -0.5, 1.3], [-12, 22, 3.4, 1.25]] as const).map(([x, y, r, e], i) => {
		const v = vaca(i);
		en(s, v, x, y, e, r);
		return v;
	});
	g.userData.mover = (t: number) => {
		vs.forEach((v) => v.userData.cabecear(t));
		mo.userData.girar(t);
	};
	return g;
};
const mContratista = () => {
	const {g, s} = base(TIERRA);
	const surcos: THREE.Object3D[] = [];
	for (let j = 0; j < 9; j++) {
		const o = poner(s, new THREE.BoxGeometry(1, 1.5, 1.1), mat(mezcla(C.ladrillo, C.tinta, 0.25)), 0, 0.4 + j * 3.4, 0.8);
		surcos.push(o);
	}
	const t0 = new THREE.Group();
	const tr = tractor(C.hondo);
	tr.scale.setScalar(1.25);
	tr.position.x = 22;
	t0.add(tr, sembradora());
	t0.position.set(0, 14, 0.6);
	s.add(t0);
	const p = persona();
	en(s, p, 24, -23, 2, 0.12);
	en(s, camioneta(C.blanco), -20, -21, 1.35, -0.3);
	g.userData.mover = (t: number) => {
		const x = -22 + t * 0.24;
		t0.position.x = x;
		tr.userData.rodar(x / 1.25);
		p.userData.saludar(t);
		surcos.forEach((o) => {
			o.scale.x = Math.max(0.01, x - 3 + 48);
			o.position.x = (-48 + x - 3) / 2;
		});
	};
	return g;
};
export const MAQUETAS = [mCasa, mAuto, mTerreno, mMaquinaria, mHacienda, mContratista];

// ---- Maquetas de la versión larga ----
const lCasa = () => {
	const g = mCasa();
	const v = cartelVenta('SE ALQUILA');
	v.position.z = 6;
	return en(g, v, -32, -24, 1.05), g;
};
const lTerreno = () => {
	const g = mTerreno();
	const s = new THREE.Group();
	s.position.z = 6.6;
	g.add(s);
	// Ladrillos y arena, listos para construir
	for (let z = 0; z < 5; z++) for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) caja(s, 3.1, 4.6, 1.8, -29 + i * 3.4, -12 + j * 5, z * 2, (i + z + j) % 3 ? C.ladrillo : mezcla(C.ladrillo, C.hondo, 0.5));
	poner(s, new THREE.ConeGeometry(8, 7, 28).rotateX(Math.PI / 2), mat(mezcla(C.solClaro, C.ladrillo, 0.2)), 24, -10, 3.5);
	return g;
};
const lSembradora = () => {
	const {g, s} = base(TIERRA);
	const surcos = Array.from({length: 17}, (_, j) => poner(s, new THREE.BoxGeometry(1, 1.3, 1.1), mat(mezcla(C.ladrillo, C.tinta, 0.25)), 0, -29 + j * 3.4, 0.8));
	// Brotes que quedan detrás de la sembradora
	const brotes: THREE.Object3D[] = [];
	const geo = new THREE.ConeGeometry(0.75, 2.6, 6).rotateX(Math.PI / 2);
	const verde = mat(C.monte);
	for (let i = 0; i < 30; i++) for (let j = 0; j < 17; j++) brotes.push(poner(s, geo, verde, -46 + i * 3.1, -29 + j * 3.4, 2.4));
	const tren = new THREE.Group();
	const tr = tractor(C.hondo);
	tr.scale.setScalar(1.75);
	tr.position.x = 32;
	const se = sembradora();
	se.scale.setScalar(1.75);
	tren.add(se, tr);
	tren.position.set(0, -2, 0.6);
	s.add(tren);
	g.userData.mover = (t: number) => {
		const x = -22 + t * 0.2;
		tren.position.x = x;
		tr.userData.rodar(x / 1.75);
		surcos.forEach((o) => {
			o.scale.x = Math.max(0.01, x + 42);
			o.position.x = (-48 + x - 6) / 2;
		});
		brotes.forEach((o) => {
			const e = Math.min(1, Math.max(0, (x - 12 - o.position.x) / 8));
			o.visible = e > 0;
			o.scale.setScalar(Math.max(0.01, e));
		});
	};
	return g;
};
const ternero = (i: number) => {
	const v = vaca(i);
	// Más cortito y cabezón que una vaca
	v.scale.set(0.8, 0.95, 1);
	return v;
};
const lTerneros = () => {
	const {g, s} = base(PASTO);
	alambrado(s, [[-46, -33], [-46, 33], [46, 33], [46, -33]], 9);
	alambrado(s, [[-46, -33], [46, -33]], 6);
	const mo = molino();
	en(s, mo, 33, 21, 1.05);
	en(s, arbol(1.7), -37, 23);
	const vs = ([[-29, -16, -0.3, 1.25], [-4, -20, 0.25, 1.25], [22, -17, 3.5, 1.25], [-17, 1, 0.4, 1.2], [10, -1, 3.0, 1.2], [34, 0, 3.6, 1.15]] as const).map(([x, y, r, e], i) => {
		const v = ternero(i);
		en(s, v, x, y, e, r);
		return v;
	});
	const madre = vaca(1);
	en(s, madre, -4, 20, 1.65, -0.15);
	g.userData.mover = (t: number) => {
		[...vs, madre].forEach((v) => v.userData.cabecear(t * 1.3));
		mo.userData.girar(t);
	};
	return g;
};
const lCosecha = () => {
	const g = mMaquinaria();
	const cortar = g.userData.mover;
	const p = persona();
	p.position.z = 6.6;
	en(g, p, -30, -27, 2, 0.1);
	g.userData.mover = (t: number) => {
		cortar(t);
		p.userData.saludar(t);
	};
	return g;
};
export const MAQUETAS_LARGO = [lCasa, mAuto, lTerreno, lSembradora, lTerneros, lCosecha];

// Lotes sembrados alrededor de las maquetas del campo, con los bordes esfumados sobre el mapa.
export const lotes = (ancho: number, fondo: number, libres: [number, number][]) => {
	const W = 4096;
	const H = Math.round((W * fondo) / ancho);
	const c = document.createElement('canvas');
	c.width = W;
	c.height = H;
	const x = c.getContext('2d')!;
	const tonos = [mezcla(C.monte, C.solClaro, 0.62), mezcla(C.sol, C.arena, 0.4), mezcla(C.monte, C.sol, 0.55), TIERRA, mezcla(C.solClaro, C.naranja, 0.25), mezcla(C.monte, C.arena, 0.5)];
	const CX = 7;
	const CY = 6;
	const lw = W / CX;
	const lh = H / CY;
	for (let i = 0; i < CX; i++)
		for (let j = 0; j < CY; j++) {
			const k = (i * 5 + j * 7 + ((i * j) % 3)) % tonos.length;
			x.save();
			x.beginPath();
			x.rect(i * lw + 9, j * lh + 9, lw - 18, lh - 18);
			x.clip();
			x.fillStyle = tonos[k];
			x.fillRect(i * lw, j * lh, lw, lh);
			x.strokeStyle = mezcla(tonos[k], k % 2 ? C.ladrillo : C.monte, 0.28);
			x.lineWidth = 5;
			x.beginPath();
			for (let q = 0; q < lw + lh; q += 15) {
				if ((i + j) % 2) {
					x.moveTo(i * lw + q, j * lh);
					x.lineTo(i * lw + q, (j + 1) * lh);
				} else {
					x.moveTo(i * lw, j * lh + q);
					x.lineTo((i + 1) * lw, j * lh + q);
				}
			}
			x.stroke();
			x.restore();
		}
	// Borde esfumado
	x.globalCompositeOperation = 'destination-in';
	for (const [x1, y1] of [[W, 0], [0, H]]) {
		const d = x.createLinearGradient(0, 0, x1, y1);
		d.addColorStop(0, 'rgba(0,0,0,0)');
		d.addColorStop(0.09, 'rgba(0,0,0,1)');
		d.addColorStop(0.91, 'rgba(0,0,0,1)');
		d.addColorStop(1, 'rgba(0,0,0,0)');
		x.fillStyle = d;
		x.fillRect(0, 0, W, H);
	}
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 16;
	const g = new THREE.Group();
	const o = new THREE.Mesh(new THREE.PlaneGeometry(ancho, fondo), new THREE.MeshStandardMaterial({map: tex, transparent: true, roughness: 1}));
	o.position.z = 2;
	o.receiveShadow = true;
	o.renderOrder = 1;
	g.add(o);
	// Cortinas de árboles entre lotes
	const copa = new THREE.IcosahedronGeometry(26, 2);
	const verdes = [mat(C.monte), mat(mezcla(C.monte, C.sol, 0.25))];
	for (let j = 1; j < CY; j++)
		for (let q = 0; q < 46; q++) {
			const px = -ancho * 0.4 + (q / 45) * ancho * 0.8;
			if ((q + j * 5) % 11 < 4) continue;
			const py = fondo / 2 - (fondo / CY) * j;
			if (libres.some(([lx, ly]) => Math.abs(px - lx) < 400 && Math.abs(py - ly) < 340)) continue; // donde va una maqueta
			const a = poner(g, copa, verdes[(q * 3 + j) % 2], px, py, 24);
			a.scale.setScalar(0.8 + 0.4 * Math.abs(Math.sin(q * 7.1 + j)));
		}
	return g;
};

// Fichas chicas para los pueblos.
export const fichaRubro = (cat: number, i: number) => {
	const g = new THREE.Group();
	const b = plataforma(40, 30);
	b.scale.z = 0.5;
	g.add(b);
	const s = new THREE.Group();
	s.position.z = 3;
	g.add(s);
	if (cat === 0) s.add(casa([C.blanco, C.arena][i % 2], i % 2 ? C.ladrillo : C.hondo));
	else if (cat === 1) en(s, auto([C.hondo, C.sol, C.monte][i % 3]), 0, 0, 1.3, -0.35);
	else if (cat === 2) {
		caja(s, 34, 24, 0.5, 0, 0, 0, PASTO);
		alambrado(s, [[-16, -11], [-16, 11], [16, 11], [16, -11], [-16, -11]], 5);
		en(s, arbol(1.1), 7, 3);
	} else if (cat === 3) en(s, camioneta(C.blanco), 0, 0, 1.2, -0.35);
	else if (cat === 4) en(s, tractor(i % 2 ? C.monte : C.hondo), -1, 0, 1.35, -0.4);
	else {
		caja(s, 34, 24, 0.5, 0, 0, 0, PASTO);
		en(s, vaca(i), -5, 4, 1.25, -0.3);
		en(s, vaca(i + 1), 6, -5, 1.25, 3.5);
	}
	return g;
};
