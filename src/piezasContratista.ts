// Escenas de "Contratistas: que te encuentren": máquinas en primer plano, cielo naranja de mañana y cámara al ras.
// Las personas, la página y los "Disponible" son de muestra: no son contratistas ni avisos reales.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Aire, Escena, mirar, reflejos} from './Cine3D';
import {C, mezcla} from './marca';
import {CAM, L, TRIGO, V3, YUYO, arbolMonte, az, copias, cortinas, enMapa, frena, mata, mez, mez3, polvo, suave, v3} from './piezasCine';
import {VIDRIO, caja, camioneta, cartel, casa, mat, perfil, poner} from './piezas';
import {alambrado, cosechadora, en, molino, persona, rueda, sembradora, tractor} from './piezasCampo';
import {SENDA, arboleda, campo, cielo, claras, dia, lienzo, mapaDia, pasto, redondo, regar, textura} from './piezasDia';
import {barra, parada} from './piezasVenta';

type Puntos = [number, number, number][];
const TIERRA = mezcla(C.ladrillo, C.arena, 0.42);
const RASTROJO = mezcla(C.solClaro, C.ladrillo, 0.28);
const VERDE = mezcla(C.monte, C.sol, 0.42);
const HIERRO = mezcla(C.gris, C.arena, 0.45);
const SOJA = [mezcla(C.monte, C.sol, 0.3), mezcla(C.monte, C.sol, 0.5), mezcla(C.monte, C.sol, 0.15)];

// ---- Mañana naranja: cielo con color de punta a punta, sin velo blanco ----
const SOL: V3 = [-0.5, -0.66, 0.6];
const sol = (sombra: number, centro: V3 = [0, 0, 0], d: V3 = SOL) => {
	const e = dia(sombra, centro, d, 3.5, 1.5);
	e.luz.color.set(mezcla(C.solClaro, C.blanco, 0.35));
	reflejos(e.escena, 0.22);
	return e;
};
const manana = (d: V3, extra: Partial<Aire> = {}) => cielo(d, {
	nivel: 1.3, cenit: mezcla(C.sol, C.naranja, 0.7), horizonte: mezcla(C.solClaro, C.blanco, 0.35), resplandor: mezcla(C.solClaro, C.naranja, 0.3), bruma: 0.00022, techo: 70, abre: 1, vineta: 0.2, brillo: 0.02, ...extra,
});
const golpe = (t: number, k = 1) => 0.5 * k * Math.sin(t * 1.9) * (0.6 + 0.4 * Math.sin(t * 0.7)); // traqueteo de máquina
const fondo = (escena: THREE.Scene, y = 430) => arboleda(escena, Array.from({length: 30}, (_, i) => [-500 + i * 36, y + az(i, 7) * 50, 2 + az(i, 8)]));
const enFilas = (x0: number, x1: number, y0: number, y1: number, dx: number, dy: number, e = 1, s = 501): Puntos => {
	const r: Puntos = [];
	for (let y = y0; y <= y1; y += dy) for (let x = x0; x <= x1; x += dx) r.push([x + az(r.length, s) * dx * 0.5, y + (az(r.length, s + 1) - 0.5) * dy * 0.16, e * (0.82 + 0.36 * az(r.length, s + 2))]);
	return r;
};
const FLORES = [C.sol, mezcla(C.monte, C.sol, 0.3), mezcla(C.monte, C.sol, 0.45), mezcla(C.monte, C.sol, 0.2), C.naranja, mezcla(C.monte, C.sol, 0.4)];
const nada = new THREE.Matrix4().makeScale(0, 0, 0);

// ---- Máquinas nuevas (miran hacia +x) ----
// Pulverizadora autopropulsada: patas altas, tanque y botalón con picos.
const pulverizadora = () => {
	const g = new THREE.Group();
	const p = mat(C.hondo, {roughness: 0.35});
	poner(g, perfil([[-15, 10.5], [13, 10.5], [15, 12.5], [14, 14], [-15, 14]], 7, 0.4), mat(C.tinta));
	poner(g, perfil([[6.5, 13.5], [16, 13.5], [17.6, 17], [14.6, 23], [6.5, 23]], 8, 0.4), mat(VIDRIO, {roughness: 0.12}));
	poner(g, perfil([[6.3, 13], [16.4, 13], [17.2, 15.6], [6.3, 15.6]], 8.4, 0.3), p);
	caja(g, 10.6, 9, 1.2, 10.8, 0, 23, C.hondo);
	for (const l of [-1, 1]) {
		caja(g, 0.7, 0.6, 9, 7, l * 4, 14, C.hondo);
		caja(g, 0.7, 1.6, 1.1, 16.6, l * 2.6, 24, C.solClaro);
		barra(g, [15, l * 4, 20], [16.6, l * 6.6, 20], 0.25, C.tinta);
		caja(g, 0.5, 1.6, 2.6, 16.6, l * 6.9, 18.6, C.tinta);
	}
	const t = poner(g, new THREE.CapsuleGeometry(4.5, 7.5, 10, 28).rotateZ(Math.PI / 2), mat(C.blanco, {roughness: 0.35}), -2, 0, 17.6);
	t.scale.set(1, 1, 0.95);
	poner(g, new THREE.CylinderGeometry(1.5, 1.5, 0.8, 20).rotateX(Math.PI / 2), mat(C.tinta), -2, 0, 22.1);
	caja(g, 9.6, 9.3, 0.9, -2, 0, 14.6, C.sol);
	poner(g, perfil([[-15, 13], [-8.6, 13], [-8.6, 19], [-13, 19], [-15, 17]], 7.6, 0.4), p);
	const rs = ([[10.5, 1], [10.5, -1], [-10.5, 1], [-10.5, -1]] as const).map(([x, l]) => {
		barra(g, [x, l * 4, 12], [x, l * 9, 11.4], 0.9, C.tinta);
		barra(g, [x, l * 8.6, 12], [x, l * 8.6, 6], 0.95, HIERRO);
		return rueda(g, x, l * 9.6, 6, 2.2);
	});
	const bot = new THREE.Group();
	bot.position.set(-18, 0, 8);
	caja(bot, 2, 9, 7, 0, 0, 0, C.tinta);
	const chorro = new THREE.MeshBasicMaterial({color: C.blanco, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide});
	for (const l of [-1, 1]) {
		barra(bot, [0, l * 4, 0.6], [0, l * 52, 0.6], 0.5, C.sol);
		barra(bot, [0, l * 4, 5.6], [0, l * 52, 1.4], 0.42, C.sol);
		for (let i = 0; i < 9; i++) barra(bot, [0, l * (5 + i * 5.2), 0.6], [0, l * (7.6 + i * 5.2), 5.3 - i * 0.46], 0.26, C.sol);
		for (let i = 0; i < 14; i++) {
			const y = l * (3 + i * 3.7);
			poner(bot, new THREE.CylinderGeometry(0.35, 0.5, 1.2, 8).rotateX(Math.PI / 2), mat(C.tinta), 0, y, -0.4);
			const c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7.4, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, -4.4), chorro);
			c.position.set(-0.6, y, 0);
			c.rotation.y = 0.18;
			bot.add(c);
		}
	}
	g.add(bot);
	g.userData.rodar = (d: number, n: number) => {
		rs.forEach((r) => (r.rotation.y = d / 6));
		chorro.opacity = 0.2 + 0.05 * Math.sin(n * 2.1);
		bot.rotation.x = 0.016 * Math.sin(n * 0.22);
	};
	return g;
};

