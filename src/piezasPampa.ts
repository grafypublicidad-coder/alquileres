// Mundo de "El campo también se vende acá": un solo campo continuo, con lotes, cultivos y las paradas del recorrido.
// Ejes como en piezas.ts: x = derecha, y = fondo, z = arriba; el frente mira hacia -y. Las paradas están en LUGAR.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {C, mezcla} from './marca';
import {VIDRIO, VIDRIO_CLARO, arbol, caja, camioneta, cartel, cartelVenta, casa, mat, perfil, poner, ruedas} from './piezas';
import {PASTO, TIERRA, alambrado, cosechadora, en, molino, persona, sembradora, tractor, vaca} from './piezasCampo';
import {apreton, barra, parada} from './piezasVenta';
import {mHerramientas} from './piezasAvisos';

type G = THREE.Group;
const METAL = mezcla(C.gris, C.arena, 0.55);
const CHAPA = mezcla(C.arena, C.gris, 0.25);
const MADERA = mezcla(C.ladrillo, C.tinta, 0.12);
const ASFALTO = mezcla(C.gris, C.arena, 0.22);
const HUELLA = mezcla(TIERRA, C.arena, 0.35);
const tope = (x: number) => Math.min(1, Math.max(0, x));
const suave = (x: number) => tope(x) ** 2 * (3 - 2 * tope(x));
const brota = (x: number) => {
	const t = tope(x) - 1;
	return Math.max(0.001, 1 + 2.7 * t * t * t + 1.7 * t * t);
};
export const viento = {value: 0}; // cuadro actual: mueve los cultivos

export const LUGAR = {
	galpon: [0, 0], vacas: [460, 0], tractor: [920, 0], alambre: [1380, 0], mucho: [2000, 120], telefono: [2700, 0], acopio: [3160, 0], coop: [3560, 0],
	tranquera: [4060, 0], ruta1: [4900, 0], ruta2: [5700, 0], pregunta: [6300, 0], cierre: [6900, 0],
} as const;
export type Lugar = keyof typeof LUGAR;

// ---- Piso ----
// Las capas del piso se dibujan en orden, sin profundidad entre ellas: así nunca titilan.
const plano = (g: THREE.Object3D, w: number, d: number, x: number, y: number, color: string, orden: number, giro = 0) => {
	const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({color, roughness: 1, depthWrite: false}));
	o.position.set(x, y, 0);
	o.rotation.z = giro;
	o.receiveShadow = true;
	o.renderOrder = orden;
	g.add(o);
	return o;
};
const huellas = (g: THREE.Object3D, largo: number, x: number, y: number, giro = 0) => {
	const h = new THREE.Group();
	plano(h, largo, 30, 0, 0, HUELLA, -5);
	for (const l of [-1, 1]) plano(h, largo, 4.6, 0, l * 7, mezcla(HUELLA, C.ladrillo, 0.22), -4);
	h.position.set(x, y, 0);
	h.rotation.z = giro;
	g.add(h);
};
const surcos = (a: string, b: string) => {
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const x = c.getContext('2d')!;
	x.fillStyle = a;
	x.fillRect(0, 0, 64, 64);
	x.fillStyle = b;
	x.fillRect(0, 0, 26, 64);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.anisotropy = 16;
	return t;
};
const LOTE = 230;
const suelo = () => {
	const g = new THREE.Group();
	plano(g, 14000, 9000, 3500, 2000, mezcla(PASTO, C.solClaro, 0.35), -10);
	const tonos: [string, string][] = [
		[PASTO, mezcla(PASTO, C.monte, 0.22)], [mezcla(C.sol, C.arena, 0.35), mezcla(C.sol, C.hondo, 0.2)], [TIERRA, mezcla(TIERRA, C.ladrillo, 0.3)],
		[mezcla(C.monte, C.solClaro, 0.45), mezcla(C.monte, C.sol, 0.3)], [mezcla(C.solClaro, C.naranja, 0.2), mezcla(C.solClaro, C.naranja, 0.45)],
	];
	tonos.forEach((t, k) => {
		const geos: THREE.BufferGeometry[] = [];
		for (let i = -5; i < 36; i++)
			for (let j = -3; j < 9; j++) {
				if ((((i * 7 + j * 11 + i * j) % 5) + 5) % 5 !== k) continue;
				const q = new THREE.PlaneGeometry(LOTE - 14, LOTE - 14);
				const uv = q.attributes.uv;
				for (let n = 0; n < 4; n++) {
					const [u, v] = [uv.getX(n), uv.getY(n)];
					uv.setXY(n, ((i + j) % 2 ? u : v) * 22, 0);
				}
				geos.push(q.translate(i * LOTE, j * LOTE + 60, 0));
			}
		const o = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({map: surcos(...t), roughness: 1, depthWrite: false}));
		o.renderOrder = -9;
		o.receiveShadow = true;
		g.add(o);
	});
	return g;
};