// Rollo de pasto, con la espiral en las tapas.
let tapa: THREE.Material[] | null = null;
const rollo = (r = 9, ancho = 13) => {
	if (!tapa) {
		const [c, x] = lienzo(512, 512);
		x.fillStyle = mezcla(C.sol, C.ladrillo, 0.28);
		x.fillRect(0, 0, 512, 512);
		x.lineWidth = 7;
		for (let i = 0; i < 1500; i++) {
			const a = i * 0.1, q = 4 + i * 0.17;
			x.strokeStyle = [mezcla(C.sol, C.ladrillo, 0.6), mezcla(C.solClaro, C.sol, 0.4), mezcla(C.sol, C.ladrillo, 0.35)][i % 3];
			x.beginPath();
			x.arc(256, 256, q, a, a + 0.13);
			x.stroke();
		}
		const [d, z] = lienzo(512, 256);
		for (let i = 0; i < 2600; i++) {
			z.fillStyle = [mezcla(C.sol, C.ladrillo, 0.45), mezcla(C.solClaro, C.sol, 0.5), mezcla(C.sol, C.ladrillo, 0.25), C.sol][i % 4];
			z.fillRect(az(i, 511) * 512, az(i, 512) * 256, 26 + 50 * az(i, 513), 2.4);
		}
		const lado = new THREE.MeshStandardMaterial({map: textura(d), roughness: 1}), cara = new THREE.MeshStandardMaterial({map: textura(c), roughness: 1});
		tapa = [lado, cara, cara];
	}
	const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, ancho, 48, 1), tapa);
	o.castShadow = o.receiveShadow = true;
	return o;
};
// Enrolladora: cámara redonda, recolector y lanza.
const enrolladora = () => {
	const g = new THREE.Group();
	const p = mat(C.monte, {roughness: 0.4});
	barra(g, [6, 0, 5], [19, 0, 4.4], 0.9, C.tinta);
	poner(g, perfil([[-9, 6], [-5, 3.4], [5, 3.4], [8.4, 7], [8.4, 14], [4, 19.4], [-4.6, 19.4], [-9.4, 15]], 15, 0.5), p);
	for (const l of [-1, 1]) {
		poner(g, new THREE.CylinderGeometry(6.4, 6.4, 0.6, 40), mat(C.sol, {roughness: 0.45}), -0.4, l * 7.9, 11.4);
		poner(g, new THREE.CylinderGeometry(1.5, 1.5, 1.2, 20), mat(C.tinta), -0.4, l * 8.1, 11.4);
		for (let i = 0; i < 5; i++) barra(g, [-0.4, l * 8.3, 11.4], [-0.4 + Math.cos(i * 1.2566) * 5.8, l * 8.3, 11.4 + Math.sin(i * 1.2566) * 5.8], 0.34, C.monte);
	}
	const rec = new THREE.Group();
	rec.position.set(8, 0, 2.8);
	poner(rec, new THREE.CylinderGeometry(1.5, 1.5, 15, 16), mat(C.tinta));
	for (let i = 0; i < 40; i++) {
		const a = i * 2.4;
		poner(rec, new THREE.BoxGeometry(1.6, 0.25, 0.25), mat(C.sol), Math.cos(a) * 2, -7 + (i / 39) * 14, Math.sin(a) * 2).rotation.y = -a;
	}
	g.add(rec);
	const rs = [rueda(g, -1, 9.6, 4, 2.4), rueda(g, -1, -9.6, 4, 2.4)];
	g.userData.rodar = (d: number, t: number) => {
		rs.forEach((r) => (r.rotation.y = d / 4));
		rec.rotation.y = -t * 0.5;
	};
	return g;
};

// Topadora a orugas, con hoja curva y cabina protegida.
const topadora = () => {
	const g = new THREE.Group();
	const p = mat(C.naranja, {roughness: 0.4});
	poner(g, perfil([[1, 6], [14, 6], [15, 8], [14.4, 14.6], [1, 15.6]], 8.6, 0.5), p);
	for (let i = 0; i < 5; i++) caja(g, 1.2, 9, 0.5, 4 + i * 2, 0, 10 + i * 0.05, C.tinta);
	poner(g, perfil([[-11, 6], [1.4, 6], [1.4, 11], [-11, 12]], 12, 0.5), p);
	poner(g, perfil([[-8.6, 11.4], [0.6, 11.4], [-0.4, 21], [-7.6, 21]], 8.6, 0.3), mat(VIDRIO, {roughness: 0.12}));
	for (const x of [-9, 1]) for (const l of [-1, 1]) caja(g, 0.9, 0.9, 10.4, x, l * 4.9, 11.4, C.naranja);
	caja(g, 12.6, 11.6, 1.3, -4, 0, 21.6, C.naranja);
	poner(g, new THREE.CylinderGeometry(0.6, 0.6, 7, 14).rotateX(Math.PI / 2), mat(C.tinta), 9, 2, 18);
	for (const l of [-1, 1]) caja(g, 1, 1.6, 1.2, 1.8, l * 3, 23, C.solClaro);
	// Orugas: eslabones que corren por un óvalo
	const LARGO = 20, R = 4.4, per = 2 * LARGO + 2 * Math.PI * R, N = 38;
	const esl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 5.2, 1), mat(C.tinta, {roughness: 0.55}), N * 2);
	esl.castShadow = esl.receiveShadow = true;
	esl.frustumCulled = false;
	g.add(esl);
	for (const l of [-1, 1]) {
		poner(g, perfil([[-11, 2.4], [11, 2.4], [12, 5], [-12, 5.6]], 3.6, 0.3), mat(HIERRO), 0, l * 8, 0.6);
		for (const x of [-10, -5, 0, 5, 10]) poner(g, new THREE.CylinderGeometry(Math.abs(x) === 10 ? 3.5 : 2, Math.abs(x) === 10 ? 3.5 : 2, 4.2, 22), mat(Math.abs(x) === 10 ? C.sol : HIERRO), x, l * 8, Math.abs(x) === 10 ? 4.9 : 2.9);
		barra(g, [3, l * 7.4, 5.6], [19, l * 9.4, 4.4], 0.9, C.hondo);
		barra(g, [9, l * 4, 11], [18.6, l * 6, 8], 0.55, HIERRO);
	}
	// Hoja curva
	const s = new THREE.Shape();
	s.moveTo(19, 0.6).quadraticCurveTo(15.6, 6.6, 19.6, 13.4).lineTo(20.6, 13).quadraticCurveTo(17.2, 6.6, 20.4, 0.6).closePath();
	poner(g, new THREE.ExtrudeGeometry(s, {depth: 30, bevelEnabled: false, curveSegments: 16}).translate(0, 0, -15).rotateX(Math.PI / 2), mat(C.hondo, {roughness: 0.35, side: THREE.DoubleSide}));
	caja(g, 1.6, 30, 1, 20, 0, 0.3, HIERRO);
	const m = new THREE.Matrix4(), q = new THREE.Quaternion();
	g.userData.rodar = (d: number) => {
		for (let i = 0; i < N * 2; i++) {
			const l = i < N ? 1 : -1;
			let u = ((((i % N) / N) * per - d) % per + per) % per;
			let x: number, z: number, a: number;
			if (u < LARGO) [x, z, a] = [-LARGO / 2 + u, 0.5, 0];
			else if ((u -= LARGO) < Math.PI * R) [x, z, a] = [LARGO / 2 + Math.sin(u / R) * R, R + 0.5 - Math.cos(u / R) * R, -u / R];
			else if ((u -= Math.PI * R) < LARGO) [x, z, a] = [LARGO / 2 - u, 2 * R + 0.5, 0];
			else (u -= LARGO), ([x, z, a] = [-LARGO / 2 - Math.sin(u / R) * R, R + 0.5 + Math.cos(u / R) * R, -u / R]);
			esl.setMatrixAt(i, m.compose(v3(x, l * 8, z), q.setFromAxisAngle(v3(0, 1, 0), a), v3(1, 1, 1)));
		}
		esl.instanceMatrix.needsUpdate = true;
	};
	g.userData.rodar(0);
	return g;
};

// ---- Carteles y globos que miran siempre a cámara ----
const chapa = (texto: string, alto: number, fondoC: string, letra: string, pico = false) => {
	const [c, x] = lienzo(1024, 220);
	x.font = '800 96px Manrope';
	const w = Math.min(1000, x.measureText(texto).width + 96);
	x.fillStyle = fondoC;
	redondo(x, 512 - w / 2, 8, w, 150, 44);
	x.fill();
	if (pico) {
		x.beginPath();
		x.moveTo(482, 150);
		x.lineTo(512, 212);
		x.lineTo(542, 150);
		x.fill();
	}
	x.fillStyle = letra;
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.fillText(texto, 512, 88, 930);
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map: textura(c), alphaTest: 0.5}));
	s.material.color.setScalar(1.25);
	s.center.set(0.5, pico ? 0.04 : 0.5);
	s.userData.talla = (k: number) => s.scale.set(Math.max(0.001, alto * 6.83 * k), Math.max(0.001, alto * 1.467 * k), 1);
	s.userData.talla(1);
	s.renderOrder = 9;
	return s;
};
const rebote = (x: number) => { // entra pasándose un poco
	const k = Math.min(1, Math.max(0, x));
	return k <= 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
};
const pin = (color: string = C.hondo) => {
	const g = new THREE.Group();
	const m = mat(color, {roughness: 0.35, emissive: color, emissiveIntensity: 0.18});
	poner(g, new THREE.SphereGeometry(6, 32, 24), m, 0, 0, 17);
	poner(g, new THREE.ConeGeometry(5.3, 14, 32, 1, true).rotateX(-Math.PI / 2), m, 0, 0, 7.4);
	poner(g, new THREE.SphereGeometry(3, 24, 16), mat(C.blanco), 0, -4.2, 17.6);
	return g;
};
const aro = (g: THREE.Object3D, color: string) => {
	const o = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 80), new THREE.MeshBasicMaterial({color, transparent: true, depthWrite: false, side: THREE.DoubleSide}));
	g.add(o);
	return o;
};

// ---- 1. ¿Sos contratista? ----
const hero = (): Escena => {
	const {escena, lente, dir} = sol(150, [10, 0, 0]);
	escena.add(pasto(TIERRA));
	const t = tractor(C.hondo);
	t.scale.setScalar(2.9);
	en(escena, t, 16, 44, 1, -1.28);
	const c = cosechadora();
	en(escena, c, 128, 150, 2.5, -1.9);
	en(escena, topadora(), -116, 140, 2.5, -1.1);
	const p = persona(C.blanco, C.monte, true);
	en(escena, p, -22, -62, 1.95, 0.12);
	escena.add(claras(copias(mata(9, 7, TRIGO, 0.5), regar(2600, 521, (a, b) => [-420 + a * 840, 210 + b * 200])), 1.5));
	fondo(escena, 460);
	const po = polvo(escena, 14, SENDA, 60);
	return {escena, lente, mover: (n, dur) => {
		const k = n / dur;
		p.userData.saludar(n);
		p.position.z = 0.8 * Math.abs(Math.sin(n * 0.16));
		t.position.z = 0.15 * golpe(n);
		po(n + 40, 50, () => [70, 90, 8], 0.22);
		mirar(lente, mez3([-52, -206, 13], [-34, -172, 16], frena(k)), mez3([2, 0, 32], [-4, 0, 32], k), 34, 0.63, mez(-0.05, 0, frena(k)));
		return manana(dir, {foco: 150, apertura: 3});
	}};
};

// ---- 2. Siembra: la cámara va atrás y los brotes salen a su paso ----
const siembra = (): Escena => {
	const {escena, lente, dir} = sol(210, [0, 0, 0], [-0.4, -0.8, 0.6]);
	escena.add(pasto(TIERRA));
	const g = new THREE.Group();
	const tr = tractor(C.hondo);
	tr.position.x = 20;
	g.add(tr, sembradora());
	g.scale.setScalar(2.5);
	escena.add(g);
	for (let j = 0; j < 31; j++) poner(escena, new THREE.CylinderGeometry(1.7, 1.7, 1800, 3).rotateZ(Math.PI / 2), pasto(mezcla(C.ladrillo, C.arena, 0.24)).material as THREE.Material, 500, -127 + j * 8.5, -0.7);
	const brote = mergeGeometries([0, 1, 2].map((i) => new THREE.ConeGeometry(0.6, 5, 5).translate(0, 2.2, 0).rotateZ(0.6).rotateY(i * 2.1).rotateX(Math.PI / 2)));
	const NX = 62, NY = 9;
	const o = new THREE.InstancedMesh(brote, mat(mezcla(C.monte, C.sol, 0.38)), NX * NY);
	o.castShadow = true;
	o.frustumCulled = false;
	escena.add(o);
	arboleda(escena, Array.from({length: 30}, (_, i) => [900 + az(i, 7) * 90, -560 + i * 38, 3 + az(i, 8)]), 1.2);
	const po = polvo(escena, 18, SENDA, 52);
	const m = new THREE.Matrix4(), q = new THREE.Quaternion();
	return {escena, lente, mover: (t, dur) => {
		const X = (n: number) => n * 2.1;
		const x = X(t), k = t / dur;
		g.position.set(x, 0, 0.25 * golpe(t));
		tr.userData.rodar((x / 2.5) * 1);
		for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
			const bx = -190 + i * 5;
			const u = (x - 12 - bx) / 30;
			const e = Math.max(0.001, rebote(u) * (0.85 + 0.35 * az(i * 9 + j, 3))) * 1.7;
			o.setMatrixAt(i * NY + j, m.compose(v3(bx + az(i, j) * 1.4, -34 + j * 8.5, 0), q, v3(e, e, e)));
		}
		o.instanceMatrix.needsUpdate = true;
		po(t + 30, 46, (n) => [X(n - 30) + 10, 30, 5], 0.2);
		mirar(lente, v3(x - mez(118, 150, k), mez(-78, -40, k), mez(30, 62, suave(k))), v3(x + 20, 0, 18), 32, 0.61, mez(0.06, -0.02, k));
		return manana(dir, {foco: 150, apertura: 3});
	}};
};

// ---- 3. Fumigación ----
const fumigacion = (): Escena => {
	const {escena, lente, dir} = sol(210, [0, 0, 0], [0.55, -0.5, 0.6]);
	escena.add(pasto(mezcla(C.ladrillo, C.arena, 0.3)));
	const p = pulverizadora();
	p.scale.setScalar(2.5);
	escena.add(p);
	const d = enFilas(-330, 190, -210, 260, 9, 15, 1.5, 531).filter(([, y]) => Math.abs(Math.abs(y) - 24) > 5);
	escena.add(claras(copias(mata(13, 7, SOJA, 1.1), d), 1.6));
	fondo(escena, 470);
	const po = polvo(escena, 20, C.blanco, 46);
	return {escena, lente, mover: (t, dur) => {
		const X = (n: number) => -46 + n * 2;
		const x = X(t), k = t / dur;
		p.position.set(x, 0, 0.3 * golpe(t));
		p.userData.rodar(x / 2.5, t);
		po(t + 40, 34, (n) => [X(n - 40) - 60, (az(Math.round(n * 9), 3) - 0.5) * 210, 6], 0.15);
		mirar(lente, v3(x + mez(150, 118, k), mez(-150, -176, k), mez(20, 44, suave(k))), v3(x - 12, 0, 28), 32, 0.61, mez(-0.05, 0.02, k));
		return manana(dir, {foco: 200, apertura: 3});
	}};
};

// ---- 4. Cosecha: la máquina viene de frente y se come el trigo ----
const cosecha = (): Escena => {
	const {escena, lente, dir} = sol(200, [0, 0, 0], [0.6, -0.55, 0.55]);
	escena.add(pasto(RASTROJO));
	const c = cosechadora();
	c.scale.setScalar(2.7);
	escena.add(c);
	const todo = regar(6400, 541, (a, b) => [-60 + a * 330, -150 + b * 400], 1.3);
	const franja = todo.filter(([, y]) => Math.abs(y) < 47), resto = todo.filter(([, y]) => Math.abs(y) >= 47);
	const geo = mata(9, 10, TRIGO, 0.5);
	const o = claras(copias(geo, franja), 1.5);
	escena.add(o, claras(copias(geo, resto), 1.5));
	fondo(escena, 480);
	arboleda(escena, Array.from({length: 24}, (_, i) => [-620 - az(i, 7) * 60, -420 + i * 40, 2.6 + az(i, 8)]));
	const po = polvo(escena, 20, mezcla(C.solClaro, C.arena, 0.4), 60);
	return {escena, lente, mover: (t, dur) => {
		const X = (n: number) => -66 + n * 1.5;
		const x = X(t), k = t / dur;
		c.position.set(x, 0, 0.35 * golpe(t));
		c.userData.rodar(x / 2.7, t * 2);
		franja.forEach(([a], i) => a < x + 64 && o.setMatrixAt(i, nada));
		o.instanceMatrix.needsUpdate = true;
		po(t + 40, 40, (n) => [X(n - 40) - 50, 4, 20], 0.32);
		mirar(lente, mez3([190, -92, 24], [168, -66, 30], k), v3(x + 20, 0, 32), 32, 0.61, mez(0.05, -0.01, k));
		return manana(dir, {foco: 190, apertura: 4});
	}};
};