// ---- Cultivos: una planta repetida miles de veces, que se mueve con el viento ----
const pintar = (geo: THREE.BufferGeometry, color: string) => {
	const g = geo.index ? geo.toNonIndexed() : geo;
	const c = new THREE.Color(color);
	g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({length: g.attributes.position.count * 3}, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
	return g;
};
const bola = (r: number, x: number, y: number, z: number, color: string, det = 0) => pintar(new THREE.IcosahedronGeometry(r, det).translate(x, y, z), color);
const PLANTAS = {
	algodon: () => mergeGeometries([bola(2.1, 0, 0, 2.2, C.monte), bola(1.6, 0.8, 0.3, 4, mezcla(C.monte, C.sol, 0.2)), ...[[1.6, -1.2, 3.6], [-1.5, -0.8, 4.2], [0.3, -0.6, 5.7], [-0.4, 1.5, 4.6], [1.9, 0.9, 4.9]].map(([x, y, z]) => bola(0.95, x, y, z, C.blanco))]),
	trigo: () => mergeGeometries([[-1, 0], [0.9, 0.7], [0.2, -1]].map(([x, y], i) => pintar(new THREE.ConeGeometry(0.62, 8 + i, 4).rotateX(Math.PI / 2).translate(x, y, 4), [C.sol, mezcla(C.sol, C.naranja, 0.45), C.solClaro][i]))),
	soja: () => mergeGeometries([bola(1.9, 0, 0, 1.7, C.monte), bola(1.5, 0.9, 0.4, 3, mezcla(C.monte, C.sol, 0.3))]),
	girasol: () => mergeGeometries([
		pintar(new THREE.CylinderGeometry(0.3, 0.4, 10, 5).rotateX(Math.PI / 2).translate(0, 0, 5), C.monte),
		pintar(new THREE.CylinderGeometry(2.6, 2.6, 0.5, 11).translate(0, -0.4, 10.6), C.sol),
		pintar(new THREE.CylinderGeometry(1.3, 1.3, 0.8, 9).translate(0, -0.5, 10.6), C.ladrillo),
		bola(1.1, 1.3, 0, 5.5, C.monte), bola(1, -1.2, 0, 3.6, C.monte),
	]),
};
const cultivo = (tipo: keyof typeof PLANTAS, x0: number, y0: number, w: number, d: number, paso = 7, alto = 1) => {
	const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.9, side: tipo === 'trigo' ? THREE.DoubleSide : THREE.FrontSide});
	m.onBeforeCompile = (s) => {
		s.uniforms.uT = viento;
		s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += position.z * 0.13 * sin(uT * 0.11 + instanceMatrix[3].x * 0.035 + instanceMatrix[3].y * 0.02);');
	};
	const [nx, ny] = [Math.floor(w / (paso * 0.72)), Math.floor(d / paso)];
	const o = new THREE.InstancedMesh(PLANTAS[tipo](), m, nx * ny);
	const mt = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	for (let i = 0; i < nx; i++)
		for (let j = 0; j < ny; j++) {
			const r = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5) % 1;
			q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), tipo === 'girasol' ? (r - 0.5) * 0.7 : r * 6.28);
			const e = (0.8 + 0.4 * r) * alto;
			mt.compose(new THREE.Vector3(x0 + (i / nx) * w + r * 1.6, y0 + j * paso + (r - 0.5) * 1.2, 0), q, new THREE.Vector3(e, e, e));
			o.setMatrixAt(i * ny + j, mt);
		}
	o.receiveShadow = true;
	o.computeBoundingSphere();
	return o;
};
const cortina = (x0: number, x1: number, y: number, semilla: number) => {
	const n = Math.round((x1 - x0) / 24);
	const geo = mergeGeometries([bola(13, 0, 0, 17, C.monte, 2), bola(9, 4, -4, 25, mezcla(C.monte, C.sol, 0.22), 2), pintar(new THREE.CylinderGeometry(1.6, 2, 12, 7).rotateX(Math.PI / 2).translate(0, 0, 5), C.ladrillo)]);
	const o = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.95}), n);
	const mt = new THREE.Matrix4();
	for (let i = 0; i < n; i++) {
		const r = Math.abs(Math.sin(i * 41.3 + semilla * 17.7) * 9631.7) % 1;
		const e = r < 0.22 ? 0.001 : 0.65 + r * 0.7;
		mt.makeScale(e, e, e * (0.9 + 0.3 * r)).setPosition(x0 + i * 24 + r * 12, y + r * 16, 0);
		o.setMatrixAt(i, mt);
	}
	o.computeBoundingSphere();
	return o;
};

// ---- Efectos ----
// Polvareda: nubecitas que nacen donde estaba la rueda y se achican. `donde` da el lugar en cada cuadro.
const polvo = (g: THREE.Object3D, donde: (t: number) => [number, number, number] | null, vida = 26, cada = 2, tam = 5) => {
	const bolas = Array.from({length: Math.ceil(vida / cada) + 1}, () => {
		const o = poner(g, new THREE.IcosahedronGeometry(1, 2), mat(mezcla(TIERRA, C.arena, 0.7), {roughness: 1, transparent: true, opacity: 0.6, depthWrite: false}));
		o.castShadow = false;
		return o;
	});
	return (t: number) =>
		bolas.forEach((o, i) => {
			const nace = (Math.floor(t / cada) - i) * cada;
			const p = donde(nace);
			const v = (t - nace) / vida;
			o.visible = !!p && v < 1 && v >= 0;
			if (!p || !o.visible) return;
			const r = Math.sin(nace * 7.7);
			o.position.set(p[0] + r * 3 * (1 + v), p[1] + Math.cos(nace * 3.1) * 3 * (1 + v), p[2] + v * 9);
			o.scale.setScalar(tam * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.15)) * (0.7 + 0.3 * Math.abs(r)) + 0.01);
		});
};