// ---- 5. Enrollado ----
const enrollado = (): Escena => {
	const {escena, lente, dir} = sol(230, [0, 10, 0], [-0.55, -0.6, 0.6]);
	escena.add(pasto(mezcla(C.sol, C.monte, 0.28)));
	const g = new THREE.Group();
	const tr = tractor(C.hondo), e = enrolladora();
	tr.position.x = 30;
	g.add(tr, e);
	g.scale.setScalar(2.4);
	escena.add(g);
	for (const [x, y, r] of [[-150, 130, 0.4], [-40, 210, 1], [90, 170, -0.3], [190, 250, 0.6], [-240, 240, 1.2], [20, 320, 0], [-120, 330, 0.5]]) {
		const o = rollo(21, 30);
		o.position.set(x, y, 21);
		o.rotation.z = r;
		escena.add(o);
	}
	const r = rollo(21, 30);
	r.rotation.order = 'ZYX';
	escena.add(r);
	escena.add(claras(copias(mata(7, 3.4, [C.sol, mezcla(C.sol, C.monte, 0.3), TRIGO[0]], 0.8), regar(2600, 551, (a, b) => [-300 + a * 600, -170 + b * 420])), 1.5));
	fondo(escena, 470);
	const po = polvo(escena, 14, mezcla(C.solClaro, C.sol, 0.3), 40);
	return {escena, lente, mover: (t, dur) => {
		const X = (n: number) => -6 + n * 1.5;
		const x = X(t), k = t / dur;
		g.position.set(x, 24, 0.25 * golpe(t));
		tr.userData.rodar(x / 2.4);
		e.userData.rodar(x / 2.4, t);
		const q = frena((t - 3) / 30); // el rollo sale por atrás y rueda
		const rx = mez(-22, -78, q);
		r.visible = t > 2;
		r.position.set(rx, 22, 21 + 14 * Math.max(0, 1 - q * 3.4));
		r.rotation.set(0, (rx + 22) / 21, 0);
		po(t + 30, 36, (n) => [X(n - 30) - 20, 20, 8], 0.24);
		mirar(lente, mez3([-178, -152, 26], [-140, -178, 42], k), mez3([-16, 10, 24], [-4, 10, 24], k), 32, 0.61, mez(-0.05, 0.01, k));
		return manana(dir, {foco: 190, apertura: 3});
	}};
};

// ---- 6. Desmonte ----
const desmonte = (): Escena => {
	const {escena, lente, dir} = sol(170, [0, 0, 0], [0.5, -0.62, 0.6]);
	escena.add(pasto(mezcla(C.ladrillo, C.arena, 0.28)));
	const d = topadora();
	d.scale.setScalar(3);
	escena.add(d);
	const pila = new THREE.Group();
	for (let i = 0; i < 15; i++) {
		const z = 5 + 7 * Math.floor(i / 6), y = -42 + (i % 6) * 15 + z;
		const a = az(i, 561) * 0.9 - 0.45, w = 17 + az(i, 562) * 12;
		barra(pila, [8 + Math.sin(a) * -w + (i % 3) * 6, y - w, z], [8 + Math.sin(a) * w + (i % 3) * 6, y + w, z + 5 * az(i, 563)], 2.4 + 1.6 * az(i, 564), mezcla(C.ladrillo, C.tinta, 0.35 + 0.2 * az(i, 565)));
	}
	pila.add(claras(copias(mata(14, 15, YUYO, 1.3), regar(70, 566, (a, b) => [-6 + a * 34, -48 + b * 96], 1.3)), 1.7));
	escena.add(pila);
	escena.add(claras(copias(mata(12, 13, YUYO, 1), regar(420, 567, (a, b) => {
		const x = -260 + a * 620, y = -60 + b * 300;
		return Math.abs(y) < 58 && x < 120 ? null : [x, y];
	}, 1.1)), 1.7));
	arboleda(escena, [[-170, 150, 2.1], [-90, 190, 2.5], [0, 170, 2.2], [90, 200, 2.6], [180, 170, 2.3], [-260, 210, 2.6], [250, 240, 2.7], [40, 260, 2.8]], 1.3, 1700);
	const po = polvo(escena, 22, mezcla(C.solClaro, C.ladrillo, 0.25), 60);
	return {escena, lente, mover: (t, dur) => {
		const X = (n: number) => -46 + n * 1;
		const x = X(t), k = t / dur;
		d.position.set(x, 0, 0.5 * golpe(t));
		d.rotation.y = -0.012 * Math.sin(t * 0.5);
		d.userData.rodar(x / 3);
		pila.position.set(x + 62, 0, 0);
		pila.rotation.y = 0.03 * Math.sin(t * 0.6);
		po(t + 40, 40, (n) => [X(n - 40) + 40 - 90 * az(Math.round(n * 7), 2), 30 * (az(Math.round(n * 7), 4) - 0.5), 6], 0.3);
		mirar(lente, v3(x + mez(176, 150, k), mez(-150, -172, k), mez(22, 34, k) + 0.25 * golpe(t, 1.4)), v3(x + 18, 0, 30), 32, 0.61, mez(0.05, -0.01, k));
		return manana(dir, {foco: 210, apertura: 3});
	}};
};

// ---- 7. Por recomendación: el dato pasa de uno a otro ----
const recomienda = (): Escena => {
	const {escena, lente, dir} = sol(150, [0, 0, 0]);
	escena.add(pasto(VERDE));
	const gente = ([[-46, 6, C.monte, C.sol, 0.5], [-16, -4, C.blanco, C.ladrillo, 0.25], [16, -4, C.naranja, C.monte, -0.25], [46, 6, C.sol, C.hondo, -0.5]] as const).map(([x, y, a, b, r]) => {
		const p = persona(a, b, true);
		en(escena, p, x, y, 2.15, r);
		return p;
	});
	const dichos = ['¿Conocés a alguien?', 'Llamalo a él', 'Trabaja bien', 'Pasame el número'].map((d, i) => {
		const s = chapa(d, 8, i % 2 ? C.blanco : C.tinta, i % 2 ? C.tinta : C.blanco, true);
		s.position.set([-33, -14, 25, 31][i], -8, [57, 43, 57, 43][i]);
		escena.add(s);
		return s;
	});
	const ca = camioneta(C.blanco);
	en(escena, ca, 20, 90, 2.5, 0.1);
	alambrado(escena, [[-260, 130], [260, 130]], 22);
	escena.add(claras(copias(mata(9, 9, TRIGO, 0.5), regar(2400, 571, (a, b) => [-380 + a * 760, 145 + b * 200])), 1.5));
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(420, 572, (a, b) => [-150 + a * 300, -70 + b * 150])), 1.4));
	fondo(escena);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		gente.forEach((p, i) => {
			const h = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 4 - i * 13) / 14))));
			p.position.z = 5 * h;
			(p.userData.brazo as THREE.Object3D).rotation.y = mez(2.6, 0.5, Math.min(1, Math.max(0, (t - 4 - i * 13) / 8)));
		});
		dichos.forEach((s, i) => s.userData.talla(rebote((t - 5 - i * 13) / 9)));
		mirar(lente, mez3([-40, -214, 30], [22, -216, 34], suave(k)), v3(0, 0, 34), 34, 0.66, mez(-0.03, 0.02, k));
		return manana(dir, {foco: 216, apertura: 4});
	}};
};