// ---- Animales y vehículos ----
// Vaquillona que camina: a la vaca se le arman patas con bisagra.
const vaquillona = (i: number) => {
	const v = vaca(i);
	const partes = v.children.slice(2, 10);
	const patas = [0, 2, 4, 6].map((k) => {
		const p = new THREE.Group();
		p.position.set(partes[k].position.x, partes[k].position.y, 6);
		for (const o of [partes[k], partes[k + 1]]) {
			o.position.x = o.position.y = 0;
			o.position.z -= 6;
			p.add(o);
		}
		v.add(p);
		return p;
	});
	v.scale.set(0.92, 0.95, 1);
	v.userData.andar = (t: number) => {
		patas.forEach((p, k) => (p.rotation.y = 0.42 * Math.sin(t * 0.3 + i + [0, 3.14, 3.14, 0][k])));
		v.userData.cabecear(t * 0.9);
	};
	return v;
};
const camion = (cabina: string = C.hondo) => {
	const g = new THREE.Group();
	const pintura = mat(cabina, {roughness: 0.35});
	poner(g, perfil([[18, 5], [33, 5], [33.6, 13], [31, 23], [18, 23]], 14, 0.6), pintura);
	poner(g, perfil([[28.6, 14], [33.6, 14], [31.6, 21.6], [28.6, 21.6]], 12.6, 0.3), mat(VIDRIO, {roughness: 0.15}));
	caja(g, 5, 14.4, 5.4, 25, 0, 14.6, VIDRIO);
	caja(g, 1, 11, 4, 34, 0, 6.6, C.tinta);
	for (const l of [-1, 1]) caja(g, 0.8, 2.4, 1.8, 34.2, l * 5, 10.6, C.solClaro);
	caja(g, 70, 6, 2.4, -5, 0, 5, C.tinta);
	ruedas(g, [27, 10, 3, -26, -33], 14, 4);
	return g; // la carga va en x de -40 a 15, z = 8
};
const conBatea = (color: string) => {
	const g = camion(color);
	caja(g, 55, 14, 13, -13, 0, 8, C.blanco);
	for (let i = 0; i < 8; i++) caja(g, 1, 14.8, 13, -39 + i * 7.4, 0, 8, METAL);
	poner(g, new THREE.CapsuleGeometry(6, 40, 6, 14).rotateZ(Math.PI / 2), mat(C.sol), -13, 0, 19).scale.set(1, 1, 0.55);
	return g;
};
const conTractor = () => {
	const g = camion(C.monte);
	caja(g, 55, 15, 1.6, -13, 0, 8, MADERA);
	const t = tractor(C.hondo);
	t.scale.setScalar(1.3);
	t.position.set(-14, 0, 9.6);
	g.add(t);
	const l = new THREE.Group();
	caja(l, 32, 1, 11, 0, 0, 0, C.blanco);
	const c = cartel('EN VENTA', 30, 9, C.hondo, C.blanco);
	c.position.set(0, -0.7, 5.5);
	l.add(c);
	for (const k of [-1, 1]) caja(l, 1.4, 1.4, 26, k * 13, 0.8, -26, MADERA);
	l.position.set(-14, -8.4, 34);
	g.add(l);
	return g;
};
const rollo = (vueltas = 9) => {
	const g = new THREE.Group();
	for (let i = 0; i < vueltas; i++) for (const r of [10, 8.4]) poner(g, new THREE.TorusGeometry(r, 0.62, 7, 44).rotateX(Math.PI / 2), mat(i % 2 ? METAL : mezcla(METAL, C.blanco, 0.4), {roughness: 0.3, metalness: 0.35}), 0, (i - (vueltas - 1) / 2) * 1.35, 0);
	for (let i = 0; i < 4; i++) {
		const a = (i / 4) * Math.PI * 2;
		barra(g, [Math.cos(a) * 9.2, -vueltas * 0.75, Math.sin(a) * 9.2], [Math.cos(a) * 9.2, vueltas * 0.75, Math.sin(a) * 9.2], 1, C.hondo);
	}
	return g;
};
const letrero = (texto: string, w: number, h: number, alto: number, color: string) => {
	const g = new THREE.Group();
	for (const l of [-1, 1]) caja(g, 2.4, 2.4, alto + h, l * w * 0.4, 1.4, 0, MADERA);
	caja(g, w + 2.6, 2, h + 2.6, 0, 0, alto - 1.3, C.blanco);
	const c = cartel(texto, w, h, color, C.blanco);
	c.position.set(0, -1.2, alto + h / 2);
	g.add(c);
	return g;
};