// ---- 8. En temporada el teléfono no para ----
const suena = (): Escena => {
	const {escena, lente, dir} = sol(190, [0, 20, 0], [-0.6, -0.55, 0.6]);
	escena.add(pasto(RASTROJO));
	const g = new THREE.Group();
	parada(g, 44, 84, 7, 5, 0, 0, C.tinta);
	const [c, x] = lienzo(800, 1560);
	x.fillStyle = C.monte;
	redondo(x, 0, 0, 800, 1560, 90);
	x.fill();
	x.textAlign = 'center';
	x.fillStyle = C.solClaro;
	x.font = '700 62px Inter';
	x.fillText('Llamada entrante', 400, 210);
	x.fillStyle = C.blanco;
	x.beginPath();
	x.arc(400, 560, 190, 0, 7);
	x.fill();
	x.fillStyle = C.hondo;
	x.beginPath();
	x.arc(400, 505, 72, 0, 7);
	x.fill();
	x.beginPath();
	x.arc(400, 712, 124, Math.PI, 0);
	x.fill();
	x.fillStyle = C.blanco;
	x.font = '800 112px Manrope';
	x.fillText('Productor', 400, 910);
	for (const [a, col, giro] of [[220, C.ladrillo, 2.35], [580, C.naranja, 0]] as const) {
		x.fillStyle = col;
		x.beginPath();
		x.arc(a, 1290, 112, 0, 7);
		x.fill();
		x.save(); // tubo del teléfono
		x.translate(a, 1290);
		x.rotate(giro);
		x.strokeStyle = C.blanco;
		x.lineWidth = 30;
		x.lineCap = 'round';
		x.beginPath();
		x.arc(44, -44, 92, 1.85, 2.86);
		x.stroke();
		x.lineWidth = 42;
		for (const w of [1.85, 2.86]) {
			x.beginPath();
			x.moveTo(44 + Math.cos(w) * 92, -44 + Math.sin(w) * 92);
			x.lineTo(44 + Math.cos(w) * 72, -44 + Math.sin(w) * 72);
			x.stroke();
		}
		x.restore();
	}
	const map = textura(c);
	const pan = new THREE.Mesh(new THREE.PlaneGeometry(40, 78).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map, roughness: 0.5, transparent: true, alphaTest: 0.5, emissive: C.blanco, emissiveMap: map, emissiveIntensity: 0.22}));
	pan.position.set(0, -2.7, 42);
	g.add(pan);
	escena.add(g);
	const avisos = ['Necesito cosechar', '¿Estás libre?', '¿Venís el lunes?', 'Llamada perdida', '¿Cuándo podés?', 'Llamada perdida'].map((d, i) => {
		const s = chapa(d, 7.8, [C.blanco, C.sol, C.blanco, C.hondo][i % 4], [C.tinta, C.tinta, C.tinta, C.blanco][i % 4]);
		escena.add(s);
		return {s, a: [-15, 17, -17, 15, -16, 15][i], z: [74, 62, 48, 35, 22, 9][i]};
	});
	const co = cosechadora();
	co.scale.setScalar(2.4);
	escena.add(co);
	escena.add(claras(copias(mata(9, 9, TRIGO, 0.5), regar(4200, 581, (a, b) => [-340 + a * 680, 60 + b * 260])), 1.5));
	fondo(escena);
	const po = polvo(escena, 16, mezcla(C.solClaro, C.arena, 0.4), 50);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const ri = (t % 26) < 17 ? 1 : 0.1; // suena, para, suena
		g.rotation.y = 0.045 * ri * Math.sin(t * 2.5);
		g.position.set(0.7 * ri * Math.sin(t * 3.1), 0, 1 + 0.9 * ri * Math.abs(Math.sin(t * 2.2)));
		avisos.forEach(({s, a, z}, i) => {
			s.userData.talla(rebote((t - 6 - i * 9) / 8));
			s.position.set(a, -9 - (i % 2), z + 0.8 * Math.sin(t * 0.14 + i * 2));
		});
		const X = (n: number) => -120 + n * 1.2;
		co.position.set(X(t), 130, 0);
		co.userData.rodar(X(t) / 2.4, t * 1.5);
		po(t + 40, 40, (n) => [X(n - 40) - 40, 134, 16], 0.3);
		mirar(lente, mez3([-50, -186, 34], [26, -168, 44], suave(k)), v3(0, 0, 45), 34, 0.66, mez(0.05, -0.03, k));
		return manana(dir, {foco: 178, apertura: 7});
	}};
};

// ---- 9. Productores nuevos ----
const nuevos = (): Escena => {
	const {escena, lente, dir} = sol(170, [0, 20, 0]);
	escena.add(pasto(VERDE));
	alambrado(escena, [[-260, 20], [-54, 20]], 24);
	alambrado(escena, [[54, 20], [260, 20]], 24);
	for (const l of [-1, 1]) caja(escena, 5, 5, 62, l * 52, 20, 0, mezcla(C.ladrillo, C.tinta, 0.15));
	caja(escena, 120, 6, 5, 0, 20, 60, mezcla(C.ladrillo, C.tinta, 0.15));
	const c = new THREE.Group();
	caja(c, 84, 2.4, 19, 0, 0, 0, C.hondo);
	const l = cartel('CAMPO NUEVO', 80, 16, C.hondo, C.blanco);
	l.position.set(0, -1.5, 9.5);
	c.add(l);
	c.position.set(0, 15, 62);
	escena.add(c);
	const via = new THREE.Mesh(new THREE.PlaneGeometry(64, 1600), pasto(SENDA).material as THREE.Material);
	via.position.set(0, 600, 0.3);
	via.receiveShadow = true;
	escena.add(via);
	const a = persona(C.naranja, C.monte, true), b = persona(C.blanco, C.hondo, true);
	en(escena, a, -14, -34, 2.3, 0.12);
	en(escena, b, 17, -28, 2.15, -0.15);
	escena.add(claras(copias(mata(13, 7, SOJA, 1.1), enFilas(-420, 420, 50, 330, 12, 17, 1.4, 591).filter(([x]) => Math.abs(x) > 38)), 1.6));
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(520, 592, (p, q) => {
		const x = -190 + p * 380;
		return Math.abs(x) < 34 ? null : [x, -90 + q * 100];
	})), 1.4));
	en(escena, casa(C.blanco, C.hondo), 84, 260, 2.6, -0.3);
	const mo = molino();
	en(escena, mo, -100, 250, 2.6);
	fondo(escena);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		a.userData.saludar(t);
		b.userData.saludar(t + 7);
		a.position.z = 3 * Math.abs(Math.sin(t * 0.15));
		b.position.z = 3 * Math.abs(Math.sin(t * 0.15 + 1));
		mo.userData.girar(t * 1.5);
		mirar(lente, mez3([-40, -250, 20], [18, -196, 30], frena(k)), v3(0, 0, 40), 32, 0.67, mez(-0.03, 0.01, k));
		return manana(dir, {foco: 190, apertura: 4});
	}};
};

// ---- 10. ...o de otro pueblo ----
const otro = (): Escena => {
	const {escena, lente, dir} = sol(200, [0, 0, 0], [-0.5, -0.66, 0.62]);
	escena.add(pasto(VERDE));
	const via = new THREE.Mesh(new THREE.PlaneGeometry(3000, 84), mat(mezcla(C.gris, C.tinta, 0.1)));
	via.position.set(0, 0, 0.3);
	via.receiveShadow = true;
	escena.add(via);
	for (let i = -30; i < 30; i++) caja(escena, 22, 2.4, 0.3, i * 44, 0, 0.3, C.sol);
	for (const l of [-1, 1]) caja(escena, 3000, 2, 0.3, 0, l * 37, 0.3, C.blanco);
	// Poste con flechas a los pueblos
	const g = new THREE.Group();
	barra(g, [0, 0, 0], [0, 0, 92], 1.7, HIERRO);
	([['Charata', 82, 1, 0.1], ['Villa Ángela', 65, -1, -0.12], ['Santa Sylvina', 48, 1, 0.16]] as const).forEach(([n, z, s, r]) => {
		const f = new THREE.Group();
		poner(f, perfil(s > 0 ? [[-25, -7], [24, -7], [32, 0], [24, 7], [-25, 7]] : [[25, -7], [-24, -7], [-32, 0], [-24, 7], [25, 7]], 1.8, 0.3), mat(C.monte, {roughness: 0.5}));
		const l = cartel(n, 46, 11, C.monte, C.blanco);
		l.position.set(-s * 0.5, -1.3, 0);
		f.add(l);
		f.position.set(s * 6, -2.4, z);
		f.rotation.z = r;
		g.add(f);
	});
	g.position.set(-20, 62, 0);
	escena.add(g);
	const ca = camioneta(C.hondo);
	ca.scale.setScalar(2.6);
	escena.add(ca);
	escena.add(claras(copias(mata(9, 9, TRIGO, 0.5), regar(3000, 601, (a, b) => [-400 + a * 800, 78 + b * 230])), 1.5));
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(300, 602, (a, b) => [-200 + a * 400, 46 + b * 30])), 1.4));
	fondo(escena);
	const po = polvo(escena, 12, SENDA, 30);
	return {escena, lente, mover: (t, dur) => {
		const X = (n: number) => -96 + 124 * frena((n + 4) / 34);
		const x = X(t), k = t / dur;
		ca.position.set(x, 8, 0.4);
		ca.rotation.y = 0.05 * Math.sin(Math.min(1, Math.max(0, (t - 14) / 20)) * Math.PI);
		po(t + 20, 26, (n) => [X(n - 20) - 36, 8, 4], 0.25);
		mirar(lente, mez3([-36, -214, 20], [-14, -196, 30], k), v3(-8, 30, 44), 30, 0.67, mez(0.04, 0, k));
		return manana(dir, {foco: 258, apertura: 2});
	}};
};