// ---- Las paradas. mover(t): t = cuadro propio, desde que arranca la toma ----
const pGalpon = () => {
	const g = new THREE.Group();
	plano(g, 190, 190, 0, -40, HUELLA, -5);
	const q = new THREE.Group();
	caja(q, 100, 1.6, 36, 0, 26, 0, CHAPA);
	for (const l of [-1, 1]) caja(q, 1.6, 52, 36, l * 50, 0, 0, CHAPA);
	for (let i = 0; i < 25; i++) caja(q, 1.2, 0.8, 36, -48 + i * 4, 24.8, 0, mezcla(CHAPA, C.tinta, 0.18));
	for (const l of [-1, 1]) caja(q, 3.4, 3.4, 36, l * 50, -26, 0, C.ladrillo);
	poner(q, perfil([[-56, 0], [56, 0], [0, 19]], 60, 0.4), mat(C.hondo), 0, 0, 36);
	poner(q, perfil([[-47, 1.6], [47, 1.6], [0, 16.4]], 1, 0.1), mat(CHAPA), 0, -30.6, 36);
	const v = poner(q, new THREE.CylinderGeometry(4.4, 4.4, 1.6, 26), mat(VIDRIO), 0, -31, 43);
	v.castShadow = false;
	caja(q, 108, 1.4, 2.2, 0, -28.6, 34.6, C.tinta); // riel del portón
	const hojas = [-1, 1].map((l) => {
		const h = new THREE.Group();
		caja(h, 50, 1.4, 34, 0, 0, 0.6, mezcla(C.hondo, C.ladrillo, 0.45));
		for (let i = 0; i < 9; i++) caja(h, 1, 0.8, 34, -22 + i * 5.5, -0.9, 0.6, mezcla(C.ladrillo, C.tinta, 0.1));
		barra(h, [-24, -1.6, 2], [24, -1.6, 33], 1, C.arena);
		h.position.set(l * 25, -28.8, 0);
		q.add(h);
		return h;
	});
	g.add(q);
	const s = sembradora();
	en(g, s, 0, -4, 2.3, -Math.PI / 2 - 0.16);
	// Telarañas: lleva rato parada
	for (const [a, b] of [[[-31, -10, 24], [-47, -16, 35]], [[-31, -10, 24], [-49, -6, 20]], [[33, -6, 24], [48, -18, 35]], [[33, -6, 24], [49, -4, 26]], [[-39, -13, 29.5], [-40, -8, 22]], [[40, -12, 29.5], [41, -5, 25]]] as [number, number, number][][]) barra(g, a as [number, number, number], b as [number, number, number], 0.16, C.blanco);
	en(g, arbol(2.6), 84, 34);
	en(g, arbol(1.9), -86, 26);
	poner(g, new THREE.CylinderGeometry(6, 6, 15, 26).rotateX(Math.PI / 2), mat(C.monte), 66, -28, 7.5);
	const p = polvo(g, (n) => (n < -16 || n > 26 ? null : [Math.sin(n * 2.3) * 40, -34, 2]), 26, 2, 4.5);
	g.userData.mover = (t: number) => {
		const k = suave((t + 9) / 28);
		hojas.forEach((h, i) => (h.position.x = (i ? 1 : -1) * (25 + 46 * k)));
		p(t);
	};
	return g;
};
const pVacas = () => {
	const g = new THREE.Group();
	plano(g, 420, 130, 0, 0, PASTO, -5);
	alambrado(g, [[-190, 40], [190, 40]], 12);
	const mo = molino();
	en(g, mo, 60, 78, 1.7);
	poner(g, new THREE.CylinderGeometry(17, 17, 8, 36).rotateX(Math.PI / 2), mat(CHAPA), 22, 72, 4);
	poner(g, new THREE.CylinderGeometry(15.6, 15.6, 0.4, 36).rotateX(Math.PI / 2), mat(VIDRIO_CLARO, {roughness: 0.2}), 22, 72, 8.2);
	const vs = ([[-60, -12, 1.95], [-28, 12, 1.9], [0, -15, 2], [32, 8, 1.9], [62, -13, 1.95], [-92, 10, 1.9], [94, 12, 1.9]] as const).map(([x, y, e], i) => {
		const v = vaquillona(i);
		en(g, v, x, y, e, 0.05 * Math.sin(i * 3));
		return {v, x};
	});
	const p = polvo(g, (n) => [-70 + ((n * 37) % 130), Math.sin(n) * 14, 1], 24, 3, 3.4);
	g.userData.mover = (t: number) => {
		vs.forEach(({v, x}) => {
			v.position.x = x + t * 0.42 - 10;
			v.userData.andar(t);
			v.position.z = 0.4 * Math.abs(Math.sin(t * 0.3 + x));
		});
		mo.userData.girar(t);
		p(t);
	};
	return g;
};
const pTractor = () => {
	const g = new THREE.Group();
	huellas(g, 900, 0, 330, Math.PI / 2);
	const tr = tractor(mezcla(C.hondo, C.arena, 0.22));
	// Usado: un guardabarros de otro color y chapa gastada
	caja(tr, 6, 6.2, 0.5, 4, 0, 10.7, mezcla(C.ladrillo, C.arena, 0.3));
	caja(tr, 4.5, 0.4, 3, 3, -3, 6, C.sol);
	const cuerpo = new THREE.Group();
	cuerpo.add(tr);
	cuerpo.scale.setScalar(2.5);
	cuerpo.rotation.z = -Math.PI / 2 - 0.3;
	g.add(cuerpo);
	const donde = (t: number) => 210 * (1 - tope((t + 8) / 40)) ** 2;
	const l = letrero('USADO', 38, 12, 20, C.monte);
	en(g, l, -42, 0, 0.9, 0.12);
	en(g, arbol(2.4), 62, 60);
	const p = [-1, 1].map((k) => polvo(g, (n) => (n > 30 ? null : [k * 16, donde(n) + 22, 2]), 26, 2, 8));
	const h = polvo(g, (n) => [-6, donde(n) - 14, 46], 16, 3, 2.6);
	g.userData.mover = (t: number) => {
		const y = donde(t);
		cuerpo.position.set(0, y, 0);
		tr.userData.rodar(-y / 2.5);
		tr.rotation.y = 0.05 * Math.exp(-Math.max(0, t - 30) * 0.16) * Math.cos((t - 30) * 0.55) * (t > 24 ? 1 : 0);
		l.scale.setScalar(brota((t - 24) / 9));
		p.forEach((f) => f(t));
		h(t);
	};
	return g;
};
const pAlambre = () => {
	const g = new THREE.Group();
	plano(g, 420, 90, 0, -10, mezcla(PASTO, C.solClaro, 0.3), -5);
	const xs = Array.from({length: 9}, (_, i) => -104 + i * 26);
	const postes = xs.map((x) => {
		const p = new THREE.Group();
		caja(p, 3.4, 3.4, 34, 0, 0, 0, MADERA);
		p.position.set(x, 14, 0);
		g.add(p);
		return p;
	});
	const hilos = [8, 15, 22, 29].map((z) => poner(g, new THREE.CylinderGeometry(0.42, 0.42, 1, 8).rotateZ(Math.PI / 2), mat(mezcla(METAL, C.blanco, 0.3), {roughness: 0.3}), 0, 11.6, z));
	const r = rollo();
	r.scale.setScalar(1.75);
	g.add(r);
	const p = persona(C.monte, C.hondo, true);
	en(g, p, 66, 34, 2.5, 0.2);
	const d = polvo(g, (n) => (n > 34 ? null : [-124 + 134 * suave((n + 8) / 40), -10, 1]), 20, 2, 4.4);
	g.userData.mover = (t: number) => {
		const x = -124 + 134 * suave((t + 8) / 40);
		r.position.set(x, -10, 18.6);
		r.rotation.y = x / 18.6;
		r.rotation.x = 0.06 * Math.sin(t * 0.4) * Math.exp(-Math.max(0, t - 30) * 0.08);
		postes.forEach((o, i) => o.scale.setScalar(brota((x - xs[i] + 46) / 26)));
		hilos.forEach((o) => {
			o.scale.x = Math.max(0.01, x + 128);
			o.position.x = (x - 128) / 2;
		});
		p.userData.saludar(t);
		d(t);
	};
	return g;
};
const pMucho = () => {
	const g = new THREE.Group();
	huellas(g, 900, 0, -40);
	huellas(g, 900, 0, 190);
	huellas(g, 700, -40, 100, Math.PI / 2);
	const cos = [[-170, 60, 0.5], [70, 110, 0.42]].map(([x, y, v]) => {
		const c = cosechadora();
		en(g, c, x, y, 1.7);
		return {c, x, v, p: polvo(g, (n) => [x + n * v - 36, y, 6], 30, 3, 9)};
	});
	const cam = [[-210, -34, 1.9, C.hondo, 0], [230, -47, -1.6, C.monte, Math.PI], [-130, 196, 1.7, C.sol, 0], [300, 184, -1.8, C.hondo, Math.PI]].map(([x, y, v, c, r]) => {
		const o = conBatea(c as string);
		en(g, o, x as number, y as number, 1.05, r as number);
		return {o, x: x as number, v: v as number, p: polvo(g, (n) => [(x as number) + n * (v as number) - Math.sign(v as number) * 40, y as number, 2], 26, 2, 7)};
	});
	const sie = [[-60, 20, 0.6], [90, 10, 0.55]].map(([x, y, v], i) => {
		const o = new THREE.Group();
		const t = tractor(i ? C.monte : C.hondo);
		t.position.x = 20;
		t.scale.setScalar(1.2);
		o.add(t, sembradora());
		en(g, o, x, y, 1.6);
		return {o, t, x, v};
	});
	const rodeo = Array.from({length: 9}, (_, i) => {
		const v = vaquillona(i);
		en(g, v, 120 + (i % 3) * 32 + (i % 2) * 8, -128 + Math.floor(i / 3) * 24, 1.5, 0.1);
		return {v, x: v.position.x};
	});
	alambrado(g, [[86, -145], [86, -62], [270, -62]], 9);
	const mo = molino();
	en(g, mo, -128, -110, 1.7);
	en(g, casa(C.blanco, C.hondo), -185, -120, 1.9, 0.2);
	en(g, camioneta(C.blanco), -85, -122, 1.5, 0.3);
	for (const [x, y, e] of [[-215, -95, 2.6], [-150, -150, 2.2], [60, -150, 2.4], [-230, 250, 3], [150, 250, 3]]) en(g, arbol(e), x, y);
	g.userData.mover = (t: number) => {
		cos.forEach(({c, x, v, p}) => ((c.position.x = x + t * v), c.userData.rodar(t * v, t * 2), p(t)));
		cam.forEach(({o, x, v, p}) => ((o.position.x = x + t * v), p(t)));
		sie.forEach(({o, t: tr, x, v}) => ((o.position.x = x + t * v), tr.userData.rodar(t * v)));
		rodeo.forEach(({v, x}) => ((v.position.x = x + t * 0.3), v.userData.andar(t)));
		mo.userData.girar(t);
	};
	return g;
};
const alTelefono = (ropa: string, gorra: string) => {
	const p = persona(ropa, gorra, true);
	p.userData.brazo.visible = false;
	const b = new THREE.Group();
	const piel = mezcla(C.ladrillo, C.solClaro, 0.5);
	barra(b, [2.1, 0, 11.4], [4.6, -1, 10], 0.75, ropa);
	barra(b, [4.6, -1, 10], [2.7, -0.9, 13.9], 0.72, ropa);
	poner(b, new THREE.SphereGeometry(0.95, 14, 10), mat(piel), 2.7, -0.9, 14.4);
	const t = caja(b, 0.7, 1.7, 3.6, 2.35, -0.9, 13.9, C.tinta);
	t.rotation.y = 0.1;
	p.add(b);
	return p;
};
const pTelefono = () => {
	const g = new THREE.Group();
	huellas(g, 420, 0, 34);
	const ca = camioneta(C.hondo);
	en(g, ca, 20, 24, 2.7, -0.16);
	const p = alTelefono(C.monte, C.ladrillo);
	en(g, p, -20, -14, 3.1, 0.15);
	// Ondas de la llamada
	const ondas = [0, 1, 2].map(() => {
		const o = poner(g, new THREE.TorusGeometry(1, 0.075, 8, 40, 1.5).rotateX(Math.PI / 2), mat(C.blanco, {emissive: C.blanco, emissiveIntensity: 0.5, transparent: true}), -8, -18, 45);
		o.castShadow = false;
		o.rotation.y = 0.1;
		return o;
	});
	en(g, arbol(2.4), -64, 40);
	g.userData.mover = (t: number) => {
		p.rotation.z = 0.15 + 0.13 * Math.sin(t * 0.13);
		p.rotation.x = 0.03 * Math.sin(t * 0.31);
		ondas.forEach((o, i) => {
			const v = ((t + i * 9) % 27) / 27;
			o.scale.setScalar(4 + v * 17);
			(o.material as THREE.MeshStandardMaterial).opacity = Math.sin(Math.PI * v);
		});
	};
	return g;
};
const silo = (r: number, h: number) => {
	const g = new THREE.Group();
	poner(g, new THREE.CylinderGeometry(r, r, h, 40).rotateX(Math.PI / 2), mat(mezcla(CHAPA, C.blanco, 0.45), {roughness: 0.45}), 0, 0, h / 2);
	for (let z = 5; z < h; z += 5) poner(g, new THREE.TorusGeometry(r, 0.4, 6, 48), mat(CHAPA), 0, 0, z);
	poner(g, new THREE.ConeGeometry(r + 1.6, r * 0.62, 40).rotateX(Math.PI / 2), mat(C.hondo, {roughness: 0.5}), 0, 0, h + r * 0.31);
	poner(g, new THREE.CylinderGeometry(2, 2, 3, 16).rotateX(Math.PI / 2), mat(CHAPA), 0, 0, h + r * 0.66);
	return g;
};
const pAcopio = () => {
	const g = new THREE.Group();
	plano(g, 260, 130, 0, 6, HUELLA, -5);
	[[-42, 40, 19, 50], [2, 44, 21, 58], [48, 40, 19, 50]].forEach(([x, y, r, h]) => en(g, silo(r, h), x, y));
	caja(g, 5, 5, 78, -22, 22, 0, CHAPA);
	barra(g, [-22, 22, 76], [2, 44, 66], 1.6, C.sol);
	barra(g, [-22, 22, 76], [-42, 40, 58], 1.6, C.sol);
	en(g, letrero('ACOPIO', 56, 15, 34, C.monte), 26, 6, 1);
	const c = conBatea(C.hondo);
	en(g, c, 0, -22, 1.05);
	const p = polvo(g, (n) => (n > 22 ? null : [-150 * (1 - tope((n + 14) / 38)) ** 2 - 42, -22, 2]), 24, 2, 6);
	g.userData.mover = (t: number) => {
		c.position.x = -150 * (1 - tope((t + 14) / 38)) ** 2 - 4;
		p(t);
	};
	return g;
};
const pCoop = () => {
	const g = new THREE.Group();
	plano(g, 240, 120, 0, 0, mezcla(C.arena, C.ladrillo, 0.18), -5);
	const e = new THREE.Group();
	caja(e, 120, 40, 34, 0, 0, 0, C.blanco);
	caja(e, 126, 46, 3, 0, 0, 34, C.hondo);
	caja(e, 122, 1, 6, 0, -20.4, 0, C.hondo);
	for (const x of [-44, -20, 20, 44]) {
		caja(e, 15, 1, 14, x, -20.6, 10, C.arena);
		caja(e, 13, 1.4, 12, x, -20.7, 11, VIDRIO_CLARO);
	}
	caja(e, 15, 1.4, 24, 0, -20.6, 0, MADERA);
	caja(e, 92, 3, 17, 0, -20, 36, C.blanco);
	const c = cartel('COOPERATIVA', 89, 14.4, C.monte, C.blanco);
	c.position.set(0, -21.8, 44.5);
	e.add(c);
	e.position.y = 34;
	g.add(e);
	const a = apreton(C.naranja, C.monte, 2.4);
	en(g, a, -4, -16);
	const p = persona(C.sol, C.ladrillo, true);
	en(g, p, 48, -4, 2.3, -0.3);
	en(g, arbol(2.2), -76, 10);
	g.userData.mover = (t: number) => {
		a.userData.mover(t);
		p.userData.saludar(t);
	};
	return g;
};
export const ABRE = 92; // cuadro propio de la tranquera en que amanece y se abre
export const PASA = 24; // y en que pasa el camión sin que se entere
export const RUBROS_Y = [190, 330, 470, 610, 750]; // paradas de la calle de los rubros
export const RUBRO_1 = 170; // cuadro propio en que la cámara llega al primer rubro
export const RUBRO_PASO = 40;
const pTranquera = () => {
	const g = new THREE.Group();
	huellas(g, 1100, 0, 400, Math.PI / 2);
	huellas(g, 900, 0, 62);
	for (const l of [-1, 1]) {
		caja(g, 5.5, 5.5, 34, l * 40, 0, 0, MADERA);
		poner(g, new THREE.ConeGeometry(4.6, 4, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), mat(C.hondo), l * 40, 0, 36);
		alambrado(g, [[l * 43, 0], [l * 200, 0]], 15);
	}
	const hojas = [-1, 1].map((l) => {
		const h = new THREE.Group();
		for (const z of [4, 9.5, 15, 20.5]) caja(h, 36, 1.4, 2.6, -l * 18, 0, z, C.blanco);
		for (const x of [1.5, 18, 34.5]) caja(h, 2.4, 2, 21, -l * x, -0.2, 3, C.blanco);
		barra(h, [-l * 1.5, -1.4, 5], [-l * 34, -1.4, 21.5], 1, C.blanco);
		h.position.set(l * 37, 0, 0);
		g.add(h);
		return h;
	});
	const p = persona(C.naranja, C.monte, true);
	en(g, p, -14, -24, 2.7);
	// Pregunta sin respuesta sobre la cabeza
	const q = new THREE.Group();
	const ct = cartel('?', 11, 11, C.solClaro, C.hondo);
	parada(q, 13, 13, 4, 1.2, 0, 0, C.solClaro);
	ct.position.set(0, -0.8, 6.5);
	q.add(ct);
	q.position.set(-14, -26, 50);
	g.add(q);
	const c = conTractor();
	en(g, c, 0, 62, 1.15);
	const lugar = (t: number) => -260 + (t - PASA) * 5.4;
	const pc = polvo(g, (n) => (n < PASA - 6 || n > PASA + 82 ? null : [lugar(n) - 44, 62, 3]), 24, 2, 7);
	const foco = new THREE.PointLight(C.solClaro, 0, 170, 1.2);
	g.add(foco);
	// Calle de los rubros
	const rubros = RUBROS_Y.map((y, i) => {
		const r = RUBROS[i]();
		const l = i % 2 ? 1 : -1;
		r.position.set(l * 52, y, 0);
		g.add(r);
		return r;
	});
	g.userData.mover = (t: number) => {
		c.position.x = lugar(t);
		c.visible = t > PASA - 6 && t < PASA + 86;
		foco.position.set(lugar(t) + 52, 58, 16);
		foco.intensity = c.visible ? 260 : 0;
		pc(t);
		// Mira para el otro lado y se da vuelta cuando ya pasó
		p.rotation.z = -0.35 + 0.35 * suave(t / 20) + 2.5 * suave((t - PASA - 60) / 14) + 0.64 * suave((t - ABRE) / 14);
		p.rotation.y = 0.02 * Math.sin(t * 0.16);
		p.position.x = -14 - 44 * suave((t - ABRE - 6) / 24);
		p.position.z = t > ABRE + 6 && t < ABRE + 30 ? Math.abs(Math.sin(t * 0.5)) * 3 : 0;
		if (t > ABRE) p.userData.saludar(t);
		else p.userData.brazo.rotation.set(0, 2.75, 0);
		q.scale.setScalar(brota((t - 12) / 9) * (1 - suave((t - ABRE + 6) / 8)) + 0.001);
		q.position.z = 50 + 1.5 * Math.sin(t * 0.15);
		const k = suave((t - ABRE - 4) / 26);
		hojas.forEach((h, i) => (h.rotation.z = (i ? -1 : 1) * 1.5 * k * 1));
		rubros.forEach((r, i) => {
			const v = t - RUBRO_1 - i * RUBRO_PASO + 6;
			r.visible = t > ABRE - 10;
			r.userData.mover(v, t);
		});
	};
	return g;
};
// Cada rubro: las cosas saltan del piso cuando llega la cámara.
const saltan = (g: G, cosas: THREE.Object3D[], extra?: (v: number, t: number) => void) => {
	const tam = cosas.map((o) => o.scale.clone());
	g.userData.mover = (v: number, t: number) => {
		cosas.forEach((o, i) => o.scale.copy(tam[i]).multiplyScalar(brota((v + 2 - i * 3) / 12)));
		extra?.(v, t);
	};
	return g;
};
const patio = (color: string) => {
	const g = new THREE.Group();
	plano(g, 82, 84, 0, 0, color, -3);
	return g;
};
const rMaquinaria = () => {
	const g = patio(TIERRA);
	const c = cosechadora();
	const t = tractor(C.hondo);
	const s = sembradora();
	return saltan(g, [en(g, c, -8, 24, 1.6, -0.12), en(g, t, 14, -20, 1.75, -0.6), en(g, s, -26, -22, 1.05, -0.5)], (_, q) => c.userData.rodar(0, q * 1.6));
};
const rHacienda = () => {
	const g = patio(PASTO);
	alambrado(g, [[-39, -36], [-39, 38], [39, 38], [39, -36]], 11);
	const vs = [[-14, 14, 3.4], [16, 20, 2.9], [-8, -16, 3.5], [22, -10, 2.7]].map(([x, y, r], i) => en(g, vaquillona(i), x, y, 1.7, r) as G);
	return saltan(g, vs, (_, q) => vs.forEach((o) => o.userData.cabecear(q)));
};
const rHerramientas = () => {
	const g = patio(mezcla(C.arena, C.ladrillo, 0.18));
	const m = mHerramientas();
	const cosas = [...m.children[1].children];
	m.children[0].visible = false;
	m.position.z = -6;
	m.scale.setScalar(0.85);
	g.add(m);
	return saltan(g, cosas);
};
const bolsa = (color: string) => {
	const g = new THREE.Group();
	const b = poner(g, new THREE.CapsuleGeometry(4.6, 11, 8, 18).rotateZ(Math.PI / 2), mat(color), 0, 0, 3);
	b.scale.set(1, 1.15, 0.66);
	caja(g, 9, 6, 0.4, 0, 0, 5.8, C.monte);
	return g;
};
const rInsumos = () => {
	const g = patio(HUELLA);
	const pila = new THREE.Group();
	caja(pila, 44, 28, 3, 0, 0, 0, MADERA);
	for (let z = 0; z < 4; z++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (z < 3 || i + j < 2) {
		const b = bolsa((z + i + j) % 2 ? C.blanco : C.solClaro);
		b.position.set(-10.5 + i * 21, -6.5 + j * 13, 3 + z * 6);
		b.rotation.z = 0.06 * Math.sin(z * 5 + i * 3 + j);
		pila.add(b);
	}
	const bidon = (color: string) => {
		const b = new THREE.Group();
		caja(b, 11, 8, 14, 0, 0, 0, color);
		poner(b, new THREE.CylinderGeometry(1.8, 1.8, 3, 18).rotateX(Math.PI / 2), mat(C.tinta), 3, 0, 15);
		poner(b, new THREE.TorusGeometry(2.6, 0.8, 8, 20, Math.PI).rotateX(Math.PI / 2), mat(color), -2, 0, 13.6);
		caja(b, 8, 0.4, 7, 0, -4.1, 3, C.blanco);
		return b;
	};
	const semillas = new THREE.Group();
	caja(semillas, 18, 18, 18, 0, 0, 0, C.blanco);
	poner(semillas, new THREE.ConeGeometry(11.5, 9, 24).rotateX(Math.PI / 2), mat(C.sol), 0, 0, 21);
	return saltan(g, [en(g, pila, -8, 12, 1.1, 0.12), en(g, semillas, 26, -12, 0.95, 0.25), en(g, bidon(C.hondo), -24, -22, 1.2, 0.15), en(g, bidon(C.monte), -7, -26, 1.2, -0.15)]);
};
const rContratistas = () => {
	const g = patio(TIERRA);
	const a = persona(C.hondo, C.monte, true);
	const b = persona(C.monte, C.sol, true);
	const c = cosechadora();
	return saltan(g, [en(g, a, -14, -20, 2.4, 0.15), en(g, b, 16, -22, 2.4, -0.1), en(g, c, -6, 26, 1.6, -0.1)], (_, q) => (a.userData.saludar(q), b.userData.saludar(q + 8)));
};
const RUBROS = [rMaquinaria, rHacienda, rHerramientas, rInsumos, rContratistas];

// Dos pueblos seguidos sobre la ruta, cada uno con su cartel de entrada.
export const ENTRE = 330;
const pRuta = (nombres: [string, string]) => () => {
	const g = new THREE.Group();
	plano(g, 34, 2200, 0, 500, ASFALTO, -4);
	for (const l of [-1, 1]) plano(g, 1, 2200, l * 15, 500, C.blanco, -3);
	for (let i = 0; i < 60; i++) plano(g, 1.2, 12, 0, -500 + i * 28, C.sol, -3);
	const autos: {o: G; x: number; y: number; v: number}[] = [];
	nombres.forEach((n, k) => {
		const y = k * ENTRE;
		const p = new THREE.Group();
		for (const l of [-1, 1]) caja(p, 4, 4, 52, l * 30, 4, 0, MADERA);
		caja(p, 72, 3, 19, 0, 0, 34, C.blanco);
		const c = cartel(n, 69, 16, C.monte, C.blanco);
		c.position.set(0, -1.8, 43.5);
		p.add(c);
		p.position.y = y;
		g.add(p);
		for (let i = 0; i < 12; i++) {
			const l = i % 2 ? 1 : -1;
			const f = Math.floor(i / 2);
			const cs = casa([C.blanco, C.arena, mezcla(C.solClaro, C.blanco, 0.4)][i % 3], [C.hondo, C.ladrillo, C.naranja][(i + k) % 3]);
			en(g, cs, l * (52 + (f % 2) * 42), y + 44 + Math.floor(f / 2) * 52 + (f % 2) * 14, 1.45, -l * 1.2);
			en(g, arbol(1.5 + (i % 3) * 0.4), l * (34 + (i % 4) * 5), y + 66 + f * 24);
		}
		// Tanque de agua del pueblo
		const t = new THREE.Group();
		for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) barra(t, [a * 7, b * 7, 0], [a * 5, b * 5, 42], 1.1, C.blanco);
		poner(t, new THREE.CylinderGeometry(10, 10, 13, 32).rotateX(Math.PI / 2), mat(k ? C.sol : C.naranja), 0, 0, 48);
		poner(t, new THREE.ConeGeometry(10.8, 5, 32).rotateX(Math.PI / 2), mat(C.blanco), 0, 0, 57);
		en(g, t, k ? -64 : 66, y + 120);
	});
	const v = [conBatea(C.hondo), camioneta(C.blanco), conTractor()];
	[[8, -60, 1.7, 0.72], [-8, 330, -2.2, 1.35], [8, 210, 1.5, 0.72]].forEach(([x, y, vel, e], i) => {
		en(g, v[i], x, y, e, vel > 0 ? Math.PI / 2 : -Math.PI / 2);
		autos.push({o: v[i], x, y, v: vel});
	});
	g.userData.mover = (t: number) => autos.forEach(({o, y, v: vel}) => (o.position.y = y + t * vel));
	return g;
};
export const CAMBIA = 15; // cuadros que dura cada cosa en la tarima
const pPregunta = () => {
	const g = new THREE.Group();
	plano(g, 220, 130, 0, 0, HUELLA, -5);
	const p = persona(C.naranja, C.monte, true);
	en(g, p, -36, -20, 2.8, 0.3);
	const tarima = new THREE.Group();
	poner(tarima, new THREE.CylinderGeometry(34, 36, 7, 60).rotateX(Math.PI / 2), mat(C.hondo), 0, 0, 3.5);
	poner(tarima, new THREE.CylinderGeometry(31.5, 31.5, 1, 60).rotateX(Math.PI / 2), mat(C.solClaro), 0, 0, 7.4);
	tarima.position.set(18, 4, 0);
	g.add(tarima);
	const gira = new THREE.Group();
	gira.position.z = 8;
	tarima.add(gira);
	const poner1 = (o: THREE.Object3D, e: number, z = 0) => {
		const h = new THREE.Group();
		o.scale.multiplyScalar(e);
		o.position.z = z;
		h.add(o);
		gira.add(h);
		return h;
	};
	const cosas = [poner1(sembradora(), 1.6), poner1(vaquillona(1), 2.6), poner1(tractor(C.hondo), 2), poner1(rollo(), 1.6, 17), poner1(cosechadora(), 1.35), poner1(bolsa(C.blanco), 2.6)];
	const cv = cartelVenta();
	for (const l of [-1, 1]) caja(cv, 1.2, 1.2, 12, l * 9, 0, -12, C.ladrillo);
	cv.position.z = 25;
	en(g, cv, 18, 48, 2.1);
	g.userData.mover = (t: number) => {
		const n = Math.min(cosas.length - 1, Math.max(0, Math.floor(t / CAMBIA)));
		cosas.forEach((o, i) => {
			o.visible = i === n;
			const v = t - n * CAMBIA;
			o.scale.setScalar(t < 0 ? 1 : brota((v + 2) / 9));
			o.position.z = 14 * (1 - suave((v + 3) / 7));
		});
		gira.rotation.z = -0.95 + (t - n * CAMBIA) * 0.035;
		p.userData.saludar(t);
	};
	return g;
};
const pCierre = () => {
	const g = new THREE.Group();
	huellas(g, 900, 0, -6);
	const mo = molino();
	en(g, mo, 47, 44, 1.65);
	const tr = new THREE.Group();
	const t0 = tractor(C.hondo);
	t0.scale.setScalar(1.2);
	t0.position.x = 20;
	tr.add(t0, sembradora());
	en(g, tr, 0, -6, 1.7);
	const vs = [[-66, 44], [-40, 54], [-14, 42], [14, 58]].map(([x, y], i) => en(g, vaquillona(i), x, y, 1.6, 0.1) as G);
	alambrado(g, [[-200, 26], [200, 26]], 10);
	const p = polvo(g, (n) => [-70 + n * 0.75 - 14, -6, 2], 26, 2, 6);
	g.userData.mover = (t: number) => {
		tr.position.x = -70 + t * 0.75;
		t0.userData.rodar(t * 0.4);
		mo.userData.girar(t);
		vs.forEach((v, i) => ((v.position.x = [-66, -40, -14, 14][i] + t * 0.12), v.userData.andar(t * 0.6)));
		p(t);
	};
	return g;
};

const PARADAS: Record<Lugar, () => G> = {
	galpon: pGalpon, vacas: pVacas, tractor: pTractor, alambre: pAlambre, mucho: pMucho, telefono: pTelefono, acopio: pAcopio, coop: pCoop, tranquera: pTranquera,
	ruta1: pRuta(['CHARATA', 'SANTA SYLVINA']), ruta2: pRuta(['CORONEL DU GRATY', 'VILLA ÁNGELA']), pregunta: pPregunta, cierre: pCierre,
};
export const pampa = () => {
	const g = new THREE.Group();
	g.add(suelo());
	const paradas = {} as Record<Lugar, G>;
	for (const [k, crear] of Object.entries(PARADAS) as [Lugar, () => G][]) {
		const o = crear();
		o.position.set(LUGAR[k][0], LUGAR[k][1], 0);
		g.add(o);
		paradas[k] = o;
	}
	// Cultivos atrás de cada parada
	const x = (k: Lugar) => LUGAR[k][0];
	g.add(
		cultivo('trigo', x('galpon') - 250, 60, 460, 130), cultivo('girasol', x('galpon') - 300, 205, 560, 70, 9, 1.3),
		cultivo('algodon', x('vacas') - 190, 130, 400, 130, 8, 1.2),
		cultivo('girasol', x('tractor') - 210, 20, 180, 170, 9, 1.35), cultivo('girasol', x('tractor') + 30, 95, 180, 100, 9, 1.35),
		cultivo('trigo', x('alambre') - 230, 50, 460, 140),
		cultivo('trigo', x('mucho') - 330, 170, 280, 110, 8), cultivo('algodon', x('mucho') - 20, 350, 380, 90, 9, 1.4),
		cultivo('soja', x('telefono') - 220, 70, 440, 130, 7, 1.3),
		cultivo('girasol', x('acopio') - 210, 110, 380, 90, 9, 1.35),
		cultivo('algodon', x('coop') - 170, 110, 380, 100, 8, 1.3),
		cultivo('trigo', x('tranquera') - 330, 90, 220, 170), cultivo('trigo', x('tranquera') + 110, 90, 220, 170),
		cultivo('algodon', x('tranquera') - 330, 270, 220, 200, 8, 1.3), cultivo('girasol', x('tranquera') + 110, 270, 220, 200, 9, 1.3),
		cultivo('trigo', x('tranquera') - 330, 480, 220, 200), cultivo('soja', x('tranquera') + 110, 480, 220, 200, 8, 1.4),
		cultivo('girasol', x('tranquera') - 330, 690, 220, 160, 9, 1.3), cultivo('algodon', x('tranquera') + 110, 690, 220, 160, 8, 1.3),
		...(['ruta1', 'ruta2'] as const).flatMap((k, i) => [cultivo(i ? 'algodon' : 'girasol', x(k) - 200, -130, 150, 130, 8, 1.2), cultivo(i ? 'girasol' : 'trigo', x(k) + 50, -130, 150, 130, 8, 1.2), cultivo('trigo', x(k) - 200, 215, 150, 110), cultivo('algodon', x(k) + 50, 215, 150, 110, 8, 1.2)]),
		cultivo('girasol', x('pregunta') - 230, 75, 460, 110, 9, 1.35),
		cultivo('trigo', x('cierre') - 260, 80, 520, 140),
	);
	for (const [y, n] of [[330, 1], [560, 2], [860, 3], [1200, 4]]) {
		for (const [a, b] of [[-900, 1700], [2350, 3850], [6050, 7800]]) g.add(cortina(a, b, y, n));
		g.add(cortina(1700, 2350, y + 180, n), cortina(4300, 4760, y, n), cortina(3850, 4300, 1000 + y, n), cortina(5030, 5560, y, n), cortina(5850, 6050, y, n));
	}
	return {g, paradas};
};