// ---- 11. No saben a quién llamar ----
const nosabe = (): Escena => {
	const {escena, lente, dir} = sol(140, [0, 0, 0]);
	escena.add(pasto(RASTROJO));
	const p = persona(C.naranja, C.monte, true);
	en(escena, p, 0, 0, 3.1, 0.1);
	const br = p.userData.brazo as THREE.Object3D;
	const qs = Array.from({length: 7}, (_, i) => {
		const s = chapa('?', 1, [C.tinta, C.hondo, C.blanco][i % 3], [C.sol, C.blanco, C.hondo][i % 3]);
		escena.add(s);
		return s;
	});
	escena.add(claras(copias(mata(9, 11, TRIGO, 0.5), regar(5200, 611, (a, b) => [-320 + a * 640, 26 + b * 260], 1.2)), 1.5));
	fondo(escena);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		br.rotation.set(0.16, -0.27 + 0.06 * Math.sin(t * 0.55), 0);
		p.rotation.z = 0.1 + 0.42 * Math.sin(t * 0.13);
		qs.forEach((s, i) => {
			const a = (i / 7) * 6.283 + t * 0.035;
			s.position.set(Math.cos(a) * 38, Math.sin(a) * 24, 58 + 5 * Math.sin(t * 0.12 + i) + (i % 2) * 11);
			s.userData.talla(rebote((t - 2 - i * 4) / 9) * (15 + 5 * (i % 3)));
		});
		const a = mez(-0.25, 0.22, suave(k));
		mirar(lente, v3(Math.sin(a) * 178, -Math.cos(a) * 178, mez(26, 38, k)), v3(0, 0, 37), 32, 0.66, mez(0.04, -0.03, k));
		return manana(dir, {foco: 178, apertura: 6});
	}};
};

// ---- 12 a 15. Tu página: servicio, zona y máquinas ----
export const PAGINA = {servicio: 82, zona: 134, maquinas: 188};
const placaTex = (w: number, h: number, dib: (x: CanvasRenderingContext2D, W: number, H: number) => void) => {
	const W = 1160, H = Math.round((W * h) / w);
	const [c, x] = lienzo(W, H);
	dib(x, W, H);
	const map = textura(c);
	const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map, roughness: 0.7, transparent: true, alphaTest: 0.5, emissive: C.blanco, emissiveMap: map, emissiveIntensity: 0.14}));
	o.receiveShadow = true;
	return o;
};
const pagina = (): Escena => {
	const {escena, lente, dir} = sol(190, [0, 0, 40], [-0.5, -0.74, 0.55]);
	escena.add(pasto(VERDE));
	const g = new THREE.Group();
	parada(g, 66, 126, 8, 5, 0, 0, C.tinta);
	parada(g, 61, 121, 6, 0.4, -2.6, 2.5, mezcla(C.arena, C.solClaro, 0.25));
	const titulo = (x: CanvasRenderingContext2D, W: number, H: number, t: string) => {
		x.fillStyle = C.blanco;
		redondo(x, 0, 0, W, H, 50);
		x.fill();
		x.fillStyle = C.ladrillo;
		x.font = '700 52px Inter';
		x.fillText(t, 50, 86);
	};
	const cab = placaTex(57, 25, (x, W, H) => {
		x.fillStyle = C.hondo;
		redondo(x, 0, 0, W, H, 50);
		x.fill();
		x.fillStyle = C.blanco;
		x.beginPath();
		x.arc(210, H / 2, 142, 0, 7);
		x.fill();
		x.fillStyle = C.monte; // gorra y cara
		x.beginPath();
		x.arc(210, H / 2 - 24, 74, Math.PI, 0);
		x.fill();
		x.fillStyle = mezcla(C.ladrillo, C.solClaro, 0.5);
		x.beginPath();
		x.arc(210, H / 2 - 20, 66, 0, Math.PI);
		x.fill();
		x.fillStyle = C.naranja;
		x.beginPath();
		x.arc(210, H / 2 + 128, 82, Math.PI * 1.06, -0.06 * Math.PI);
		x.fill();
		x.fillStyle = C.blanco;
		x.font = '800 130px Manrope';
		x.fillText('Tu nombre', 400, H / 2 + 8);
		x.font = '700 58px Inter';
		x.fillStyle = C.solClaro;
		x.fillText('Contratista rural', 404, H / 2 + 104);
	});
	const s1 = placaTex(57, 29, (x, W, H) => titulo(x, W, H, 'SERVICIO'));
	const s2 = placaTex(57, 29, (x, W, H) => {
		titulo(x, W, H, 'ZONA');
		x.fillStyle = mezcla(C.monte, C.solClaro, 0.72);
		redondo(x, 40, 120, W - 80, H - 160, 34);
		x.fill();
		x.save();
		x.clip();
		x.strokeStyle = C.blanco;
		x.lineWidth = 16;
		for (const r of [[100, 560, 430, 330, 700, 260, 1120, 400], [330, 90, 430, 330, 520, 600], [700, 260, 860, 110], [700, 260, 790, 600]]) {
			x.beginPath();
			x.moveTo(r[0], r[1]);
			for (let i = 2; i < r.length; i += 2) x.lineTo(r[i], r[i + 1]);
			x.stroke();
		}
		x.restore();
	});
	const s3 = placaTex(57, 29, (x, W, H) => {
		titulo(x, W, H, 'MÁQUINAS');
		for (let i = 0; i < 3; i++) {
			x.fillStyle = mezcla(C.solClaro, C.arena, 0.35);
			redondo(x, 40 + i * 367, 120, 346, H - 160, 34);
			x.fill();
		}
	});
	[[cab, 97.5], [s1, 67], [s2, 36.5], [s3, 6]].forEach(([o, z], i) => {
		const m = o as THREE.Mesh;
		m.position.set(0, -3.1, (z as number) + (i ? 14.5 : 12.5));
		g.add(m);
	});
	// Servicios: fichas que salen del teléfono
	const fichas = ['Siembra', 'Fumigación', 'Cosecha', 'Enrollado', 'Desmonte'].map((n, i) => {
		const f = new THREE.Group();
		const w = [15.4, 19.6, 16.4, 18.6, 18.6][i];
		parada(f, w, 7.4, 3.6, 2.2, 0, -3.7, i % 2 ? C.monte : C.hondo);
		const l = cartel(n, w - 3, 4.2, i % 2 ? C.monte : C.hondo, C.blanco);
		l.position.set(0, -1.25, 0);
		f.add(l);
		f.position.set([-19, -0.6, 18.3, -17.4, 2.2][i], -5, i < 3 ? 83.4 : 73.6);
		g.add(f);
		return f;
	});
	// Zona: pines en relieve
	const pines = ([['Charata', -19.5, 45], ['Villa Ángela', 15, 50], ['Du Graty', 1.5, 41]] as const).map(([n, x, z], i) => {
		const p = new THREE.Group();
		const q = pin([C.hondo, C.naranja, C.monte][i]);
		q.scale.setScalar(0.42);
		q.rotation.x = 0.12;
		p.add(q);
		const s = chapa(n, 2.9, C.tinta, C.blanco);
		s.position.set(0, -6, -2.1);
		p.add(s);
		p.position.set(x, -5.4, z);
		g.add(p);
		return {p, s};
	});
	// Máquinas: salen de su casillero
	const maq = [tractor(C.hondo), cosechadora(), topadora()].map((m, i) => {
		const q = new THREE.Group();
		m.position.x = [-2, -3, -4][i];
		q.add(m);
		q.rotation.z = -0.75;
		q.position.set(-18.6 + i * 18, -9, 10.4);
		caja(g, 16.6, 10, 1, -18.6 + i * 18, -8, 9, C.naranja);
		g.add(q);
		return q;
	});
	escena.add(g);
	const p = persona(C.blanco, C.monte, true);
	en(escena, p, 52, -22, 2.5, -0.2);
	en(escena, cosechadora(), -120, 190, 2.5, -0.4);
	escena.add(claras(copias(mata(13, 7, SOJA, 1.1), enFilas(-420, 420, 50, 330, 12, 17, 1.4, 621)), 1.6));
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(760, 622, (a, b) => [-180 + a * 360, -130 + b * 170])), 1.4));
	fondo(escena);
	const POSES: {f: number; p: V3; a: V3; cy: number; mm: number; r: number}[] = [
		{f: 0, p: [-96, -268, 44], a: [6, 0, 58], cy: 0.66, mm: 32, r: -0.03},
		{f: PAGINA.servicio - 4, p: [-34, -122, 88], a: [0, 0, 80], cy: 0.62, mm: 35, r: 0.04},
		{f: PAGINA.zona - 4, p: [36, -122, 62], a: [0, 0, 49], cy: 0.62, mm: 35, r: -0.04},
		{f: PAGINA.maquinas - 4, p: [-32, -124, 40], a: [0, 0, 18], cy: 0.62, mm: 35, r: 0.03},
	];
	return {escena, lente, mover: (t) => {
		const sube = frena(t / 22);
		g.position.z = mez(-128, 1, sube);
		g.rotation.z = (1 - sube) * 1.1;
		p.userData.saludar(t);
		p.position.z = 3 * Math.abs(Math.sin(t * 0.15));
		fichas.forEach((f, i) => f.scale.setScalar(Math.max(0.001, rebote((t - PAGINA.servicio - i * 7) / 9))));
		pines.forEach(({p: q, s}, i) => {
			const v = frena((t - PAGINA.zona - 4 - i * 8) / 9);
			q.visible = v > 0;
			q.position.y = -5.4 - 26 * (1 - v);
			s.userData.talla(rebote((t - PAGINA.zona - 10 - i * 8) / 8));
		});
		maq.forEach((q, i) => {
			q.scale.setScalar(Math.max(0.001, 0.47 * rebote((t - PAGINA.maquinas - 2 - i * 8) / 10)));
			q.rotation.z = -0.75 + 0.35 * Math.sin(t * 0.06 + i);
		});
		const i = POSES.findLastIndex((o) => t >= o.f);
		const b = POSES[i], a = POSES[Math.max(0, i - 1)];
		const u = i ? suave((t - b.f) / 15) : 1;
		const der = (t - b.f) * 0.14; // deriva para que nunca quede quieta
		mirar(lente, mez3(a.p, b.p, u).add(v3((i % 2 ? 1 : -1) * der * (i ? 1 : -3), i ? 0 : der * 3, 0)), mez3(a.a, b.a, u), mez(a.mm, b.mm, u), mez(a.cy, b.cy, u), mez(a.r, b.r, u));
		return manana(dir, {foco: mez(i > 1 ? 120 : 270, i ? 122 : 270, u), apertura: 4});
	}};
};

// ---- 16. Para que te encuentre el que te necesita ----
const encuentre = (): Escena => {
	const {escena, lente, dir} = sol(330, [0, 60, 0]);
	escena.add(campo());
	escena.add(claras(copias(arbolMonte(420, 3, 2.1), cortinas(5)), 1.8));
	const suelo = new THREE.Mesh(new THREE.PlaneGeometry(L - CAM, L - CAM), pasto(RASTROJO).material as THREE.Material);
	suelo.position.z = 0.4;
	suelo.receiveShadow = true;
	escena.add(suelo);
	const c = cosechadora();
	en(escena, c, 30, 60, 2.6, -2.3);
	const con = persona(C.blanco, C.monte, true);
	en(escena, con, -28, 26, 2.3, 0.2);
	const pi = pin(C.hondo);
	escena.add(pi);
	const ondas = [0, 1, 2].map(() => aro(escena, C.hondo));
	ondas.forEach((o) => (o.position.z = 1.4));
	const pr = persona(C.naranja, C.ladrillo);
	en(escena, pr, -66, -146, 2.3, 2.75);
	const ca = camioneta(C.blanco);
	en(escena, ca, 60, -120, 2.4, 2.1);
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur);
		con.userData.saludar(t);
		pr.userData.saludar(t + 5);
		pr.position.z = 4 * Math.abs(Math.sin(t * 0.17)) * (t > 24 ? 1 : 0);
		const cae = Math.min(1, Math.max(0, (t - 5) / 13));
		const bo = t > 18 ? 9 * Math.exp(-(t - 18) * 0.13) * Math.abs(Math.sin((t - 18) * 0.34)) : 0;
		pi.position.set(20, 60, 78 + 230 * (1 - cae * cae) + bo);
		pi.scale.setScalar(2.5);
		pi.rotation.z = t * 0.03;
		ondas.forEach((o, i) => {
			const u = Math.max(0, ((t - 18 + i * 14) % 42) / 42);
			o.visible = t > 18;
			o.position.set(10, 50, 1.4);
			o.scale.setScalar(20 + u * 190);
			(o.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - u);
		});
		mirar(lente, mez3([-190, -470, 300], [-70, -330, 110], k), mez3([0, 20, 20], [0, 0, 52], k), 32, 0.66, mez(-0.06, 0.01, k));
		return manana(dir, {foco: mez(560, 370, k), apertura: 2});
	}};
};

// ---- 17. Y si sos productor ----
const productor = (): Escena => {
	const {escena, lente, dir} = sol(150, [0, 0, 0], [0.5, -0.66, 0.6]);
	escena.add(pasto(VERDE));
	const p = persona(C.naranja, C.ladrillo, true);
	en(escena, p, 0, 0, 2.9, -0.1);
	const o = claras(copias(mata(9, 11, TRIGO, 0.5), regar(4600, 631, (a, b) => {
		const x = -260 + a * 520, y = -70 + b * 330;
		return Math.hypot(x, y) < 24 || (Math.abs(x + y * 0.1) < 20 && y < 0) ? null : [x, y];
	}, 1.15)), 1.5);
	escena.add(o);
	en(escena, camioneta(C.hondo), 70, 170, 2.6, 0.4);
	fondo(escena);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		p.userData.saludar(t);
		p.position.z = 3 * Math.abs(Math.sin(t * 0.16));
		mirar(lente, mez3([54, -180, 24], [14, -152, 34], frena(k)), v3(0, 0, 32), 32, 0.67, mez(0.05, 0, k));
		return manana(dir, {foco: 160, apertura: 6});
	}};
};

// ---- 18. Buscás por pueblo ----
const ZONA_P: [string, number, number, number, number][] = [ // nombre, lng, lat, corrimiento del rótulo
	['Las Breñas', -61.0817, -27.0897, 27, 2], ['Charata', -61.1872, -27.2141, -26, 11], ['General Pinedo', -61.2838, -27.3263, 6, -14], ['Villa Ángela', -60.7165, -27.5738, 0, -14], ['Coronel Du Graty', -60.909, -27.682, 10, -14], ['Santa Sylvina', -61.1352, -27.8321, 0, 15], ['Hermoso Campo', -61.3442, -27.6083, 6, 15],
];
const buscar = async (): Promise<Escena> => {
	const {escena, lente, dir} = await mapaDia(230, [-20, -10, 0]);
	const ps = ZONA_P.map(([n, a, b, dx, dy]) => {
		const g = new THREE.Group();
		g.position.set(...enMapa(a, b), 8);
		for (let i = 0; i < 6; i++) en(g, casa([C.blanco, C.solClaro][i % 2], [C.hondo, C.ladrillo, C.naranja][i % 3]), Math.cos(i * 1.047) * 7, Math.sin(i * 1.047) * 6, 0.2, i * 1.047 + 1.57);
		const r = chapa(n, 10, C.blanco, C.tinta);
		r.position.set(dx, dy, 6);
		const p = pin(C.hondo);
		g.add(r, p);
		escena.add(g);
		return {g, r, p, elegido: n === 'Villa Ángela'};
	});
	const an = [0, 1].map(() => aro(escena, C.hondo));
	const [vx, vy] = enMapa(-60.7165, -27.5738);
	return {escena, lente, mover: (t, dur) => {
		const k = suave((t - 4) / (dur - 6));
		ps.forEach(({r, p, elegido}, i) => {
			const v = Math.min(1, Math.max(0, (t - 1 - i * 2) / 9));
			r.userData.talla(rebote(v));
			p.scale.setScalar(Math.max(0.001, 0.85 * rebote(v) * (elegido ? 1 + 0.5 * suave((t - 22) / 9) : 1)));
			p.position.z = 60 * (1 - frena(v));
		});
		an.forEach((o, i) => {
			const u = ((t + i * 12) % 24) / 24;
			o.visible = t > 20;
			o.position.set(vx, vy, 9);
			o.scale.setScalar(6 + 34 * u);
			(o.material as THREE.MeshBasicMaterial).opacity = 1 - u;
		});
		mirar(lente, mez3([-70, -250, 380], [-14, -214, 290], k), mez3([-22, -4, 0], [-18, -4, 0], k), 32, 0.535, mez(0.06, -0.02, k));
		return manana(dir, {bruma: 0.0002, horizonte: mezcla(C.solClaro, C.blanco, 0.3)});
	}};
};

// ---- 19. Quién está disponible cerca ----
const cerca = (): Escena => {
	const {escena, lente, dir} = sol(360, [0, 20, 0]);
	escena.add(campo());
	escena.add(claras(copias(arbolMonte(420, 3, 2.1), cortinas(5)), 1.8));
	const piso = new THREE.Mesh(new THREE.CircleGeometry(104, 70), pasto(SENDA).material as THREE.Material);
	piso.position.set(0, 30, 0.5);
	piso.receiveShadow = true;
	escena.add(piso);
	for (let i = 0; i < 16; i++) en(escena, casa([C.blanco, C.solClaro][i % 2], [C.hondo, C.ladrillo, C.naranja][i % 3]), -66 + (i % 4) * 44, -28 + Math.floor(i / 4) * 38, 1.15, 0);
	const ms = ([[pulverizadora(), -118, -96, 0.5, 2.1], [cosechadora(), 112, -104, 2.6, 2], [tractor(C.hondo), -142, 96, 0.2, 2.4], [topadora(), 142, 92, 3.5, 2.2], [enrolladora(), 6, -150, 0.3, 2.3]] as const).map(([m, x, y, r, e], i) => {
		en(escena, m, x, y, e, r);
		const a = aro(escena, C.blanco), b = aro(escena, C.monte);
		for (const o of [a, b]) o.position.set(x, y, 1.6);
		const s = chapa('Disponible', 23, C.monte, C.blanco, true);
		s.position.set(x, y, 64);
		escena.add(s);
		return {a, b, s, i};
	});
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur);
		ms.forEach(({a, b, s, i}) => {
			const v = (t - 12 - i * 6) / 10;
			b.scale.setScalar(Math.max(0.001, 56 * rebote(v)));
			const u = ((t + i * 9) % 34) / 34;
			a.scale.setScalar(Math.max(0.001, v > 0 ? 50 + 40 * u : 0));
			(a.material as THREE.MeshBasicMaterial).opacity = 1 - u;
			s.userData.talla(rebote(v));
			s.position.z = 64 + 3 * Math.sin(t * 0.12 + i);
		});
		const an = mez(-0.5, 0.18, k);
		mirar(lente, v3(Math.sin(an) * 590, -Math.cos(an) * 590, mez(480, 390, k)), v3(0, 0, 10), 32, 0.63, mez(0.05, 0, k));
		return manana(dir, {bruma: 0.0003});
	}};
};

// ---- 20. ¿Sos contratista o necesitás uno? ----
export const NECESITAS = 42; // cuadro propio en que la cámara cruza al productor
const pregunta = (): Escena => {
	const {escena, lente, dir} = sol(200, [0, 0, 0]);
	escena.add(pasto(VERDE));
	const t1 = tractor(C.hondo);
	en(escena, t1, -112, 52, 2.7, -1.1);
	const a = persona(C.blanco, C.monte, true), b = persona(C.naranja, C.ladrillo, true);
	en(escena, a, -74, -30, 2.5, 0.15);
	en(escena, b, 74, -30, 2.5, -0.15);
	escena.add(claras(copias(mata(9, 11, TRIGO, 0.5), regar(3600, 641, (p, q) => [10 + p * 330, 0 + q * 260], 1.15)), 1.5));
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(500, 642, (p, q) => [-200 + p * 400, -90 + q * 80])), 1.4));
	fondo(escena);
	return {escena, lente, mover: (t, dur) => {
		a.userData.saludar(t);
		b.userData.saludar(t + 5);
		a.position.z = 3 * Math.abs(Math.sin(t * 0.16));
		b.position.z = 3 * Math.abs(Math.sin(t * 0.16 + 1));
		const q = suave((t - NECESITAS + 6) / 14);
		const r = suave((t - dur + 4) / 30);
		const x = mez(-72, 72, q);
		mirar(lente, v3(x + (q - 0.5) * -30 + t * 0.12, mez(-176, -182, r), mez(22, 28, t / dur)), v3(x, 0, 30), 31, 0.67, 0.05 * Math.sin(q * Math.PI));
		return manana(dir, {foco: 156, apertura: 5});
	}};
};

// ---- 21. Escribinos: todas las máquinas en fila y la cámara las recorre ----
const fila = (): Escena => {
	const {escena, lente, dir} = sol(330, [0, 30, 0]);
	escena.add(pasto(TIERRA));
	const ms = [pulverizadora(), tractor(C.hondo), cosechadora(), topadora()];
	ms.forEach((m, i) => en(escena, m, [-148, -52, 42, 136][i], [60, 26, 26, 54][i], [2.2, 2.7, 2.4, 2.6][i], -Math.PI / 2 + [0.34, 0.14, -0.14, -0.34][i]));
	for (let i = 0; i < 6; i++) {
		const r = rollo(20, 28);
		r.position.set(-190 + i * 76, 150 + (i % 2) * 20, 20);
		r.rotation.z = 0.5 * i;
		escena.add(r);
	}
	const gente = ([[-96, C.monte, C.sol], [-6, C.blanco, C.monte], [88, C.naranja, C.ladrillo]] as const).map(([x, a, b], i) => {
		const p = persona(a, b, true);
		en(escena, p, x, -66 + (i === 1 ? -14 : 0), 2.1, -x * 0.002);
		return p;
	});
	escena.add(claras(copias(mata(9, 9, TRIGO, 0.5), regar(3600, 651, (a, b) => [-460 + a * 920, 200 + b * 220])), 1.5));
	fondo(escena, 470);
	const po = polvo(escena, 14, SENDA, 70);
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur);
		gente.forEach((p, i) => {
			p.userData.saludar(t + i * 6);
			p.position.z = 2.5 * Math.abs(Math.sin(t * 0.13 + i));
		});
		ms[0].userData.rodar(0, t);
		po(t + 60, 70, (n) => [-200 + 400 * az(Math.round(n * 5), 6), 130, 10], 0.14);
		const q = suave((t - 96) / 70); // primero las recorre de cerca, después se aleja y se ven todas
		const x = mez(-150, 120, suave(t / 120));
		const d = mez(200, 430, q);
		mirar(lente, v3(mez(x - 50, 40, q), mez(-176, -424, q) , mez(24, 62, q)), v3(mez(x, 0, q), 20, mez(27, 24, q)), 33, 0.75, mez(-0.03, 0, k));
		return manana(dir, {foco: d, apertura: 2});
	}};
};

// ---- 22. Cierre: desde el dron, la máquina deja su huella y queda el símbolo ----
const cierre = (): Escena => {
	const {escena, lente, dir} = sol(520, [0, 40, 0]);
	escena.add(campo());
	escena.add(claras(copias(arbolMonte(420, 3, 2.1), cortinas(6)), 1.8));
	const suelo = new THREE.Mesh(new THREE.PlaneGeometry(L - CAM, L - CAM), pasto(RASTROJO).material as THREE.Material);
	suelo.position.z = 0.4;
	suelo.receiveShadow = true;
	escena.add(suelo);
	const pts = enFilas(-140, 138, -140, 138, 5.6, 5.6, 1.1, 661);
	const o = claras(copias(mata(7, 9, TRIGO, 0.6), pts), 1.5);
	escena.add(o);
	const c = cosechadora();
	c.scale.setScalar(1.9);
	escena.add(c);
	const tr = new THREE.Group(), t1 = tractor(C.hondo), en1 = enrolladora();
	t1.position.x = 30;
	tr.add(t1, en1);
	tr.scale.setScalar(1.8);
	escena.add(tr);
	const po = polvo(escena, 16, mezcla(C.solClaro, C.arena, 0.4), 46);
	const Y = -84; // pasada de la máquina
	return {escena, lente, mover: (t, dur) => {
		const X = (n: number) => -170 + n * 1.75;
		const x = X(t), k = suave(t / dur);
		c.position.set(x, Y, 0.3 * golpe(t));
		c.userData.rodar(x / 1.9, t * 1.6);
		pts.forEach(([a, b], i) => Math.abs(b - Y) < 33 && a < x + 44 && o.setMatrixAt(i, nada));
		o.instanceMatrix.needsUpdate = true;
		po(t + 40, 44, (n) => [X(n - 40) - 34, Y, 10], 0.3);
		tr.position.set(x * 0.8 + 85, 104, 0);
		t1.userData.rodar((x * 0.8) / 1.8);
		en1.userData.rodar((x * 0.8) / 1.8, t);
		mirar(lente, mez3([-120, -420, 120], [30, -400, 84], k), v3(4, -50, 24), 33, 0.67, mez(-0.04, 0, k));
		return manana(dir, {bruma: 0.00035});
	}};
};

export const ESCENAS = {hero, siembra, fumigacion, cosecha, enrollado, desmonte, recomienda, suena, nuevos, otro, nosabe, pagina, encuentre, productor, buscar, cerca, pregunta, fila, cierre};
