// Escenas de "Más de 2.800 avisos", versión de día: el mismo cine de piezasCine.ts, con sol alto, cielo claro y colores vivos.
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {staticFile} from 'remotion';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Foto, Rubro} from './avisos';
import {Aire, Escena, mirar, reflejos} from './Cine3D';
import {C, mezcla} from './marca';
import {CAM, L, PUEBLOS, TRIGO, V3, YUYO, arbolMonte, arco, az, cerco, copias, cortinas, enMapa, frena, luzPura, mata, mez, mez3, nueva, polvo, suave, terreno, v3} from './piezasCine';
import {auto, caja, camioneta, cartelVenta, casa, mat, poner} from './piezas';
import {en, molino, persona, sembradora, tractor, vaca} from './piezasCampo';
import {mAlquiler, mHerramientas} from './piezasAvisos';
import {barra, moto, parada} from './piezasVenta';

// ---- Luz de día ----
export const SOL: V3 = [-0.55, -0.62, 0.72]; // de frente y de costado: caras iluminadas
export const dia = (sombra: number, centro: V3 = [0, 0, 0], sol: V3 = SOL, fuerza = 3.3, relleno = 1.7) => {
	const e = nueva(sol, mezcla(C.solClaro, C.blanco, 0.5), fuerza, relleno, sombra, centro);
	e.hemi.color.set(mezcla(C.blanco, C.solClaro, 0.25));
	e.hemi.groundColor.set(mezcla(C.arena, C.sol, 0.35));
	return e;
};
export const cielo = (sol: V3, extra: Partial<Aire> = {}): Partial<Aire> => ({
	sol, nivel: 1.35, cenit: mezcla(C.sol, C.blanco, 0.42), horizonte: mezcla(C.solClaro, C.blanco, 0.4), resplandor: mezcla(C.solClaro, C.naranja, 0.25),
	bruma: 0.00035, techo: 90, brillo: 0.05, vineta: 0.12, abre: 1.4, nubes: 1, exposicion: 0.95, ...extra,
});
export const PASTO = mezcla(C.monte, C.sol, 0.3);
export const SENDA = mezcla(C.arena, C.naranja, 0.3);
const TONOS = [mezcla(C.monte, C.sol, 0.25), mezcla(C.sol, C.solClaro, 0.3), mezcla(C.naranja, C.arena, 0.35), mezcla(C.monte, C.sol, 0.6), mezcla(C.solClaro, C.arena, 0.3)];
// Cada suelo lleva su propia clave: sin ella, three reusa el primer programa compilado y los lotes salen lisos.
export const conClave = (o: ReturnType<typeof terreno>, clave: string) => {
	(o.material as THREE.Material).customProgramCacheKey = () => clave;
	return o;
};
export const pasto = (color: string = PASTO) => conClave(terreno({lotes: false, color}), 'dia-pasto');
export const campo = () => conClave(terreno({ocioso: false, tonos: TONOS}), 'dia-campo');
export const claras = <T extends THREE.InstancedMesh>(o: T, k = 1.9) => {
	(o.material as THREE.MeshStandardMaterial).color.setScalar(k);
	return o;
};
export const FLORES = [C.sol, C.blanco, C.naranja, mezcla(C.monte, C.sol, 0.45), mezcla(C.monte, C.sol, 0.45), mezcla(C.monte, C.sol, 0.3)];
export const regar = (n: number, s: number, f: (a: number, b: number) => [number, number] | null, e = 1): [number, number, number][] => Array.from({length: n}, (_, i) => {
	const p = f(az(i, s), az(i, s + 1));
	return p && ([...p, e * (0.6 + 0.6 * az(i, s + 2))] as [number, number, number]);
}).filter((x) => !!x);

// ---- Avisos de papel: dibujo de muestra, sin datos ni precios ----
const foto = async (cat: Rubro, v: number) => {
	const svg = renderToStaticMarkup(createElement(Foto, {cat, v})).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="840"').replace(/style="[^"]*"/, '');
	const im = new Image();
	im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
	await im.decode();
	return im;
};
export const redondo = (x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) => {
	x.beginPath();
	x.roundRect(a, b, w, h, r);
};
export const lienzo = (w: number, h: number) => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	return [c, c.getContext('2d')!] as const;
};
export const textura = (c: HTMLCanvasElement) => {
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};
const GRIS = mezcla(C.arena, C.gris, 0.3);
const RUBROS: [Rubro, number][] = [[0, 0], [1, 0], [2, 1], [1, 1], [0, 1], [3, 0], [4, 0], [5, 0], [2, 0], [0, 2], [1, 2], [4, 1]];
let fotos: Promise<HTMLImageElement[]> | null = null;
const lasFotos = () => (fotos ??= Promise.all(RUBROS.map(([c, v]) => foto(c, v))));
const dibujarAviso = (x: CanvasRenderingContext2D, im: HTMLImageElement, a: number, b: number, w: number, i: number) => {
	const h = w * 1.22, m = w * 0.045;
	x.fillStyle = C.blanco;
	redondo(x, a, b, w, h, w * 0.07);
	x.fill();
	x.save();
	redondo(x, a + m, b + m, w - 2 * m, (w - 2 * m) * 0.7, w * 0.045);
	x.clip();
	x.drawImage(im, a + m, b + m, w - 2 * m, (w - 2 * m) * 0.7);
	x.restore();
	const y = b + w * 0.75;
	[[0.8, C.naranja], [0.62, GRIS], [0.4, GRIS]].forEach(([k, c], j) => {
		x.fillStyle = c as string;
		redondo(x, a + m * 1.8, y + j * w * 0.13, w * (k as number) * (0.85 + 0.15 * az(i, j)), w * 0.065, w * 0.03);
		x.fill();
	});
};
const papeles = async () => (await lasFotos()).map((im, i) => {
	const [c, x] = lienzo(400, 488);
	dibujarAviso(x, im, 0, 0, 400, i);
	const map = textura(c);
	return new THREE.MeshStandardMaterial({map, roughness: 0.8, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5, emissive: C.blanco, emissiveMap: map, emissiveIntensity: 0.12});
});
// Papel apenas curvado, parado, mira hacia -y. w = ancho.
export const hojaGeo = (w: number, curva = 0.1) => {
	const g = new THREE.PlaneGeometry(w, w * 1.22, 8, 8);
	const p = g.attributes.position;
	for (let i = 0; i < p.count; i++) p.setZ(i, curva * w * ((p.getX(i) / w) ** 2 * 4 + (p.getY(i) / w) ** 3 * 0.8));
	g.computeVertexNormals();
	return g.rotateX(Math.PI / 2);
};
const hojas = (g: THREE.Object3D, ms: THREE.Material[], n: number, w: number, curva = 0.1) => {
	const geo = hojaGeo(w, curva);
	return Array.from({length: n}, (_, i) => {
		const o = new THREE.Mesh(geo, ms[i % ms.length]);
		o.castShadow = o.receiveShadow = true;
		g.add(o);
		return o;
	});
};
// Cartelito de pueblo: letras oscuras sobre blanco, siempre de frente.
export const rotuloDia = (texto: string, alto: number) => {
	const [c, x] = lienzo(1024, 150);
	x.font = '800 92px Manrope';
	const w = x.measureText(texto).width + 90;
	x.fillStyle = C.blanco;
	redondo(x, 512 - w / 2, 8, w, 134, 67);
	x.fill();
	x.fillStyle = C.tinta;
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.fillText(texto, 512, 80);
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map: textura(c), transparent: true, depthTest: false, depthWrite: false}));
	s.material.color.setScalar(1.5);
	s.scale.set(alto * 6.83, alto, 1);
	s.renderOrder = 9;
	return s;
};

// ---- Mapa del Chaco al sol ----
export const mapaDia = async (sombra: number, centro: V3) => {
	const contorno: [number, number][] = await (await fetch(staticFile('data/chaco-contorno.json'))).json();
	const e = dia(sombra, centro, [-0.7, 0.25, 0.75], 3, 1.6);
	const piso = pasto(mezcla(C.solClaro, C.arena, 0.55));
	piso.position.z = -14;
	const lin: number[] = [];
	for (let i = -60; i <= 60; i++) lin.push(i * 46, -2760, -13.4, i * 46, 2760, -13.4, -2760, i * 46, -13.4, 2760, i * 46, -13.4);
	const pts = contorno.map(([a, b]) => new THREE.Vector2(...enMapa(a, b)));
	const placa = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts), {depth: 20, bevelEnabled: false}), [pasto(mezcla(C.monte, C.sol, 0.36)).material as THREE.Material, mat(mezcla(C.naranja, C.arena, 0.25))]);
	placa.position.z = -12;
	placa.castShadow = placa.receiveShadow = true;
	const borde = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(p.x, p.y, 8.3)), true, 'catmullrom', 0.02), 900, 1.1, 6, true), luzPura(C.blanco, 1.6));
	e.escena.add(piso, placa, borde, new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lin, 3)), new THREE.LineBasicMaterial({color: C.naranja, transparent: true, opacity: 0.2})));
	return {...e, pts};
};
const adentro = (x: number, y: number, p: THREE.Vector2[]) => {
	let d = false;
	for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i].y > y !== p[j].y > y && x < ((p[j].x - p[i].x) * (y - p[i].y)) / (p[j].y - p[i].y) + p[i].x) d = !d;
	return d;
};

// 1. Toda la provincia, con 2.800 puntos de muestra (la ubicación es ilustrativa)
export const dChaco = async (): Promise<Escena> => {
	const {escena, lente, dir, pts} = await mapaDia(700, [47, 310, 0]);
	const donde: [number, number][] = [];
	for (let i = 0; donde.length < 2800; i++) {
		const x = -640 + az(i, 201) * 1300, y = -260 + az(i, 202) * 1200;
		if (!adentro(x, y, pts)) continue;
		if (az(i, 203) > 0.25 + 1.1 * Math.abs(Math.sin(x * 0.017 + 1.3) * Math.cos(y * 0.021 + x * 0.006))) continue;
		donde.push([x, y]);
	}
	const pin = mergeGeometries([new THREE.SphereGeometry(4.6, 10, 8).translate(0, 0, 13).toNonIndexed(), new THREE.ConeGeometry(3.5, 11, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 5.5).toNonIndexed()]);
	const o = new THREE.InstancedMesh(pin, new THREE.MeshStandardMaterial({roughness: 0.45, emissive: C.naranja, emissiveIntensity: 0.12}), 2800);
	const cols = [C.naranja, C.naranja, C.hondo, C.sol, C.blanco, C.ladrillo].map((c) => new THREE.Color(c));
	donde.forEach((_, i) => o.setColorAt(i, cols[Math.floor(az(i, 204) * cols.length)]));
	o.castShadow = true;
	o.frustumCulled = false;
	escena.add(o);
	const m = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur);
		donde.forEach(([x, y], i) => {
			const n = (Math.hypot(x + 60, y - 60) / 900) * 58 + az(i, 205) * 16 - 24;
			const v = frena((t - n) / 11);
			const e = Math.max(0.001, v * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, v))) * 0.92);
			o.setMatrixAt(i, m.compose(v3(x, y, 8 + 60 * (1 - v) ** 2), q, v3(e, e, e)));
		});
		o.instanceMatrix.needsUpdate = true;
		mirar(lente, mez3([-160, -1330, 1800], [150, -1130, 1560], k), mez3([20, 250, 0], [47, 290, 0], k), 40, mez(0.66, 0.7, k), mez(0.05, -0.02, k));
		return cielo(dir, {bruma: 0.0001});
	}};
};

// ---- Lo que se publica: un plano por cosa ----
export const arboleda = (escena: THREE.Scene, d: [number, number, number][], talla = 1.2, hojasN = 1500, s = 5) => escena.add(claras(copias(arbolMonte(hojasN, s, talla), d)));

export const dCasa = (): Escena => {
	const {escena, lente, dir} = dia(170, [0, 20, 0]);
	escena.add(pasto());
	const c = casa(C.blanco, C.hondo);
	c.scale.setScalar(3);
	escena.add(c);
	poner(escena, new THREE.BoxGeometry(17, 90, 0.6), pasto(SENDA).material as THREE.Material, 0, -72, 0.1);
	const v = cartelVenta();
	en(escena, v, 33, -62, 1.35, -0.15);
	arboleda(escena, [[-74, 34, 1.7], [66, 60, 2], [-30, 92, 2.2], [120, 90, 1.8], [-130, 80, 1.9], [24, 110, 2]]);
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(900, 211, (a, b) => {
		const x = (a - 0.5) * 230, y = -120 + b * 170;
		return Math.abs(x) < 11 || (Math.abs(x) < 42 && y > -32) ? null : [x, y];
	}, 0.9)), 1.4));
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		mirar(lente, mez3([-52, -238, 22], [-12, -214, 29], k), mez3([14, 0, 20], [17, 0, 22], k), 36, 0.67);
		return cielo(dir, {foco: 170, apertura: 3});
	}};
};

export const dAuto = (): Escena => {
	const {escena, lente, dir} = dia(170, [30, 10, 0]);
	escena.add(pasto(mezcla(C.sol, C.monte, 0.25)));
	const via = new THREE.Mesh(new THREE.PlaneGeometry(3000, 46), pasto(SENDA).material as THREE.Material);
	via.position.z = 0.3;
	via.receiveShadow = true;
	escena.add(via);
	const a = auto(C.hondo);
	a.scale.setScalar(2.6);
	escena.add(a);
	const b = camioneta(C.blanco);
	b.scale.setScalar(2.5);
	escena.add(b);
	escena.add(claras(copias(mata(9, 9, TRIGO, 0.5), regar(3200, 221, (p, q) => [-300 + p * 700, 34 + q * 190])), 1.5));
	escena.add(claras(copias(mata(10, 4, FLORES, 0.8), regar(500, 224, (p, q) => [-200 + p * 500, -28 - q * 60], 0.8)), 1.4));
	arboleda(escena, Array.from({length: 24}, (_, i) => [-330 + i * 32, 270 + az(i, 7) * 40, 1.7 + az(i, 8)]));
	const p = polvo(escena, 16, SENDA, 40);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const x = -14 + t * 2.1;
		a.position.set(x, -5, 0.4 + 0.2 * Math.sin(t * 1.1));
		b.position.set(x - 96, 7, 0.4);
		p(t, 34, (n) => [-14 + n * 2.1 - 34, -5, 4], 0.35);
		mirar(lente, v3(x + mez(84, 50, k), mez(-130, -148, k), mez(17, 25, k)), v3(x + 1, 0, 13), 34, 0.67);
		return cielo(dir, {foco: 154, apertura: 5});
	}};
};

export const dTerreno = (): Escena => {
	const {escena, lente, dir} = dia(700, [0, 120, 0]);
	escena.add(campo());
	escena.add(claras(copias(arbolMonte(420, 3, 2.1), cortinas(5)), 1.8));
	const c = cerco(escena, L - CAM - 4, 40, C.naranja, 1.6, 4);
	const casas = [[-L * 0.9, -40], [L * 0.86, 90], [L * 0.9, -110], [-L * 0.86, 100]].map(([x, y], i) => en(escena, casa(C.blanco, [C.hondo, C.ladrillo][i % 2]), x, y, 2.2, i));
	casas.forEach((o) => (o.castShadow = true));
	const v = cartelVenta('TERRENO');
	en(escena, v, 0, -20, 6.5, 0);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		c(suave((t + 6) / 26));
		v.scale.setScalar(6.5 * Math.max(0.01, frena((t - 4) / 12)));
		mirar(lente, mez3([-190, -560, 400], [-50, -520, 330], k), v3(0, 0, 10), 34, 0.66, mez(0.05, -0.02, k));
		return cielo(dir, {bruma: 0.0004});
	}};
};

export const dMoto = (): Escena => {
	const {escena, lente, dir} = dia(90, [0, 0, 0]);
	reflejos(escena, 0.35);
	escena.add(pasto(mezcla(C.arena, C.naranja, 0.2)));
	const m = moto(C.hondo);
	m.scale.setScalar(1.6);
	escena.add(m);
	for (const [x, y, t, p] of [[-90, 150, C.hondo, C.blanco], [-10, 170, C.ladrillo, C.solClaro], [80, 160, C.naranja, C.blanco]] as const) en(escena, casa(p, t), x, y, 2.6, 0.1);
	arboleda(escena, [[-50, 190, 2], [36, 200, 2.2], [130, 190, 2], [-140, 170, 2]]);
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(260, 231, (a, b) => [-110 + a * 240, 26 + b * 70])), 1.4));
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const a = mez(0.95, 0.35, suave(k));
		mirar(lente, v3(Math.sin(a) * 96, -Math.cos(a) * 96, mez(12, 22, k)), v3(0, 0, 14), 40, 0.67, mez(-0.03, 0.01, k));
		return cielo(dir, {foco: 88, apertura: 12});
	}};
};

export const dAlquiler = (): Escena => {
	const {escena, lente, dir} = dia(170, [0, 10, 0]);
	escena.add(pasto());
	const m = mAlquiler();
	m.scale.setScalar(1.5);
	m.position.z = -8.6;
	escena.add(m);
	arboleda(escena, [[-110, 90, 2], [-40, 120, 2.2], [40, 118, 2], [120, 90, 2.3]]);
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(500, 241, (a, b) => {
		const x = -160 + a * 320, y = -130 + b * 220;
		return Math.abs(x) < 82 && Math.abs(y) < 62 ? null : [x, y];
	})), 1.4));
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		mirar(lente, mez3([-90, -226, 30], [-40, -236, 48], k), v3(-4, 0, mez(30, 28, k)), 34, 0.68);
		return cielo(dir, {foco: 235, apertura: 3});
	}};
};

export const mesaGeo = (g: THREE.Object3D, w: number, d: number, z: number) => {
	const n = 6;
	for (let i = 0; i < n; i++) poner(g, new THREE.BoxGeometry(w, d / n - 0.7, 3), mat(mezcla(C.ladrillo, C.solClaro, 0.42 + 0.12 * az(i, 9)), {roughness: 0.55}), 0, -d / 2 + (d / n) * (i + 0.5), z - 1.5);
};
export const dHerramientas = (): Escena => {
	const {escena, lente, dir} = dia(110, [0, 0, 0]);
	reflejos(escena, 0.3);
	escena.add(pasto());
	const m = mHerramientas();
	m.position.z = -6;
	escena.add(m);
	en(escena, casa(C.blanco, C.hondo), -120, 220, 3, 0.1);
	arboleda(escena, [[60, 200, 2.2], [130, 170, 2], [-150, 200, 2.2]]);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		mirar(lente, mez3([44, -142, 44], [6, -148, 58], suave(k)), v3(3, -2, 14), 36, 0.67, mez(0.03, -0.01, k));
		return cielo(dir, {foco: 146, apertura: 8});
	}};
};

export const dCampo = (): Escena => {
	const {escena, lente, dir} = dia(230, [0, 30, 0]);
	escena.add(pasto(mezcla(C.sol, C.monte, 0.35)));
	const g = new THREE.Group();
	const tr = tractor(C.hondo);
	tr.position.x = 20;
	g.add(tr, sembradora());
	g.scale.setScalar(2);
	escena.add(g);
	escena.add(claras(copias(mata(9, 9, TRIGO, 0.5), regar(4200, 251, (a, b) => [-380 + a * 760, 44 + b * 230])), 1.5));
	const vs = [[-34, -62, 0.5], [16, -78, -0.3], [62, -58, 2.9]].map(([x, y, r], i) => {
		const v = vaca(i);
		en(escena, v, x, y, 1.8, r);
		return v;
	});
	escena.add(claras(copias(mata(9, 4, YUYO, 0.9), regar(900, 254, (a, b) => [-160 + a * 320, -30 - b * 90], 0.6)), 1.8));
	arboleda(escena, Array.from({length: 30}, (_, i) => [-460 + i * 32, 420 + az(i, 7) * 40, 1.8 + az(i, 8)]));
	const mo = molino();
	mo.scale.setScalar(2.4);
	mo.position.set(-82, 150, 0);
	escena.add(mo);
	const p = polvo(escena, 18, SENDA, 50);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const x = -50 + t * 0.9;
		g.position.x = x;
		tr.userData.rodar(t * 0.45);
		mo.userData.girar(t * 1.4);
		vs.forEach((v) => v.userData.cabecear(t));
		p(t, 60, (n) => [-50 + n * 0.9 - 14, 6, 6], 0.28);
		mirar(lente, mez3([70, -190, 24], [28, -214, 36], k), mez3([6, 0, 24], [8, 0, 26], k), 34, 0.67);
		return cielo(dir, {foco: 190, apertura: 3});
	}};
};

// ---- Desparramados: el viento se lleva los avisos por arriba del pueblo ----
export const dDesparramo = async (): Promise<Escena> => {
	const ms = await papeles();
	const {escena, lente, dir} = dia(520, [0, 120, 0]);
	escena.add(campo());
	escena.add(claras(copias(arbolMonte(420, 3, 2.1), cortinas(5)), 1.8));
	for (let i = 0; i < 16; i++) en(escena, casa([C.blanco, C.solClaro][i % 2], [C.hondo, C.ladrillo, C.naranja][i % 3]), -170 + (i % 4) * 95 + az(i, 3) * 20, -40 + Math.floor(i / 4) * 85, 1.8, az(i, 4) * 0.6);
	const hs = hojas(escena, ms, 230, 25, 0.16);
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		hs.forEach((o, i) => {
			const v = frena((t + 6) / 60);
			const a = az(i, 261) * 6.28 + t * 0.006 * (az(i, 262) + 0.4), r = (30 + 330 * Math.sqrt(az(i, 263))) * mez(0.18, 1, v);
			o.position.set(Math.cos(a) * r + t * 0.5, 40 + Math.sin(a) * r * 0.95, mez(70, 26 + az(i, 264) * 190, v) + 7 * Math.sin(t * 0.09 + i));
			o.rotation.set(-0.5 + 0.9 * Math.sin(t * 0.055 + i * 1.7), 0.7 * Math.sin(t * 0.07 + i * 2.3), (az(i, 265) - 0.5) * 1.8 + 0.4 * Math.sin(t * 0.05 + i));
		});
		mirar(lente, mez3([-60, -470, 230], [40, -400, 250], k), mez3([0, 20, 70], [10, 40, 80], k), 32, 0.66, mez(-0.05, 0.04, k));
		return cielo(dir, {foco: 430, apertura: 7, bruma: 0.0003});
	}};
};

// ---- Grupos, Marketplace y estados: tres celulares gigantes en el campo ----
const pantallas = async () => {
	const fs = await lasFotos();
	const W = 744, H = 1368;
	const verde = mezcla(C.monte, C.blanco, 0.72);
	const nueva2 = (fondo: string, tit: string) => {
		const [c, x] = lienzo(W, H);
		x.fillStyle = fondo;
		x.fillRect(0, 0, W, H);
		x.fillStyle = C.hondo;
		x.fillRect(0, 0, W, 190);
		x.fillStyle = C.blanco;
		x.font = '800 76px Manrope';
		x.textBaseline = 'middle';
		x.fillText(tit, 48, 112);
		return [c, x] as const;
	};
	const [a, x] = nueva2(mezcla(C.arena, C.solClaro, 0.3), 'Grupos');
	[[40, 230, 0, 0], [330, 640, 1, 4], [40, 1050, 0, 7]].forEach(([px, py, mio, f], i) => {
		x.fillStyle = mio ? verde : C.blanco;
		redondo(x, px, py, 374, 380, 34);
		x.fill();
		x.save();
		redondo(x, px + 18, py + 18, 338, 240, 22);
		x.clip();
		x.drawImage(fs[f], px + 18, py + 18, 338, 240);
		x.restore();
		x.fillStyle = GRIS;
		redondo(x, px + 24, py + 284, 290 - i * 40, 26, 13);
		x.fill();
		redondo(x, px + 24, py + 326, 180, 22, 11);
		x.fill();
	});
	const [b, y] = nueva2(C.arena, 'Marketplace');
	for (let i = 0; i < 6; i++) dibujarAviso(y, fs[(i * 5 + 1) % fs.length], 30 + (i % 2) * 352, 226 + Math.floor(i / 2) * 412, 332, i);
	const [c, z] = nueva2(C.blanco, 'Estados');
	for (let i = 0; i < 5; i++) {
		const cy = 312 + i * 218;
		z.lineWidth = 13;
		z.strokeStyle = i < 4 ? C.monte : GRIS;
		for (let s = 0; s < i + 2; s++) {
			const p = (Math.PI * 2) / (i + 2);
			z.beginPath();
			z.arc(136, cy, 88, s * p + 0.09, (s + 1) * p - 0.09);
			z.stroke();
		}
		z.save();
		z.beginPath();
		z.arc(136, cy, 71, 0, 7);
		z.clip();
		z.drawImage(fs[(i * 3 + 2) % fs.length], 36, cy - 71, 203, 142);
		z.restore();
		z.fillStyle = mezcla(GRIS, C.gris, 0.35);
		redondo(z, 270, cy - 42, 340 - (i % 3) * 60, 32, 16);
		z.fill();
		z.fillStyle = GRIS;
		redondo(z, 270, cy + 16, 230, 24, 12);
		z.fill();
	}
	return [a, b, c].map(textura);
};
export const CELUS = [0, 38, 82]; // cuándo la cámara está en cada uno
export const dCelulares = async (): Promise<Escena> => {
	const [ps, ms] = await Promise.all([pantallas(), papeles()]);
	const {escena, lente, dir} = dia(330, [0, 20, 0]);
	escena.add(pasto());
	const SEP = 122;
	const cs = ps.map((map, i) => {
		const g = new THREE.Group();
		parada(g, 62, 112, 9, 7, 0, 0, C.tinta);
		const p = new THREE.Mesh(new THREE.PlaneGeometry(56, 103).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map, roughness: 0.35, emissive: C.blanco, emissiveMap: map, emissiveIntensity: 0.32}));
		p.position.set(0, -3.7, 56);
		g.add(p);
		g.position.set((i - 1) * SEP, i === 1 ? 14 : 0, 0);
		g.rotation.set(-0.07, 0, [0.16, 0, -0.16][i]);
		escena.add(g);
		return g;
	});
	const hs = hojas(escena, ms, 39, 19, 0.12);
	escena.add(claras(copias(mata(12, 5, FLORES, 0.8), regar(1500, 271, (a, b) => [-300 + a * 600, -130 + b * 260])), 1.4));
	arboleda(escena, Array.from({length: 22}, (_, i) => [-400 + i * 37, 230 + az(i, 7) * 90, 2 + az(i, 8)]));
	for (const [px, py] of [[-60, 150], [70, 170], [190, 140], [-190, 160]]) en(escena, casa(C.blanco, C.hondo), px, py, 2.4, 0.2);
	return {escena, lente, mover: (t, dur) => {
		const q = suave((t - CELUS[1] + 7) / 14) + suave((t - CELUS[2] + 7) / 14);
		const x = (q - 1) * SEP;
		cs.forEach((g, i) => (g.position.z = 1.6 * Math.sin(t * 0.08 + i)));
		hs.forEach((o, i) => {
			const c = i % 3;
			const s = t - CELUS[c] - 2 - Math.floor(i / 3) * 2.6;
			const v = frena(s / 44);
			const a = (Math.floor(i / 3) / 13) * 6.28 + c;
			const base = cs[c].position;
			o.visible = s > 0;
			o.position.set(base.x + Math.cos(a) * 64 * v, base.y + 8 - 26 * v * az(i, 5), 58 + Math.sin(a) * 62 * v + 3 * Math.sin(t * 0.1 + i));
			o.rotation.set(0.35 * Math.sin(t * 0.06 + i), 0.5 * Math.sin(t * 0.05 + i * 2), 0.6 * Math.sin(i * 3 + t * 0.04));
			o.scale.setScalar(Math.max(0.01, 0.35 + 0.65 * v));
		});
		mirar(lente, v3(x + mez(-16, 16, t / dur), -205, 70), v3(x, 0, 55), 31, 0.68, 0.02 * Math.sin(t * 0.05));
		return cielo(dir, {foco: 205, apertura: 4});
	}};
};

// ---- Dos días: la soga de avisos, el sol que pasa dos veces y el viento ----
export const dSoga = async (): Promise<Escena> => {
	const ms = await papeles();
	const {escena, lente, luz, hemi} = dia(200, [0, 0, 20]);
	escena.add(pasto());
	const n = 7;
	const z0 = (x: number) => 64 - 7 * (1 - (x / 100) ** 2);
	for (const l of [-1, 1]) {
		barra(escena, [l * 100, 0, 0], [l * 100, 0, 70], 2.2, C.ladrillo);
		barra(escena, [l * 100, -14, 66], [l * 100, 14, 66], 1.4, C.ladrillo);
	}
	for (let i = 0; i < 24; i++) {
		const a = -100 + (i * 200) / 24, b = a + 200 / 24;
		barra(escena, [a, 0, z0(a)], [b, 0, z0(b)], 0.35, C.arena);
	}
	const hs = hojas(escena, ms, n, 23, 0.1);
	const br = hs.map((_, i) => {
		const x = (i - (n - 1) / 2) * 27;
		const g = new THREE.Group();
		for (const l of [-6, 6]) caja(g, 1.6, 2.2, 5.5, l, 0, -3.4, C.naranja);
		g.position.set(x, 0, z0(x));
		escena.add(g);
		return x;
	});
	escena.add(claras(copias(mata(12, 5, FLORES, 0.8), regar(1500, 281, (a, b) => [-260 + a * 520, -130 + b * 260])), 1.4));
	arboleda(escena, Array.from({length: 22}, (_, i) => [-400 + i * 37, 260 + az(i, 7) * 60, 2 + az(i, 8)]));
	en(escena, casa(C.blanco, C.hondo), -58, 150, 3, 0.2);
	const sale = [30, 14, 48, 22, 200, 40, 34]; // queda uno solo
	const f0 = luz.intensity, h0 = hemi.intensity;
	const tibio = new THREE.Color(C.naranja), claro = new THREE.Color(mezcla(C.solClaro, C.blanco, 0.5));
	return {escena, lente, mover: (t, dur) => {
		const d = ((t + 4) / 34) % 1; // un día cada 34 cuadros
		const a = Math.PI * mez(0.1, 0.9, d);
		const alto = Math.sin(a);
		const s = v3(-Math.cos(a), -0.45, 0.25 + alto).normalize();
		luz.position.copy(s).multiplyScalar(440).add(luz.target.position);
		luz.color.copy(tibio).lerp(claro, suave((alto - 0.3) * 2));
		const fz = 0.55 + 0.45 * suave((alto - 0.3) * 1.8);
		luz.intensity = f0 * fz;
		hemi.intensity = h0 * fz;
		hs.forEach((o, i) => {
			const v = Math.max(0, t - sale[i]);
			o.position.set(br[i] + v * v * 0.055 + v * 0.8, -v * 1.1, z0(br[i]) - 16 + v * 0.9 * Math.sin(i + 1) + 6 * Math.sin(v * 0.2) - v * v * 0.006);
			o.rotation.set(0.16 * Math.sin(t * 0.33 + i) + v * 0.07, v * 0.045, 0.1 * Math.sin(t * 0.25 + i * 2) + v * 0.05);
		});
		const k = t / dur;
		mirar(lente, mez3([-46, -205, 40], [22, -195, 46], k), mez3([-8, 0, 46], [14, 0, 48], k), 30, 0.63);
		return cielo(s.toArray() as V3, {nivel: 1.35 * fz, horizonte: mezcla(mezcla(C.naranja, C.solClaro, 0.4), mezcla(C.solClaro, C.blanco, 0.55), suave((alto - 0.3) * 2)), foco: 203, apertura: 4});
	}};
};

// ---- Ordenados por pueblo, y después el recorrido por los pueblos ----
const alturaMazo = 1.25;
const pueblosDia = async (escena: THREE.Scene, cada: number, letra: number) => {
	const ms = await papeles();
	const canto = mat(C.blanco);
	const geo = new THREE.BoxGeometry(17, 20.7, 0.9);
	return PUEBLOS.map(([n, a, b, dx, dy], p) => {
		const g = new THREE.Group();
		g.position.set(...enMapa(a, b), 8);
		const cartas = Array.from({length: cada}, (_, i) => {
			const tapa = (ms[(p * 5 + i) % ms.length] as THREE.MeshStandardMaterial).clone();
			tapa.transparent = false;
			tapa.alphaTest = 0;
			const o = new THREE.Mesh(geo, [canto, canto, canto, canto, tapa, canto]);
			o.castShadow = o.receiveShadow = true;
			g.add(o);
			return o;
		});
		const r = rotuloDia(n, letra);
		r.position.set(Math.sign(dx) * 2 + dx * 0.25, dy > 5 ? 23 : -19, 6);
		g.add(r);
		const anillo = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 60), new THREE.MeshBasicMaterial({color: C.hondo, transparent: true, opacity: 0, depthWrite: false}));
		anillo.position.z = 0.6;
		g.add(anillo);
		escena.add(g);
		return {g, cartas, r, p, anillo};
	});
};
export const dOrdenados = async (): Promise<Escena> => {
	const {escena, lente, dir} = await mapaDia(260, [-20, 0, 0]);
	const ps = await pueblosDia(escena, 7, 10.5);
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur);
		ps.forEach(({cartas, r, p}) => {
			cartas.forEach((o, i) => {
				const v = suave((t - 6 - i * 4.5 - p * 2.5) / 28);
				const s = p * 31 + i;
				const a = az(s, 291) * 6.28 + t * 0.012, R = 50 + 110 * az(s, 292);
				const w = 1 - v;
				o.position.set(Math.cos(a) * R * w - ps[p].g.position.x * w * 0.6, Math.sin(a) * R * w - ps[p].g.position.y * w * 0.6, mez(1 + i * alturaMazo, 34 + 90 * az(s, 293), w));
				o.rotation.set(w * (0.7 + Math.sin(t * 0.06 + s)), w * Math.sin(t * 0.07 + s * 2), w * 3 * (az(s, 294) - 0.5) + (az(s, 295) - 0.5) * 0.12);
			});
			r.material.opacity = suave((t - 24 - p * 3) / 12);
		});
		mirar(lente, mez3([-90, -330, 330], [-4, -262, 356], k), mez3([-24, 4, 10], [-24, 10, 0], k), 35, 0.67, mez(-0.05, 0.02, k));
		return cielo(dir, {bruma: 0.0002, foco: 430, apertura: 0});
	}};
};

const ORDEN = [1, 2, 3, 0]; // Du Graty, Santa Sylvina, Charata, Villa Ángela
export const RECORRIDO = {salen: [2, 30, 80, 104], zona: 154, junto: 194};
export const dRecorrido = async (): Promise<Escena> => {
	const {escena, lente, dir} = await mapaDia(260, [-20, 0, 0]);
	const ps = await pueblosDia(escena, 7, 9);
	const centro = (i: number): [number, number] => [ps[i].g.position.x, ps[i].g.position.y];
	const tramos = [0, 1, 2].map((i) => arco(centro(ORDEN[i]), centro(ORDEN[i + 1]), 26, C.hondo, 1.1, 1.3));
	const LUGAR: [number, number] = [-22, -6];
	const union = ps.map((_, i) => arco(centro(i), LUGAR, 40, C.hondo, 1.1, 1));
	[...tramos, ...union].forEach((x) => {
		x.o.castShadow = true;
		escena.add(x.o);
	});
	const radar = simbolo();
	radar.position.set(...LUGAR, 40);
	escena.add(radar);
	const {salen, zona, junto} = RECORRIDO;
	const lugares = ORDEN.map((i) => centro(i));
	return {escena, lente, mover: (t, dur) => {
		let x = lugares[0][0], y = lugares[0][1];
		for (let i = 1; i < 4; i++) {
			const v = suave((t - salen[i] + 10) / 22);
			x = mez(x, lugares[i][0], v);
			y = mez(y, lugares[i][1], v);
		}
		const z = suave((t - zona + 8) / 34);
		const salto = [1, 2, 3].reduce((s, i) => s + Math.sin(Math.PI * Math.min(1, Math.max(0, (t - salen[i] + 10) / 22))), 0);
		const D = mez(140 + 24 * salto, 330, z);
		const c = v3(mez(x, -20, z), mez(y, 8, z), mez(6, 10, z));
		const g = mez(-0.35, 0.3, t / dur) * (1 - z) + 0.04 * z;
		mirar(lente, v3(c.x + Math.sin(g) * D * 0.72, c.y - Math.cos(g) * D * 0.8, c.z + D * mez(0.72, 1.02, z)), c, 34, 0.67);
		tramos.forEach((o, i) => o.dibujar(suave((t - salen[i + 1] + 12) / 20)));
		ps.forEach(({cartas, r, p, anillo}) => {
			const i = ORDEN.indexOf(p);
			const n = i < 0 ? zona + (p - 4) * 5 : salen[i];
			const s = frena((t - n + 3) / 12);
			cartas.forEach((o, j) => {
				o.position.set(0, 0, 1 + j * alturaMazo * (1 + 1.2 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - n) / 18)))));
				o.rotation.z = (az(p * 31 + j, 295) - 0.5) * 0.14;
				o.scale.setScalar(0.7 + 0.3 * s);
			});
			r.scale.set(9 * 6.83 * (0.001 + s * mez(1, 1.25, z)), 9 * s * mez(1, 1.25, z) + 0.001, 1);
			r.material.opacity = 1 - suave((t - junto - 6) / 12);
			const u = Math.min(1, Math.max(0, (t - n) / 26));
			anillo.scale.setScalar(10 + u * 34);
			(anillo.material as THREE.MeshBasicMaterial).opacity = u > 0 ? 1 - u : 0;
		});
		union.forEach((o, i) => o.dibujar(suave((t - junto + 4 - i * 2) / 20)));
		const q = frena((t - junto - 12) / 16);
		radar.scale.setScalar(Math.max(0.001, q * 0.72));
		radar.rotation.set(-0.75, 0, mez(-1.2, 0, q), 'ZYX');
		radar.position.z = 44 + 2 * Math.sin(t * 0.1);
		return cielo(dir, {bruma: 0.0002, foco: D * 1.1, apertura: mez(4, 0, z)});
	}};
};

// El símbolo del logo, en volumen y a pleno sol
export const simbolo = () => {
	const g = new THREE.Group();
	for (const [n, r, e, col] of [[10, 47, 5.8, C.sol], [6, 30, 7.4, C.naranja]] as const) for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 + (n === 6 ? 0 : Math.PI / 2);
		const o = new THREE.Mesh(new THREE.SphereGeometry(e, 24, 16), new THREE.MeshStandardMaterial({color: col, roughness: 0.4, emissive: col, emissiveIntensity: 0.25}));
		o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
		o.scale.y = 0.4;
		o.castShadow = true;
		g.add(o);
	}
	([[13, C.tinta], [11, C.blanco], [7.5, C.tinta]] as const).forEach(([e, col], i) => {
		const o = new THREE.Mesh(new THREE.SphereGeometry(e, 28, 18), new THREE.MeshStandardMaterial({color: col, roughness: 0.4}));
		o.scale.y = 0.4;
		o.position.y = -i * 2;
		o.castShadow = true;
		g.add(o);
	});
	return g;
};

// ---- El precio a la vista y los datos escritos: un aviso real de Coronel Du Graty ----
const AW = 60, AH = 84; // aviso grande
export const dFicha = async (): Promise<Escena> => {
	const d = (await (await fetch(staticFile('data/avisos.json'))).json()).escenas[0];
	const av = d.avisos[0];
	const [c, x] = lienzo(1200, 1680);
	x.fillStyle = C.blanco;
	redondo(x, 0, 0, 1200, 1680, 70);
	x.fill();
	x.save();
	redondo(x, 60, 60, 1080, 756, 44);
	x.clip();
	x.drawImage((await lasFotos())[0], 60, 60, 1080, 756);
	x.restore();
	x.textBaseline = 'alphabetic';
	x.fillStyle = C.tinta;
	x.font = '800 118px Manrope';
	x.fillText(av.tipo, 76, 1010);
	x.fillStyle = C.ladrillo;
	x.font = '700 62px Inter';
	x.fillText(d.pueblo, 76, 1104);
	x.fillStyle = C.tinta;
	x.font = '500 62px Inter';
	const renglones: string[] = [];
	let r = '';
	for (const p of av.detalle.split(' ')) {
		if (x.measureText(r + ' ' + p).width > 1030) {
			renglones.push(r);
			r = p;
		} else r = r ? r + ' ' + p : p;
	}
	renglones.push(r);
	renglones.forEach((t, i) => x.fillText(t, 76, 1250 + i * 104));
	const {escena, lente, dir} = dia(120, [0, 0, 30], [-0.5, -0.75, 0.6]);
	reflejos(escena, 0.25);
	escena.add(pasto());
	mesaGeo(escena, 190, 74, 0);
	const g = new THREE.Group();
	const map = textura(c);
	const hoja = new THREE.Mesh(new THREE.PlaneGeometry(AW, AH).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map, roughness: 0.75, transparent: true, alphaTest: 0.5, emissive: C.blanco, emissiveMap: map, emissiveIntensity: 0.1}));
	hoja.position.set(0, -1.05, AH / 2);
	hoja.receiveShadow = true;
	g.add(hoja);
	parada(g, AW, AH, 3.5, 1.8, 0, 0, C.arena);
	// Subrayados que se dibujan al leer
	const rayas = [...renglones.keys()].map((i) => {
		x.font = '500 62px Inter';
		const w = (x.measureText(renglones[i]).width / 1200) * AW;
		const o = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, 0.9).translate(w / 2, 0, 0), luzPura(C.naranja, 1.3));
		o.position.set(-AW / 2 + (76 / 1200) * AW, -1.3, AH - ((1250 + i * 104 + 24) / 1680) * AH);
		g.add(o);
		return o;
	});
	// Etiqueta con el precio, colgada de la esquina
	const [ce, e] = lienzo(1000, 520);
	e.fillStyle = C.hondo;
	redondo(e, 0, 0, 1000, 520, 80);
	e.fill();
	e.fillStyle = C.blanco;
	e.textAlign = 'center';
	e.font = '800 200px Manrope';
	e.fillText('$' + av.precio.toLocaleString('es-AR').replace(/,/g, '.'), 500, 290, 900);
	e.font = '700 92px Inter';
	e.fillText('por mes', 500, 425);
	const et = new THREE.Group();
	const mt = textura(ce);
	const cara = new THREE.Mesh(new THREE.PlaneGeometry(44, 22.9).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({map: mt, roughness: 0.5, transparent: true, alphaTest: 0.5, emissive: C.blanco, emissiveMap: mt, emissiveIntensity: 0.18}));
	cara.position.set(0, 0, -15);
	cara.castShadow = true;
	et.add(cara);
	barra(et, [-8, 0.2, -4], [0, 0.4, 2], 0.3, C.ladrillo);
	barra(et, [8, 0.2, -4], [0, 0.4, 2], 0.3, C.ladrillo);
	et.position.set(7, -5, AH * 0.8);
	g.add(et);
	g.rotation.x = -0.09;
	escena.add(g);
	en(escena, casa(C.blanco, C.hondo), -74, 170, 3, 0.2);
	arboleda(escena, [[60, 190, 2.2], [0, 210, 2.3], [130, 160, 2], [-150, 200, 2.2]]);
	return {escena, lente, mover: (t, dur) => {
		const q = suave((t - 48) / 14);
		et.rotation.y = 0.5 * Math.exp(-t * 0.055) * Math.cos(t * 0.24);
		et.position.z = AH * 0.8 + 45 * q;
		rayas.forEach((o, i) => (o.scale.x = Math.max(0.001, suave((t - 60 - i * 13) / 14))));
		const k = t / dur;
		mirar(lente, v3(mez(mez(-34, -16, t / 50), mez(18, 6, k), q), mez(-122, -114, q), mez(60, 26, q)), v3(mez(1, 0, q), 0, mez(49, 5, q)), 38, mez(0.68, 0.76, q), mez(0.04, -0.01, k));
		return cielo(dir, {foco: mez(120, 116, q), apertura: 7});
	}};
};

// ---- Encontrar lo que buscás: uno se levanta entre todos ----
export const dEncontrar = async (): Promise<Escena> => {
	const ms = await papeles();
	const {escena, lente, dir} = dia(300, [0, 60, 0]);
	escena.add(pasto());
	const COLS = 11, FILAS = 13;
	const hs = hojas(escena, ms, COLS * FILAS, 24, 0.02);
	const pos = hs.map((o, i) => {
		const x = ((i % COLS) - (COLS - 1) / 2) * 30, y = (Math.floor(i / COLS) - 4) * 37;
		o.rotation.x = -Math.PI / 2 + 0.12;
		return [x, y] as const;
	});
	const elegido = 4 * COLS + 5;
	const an = new THREE.Mesh(new THREE.TorusGeometry(24, 1.3, 14, 80).rotateX(Math.PI / 2), luzPura(C.hondo, 1.3));
	escena.add(an);
	arboleda(escena, Array.from({length: 18}, (_, i) => [-330 + i * 38, 360 + az(i, 7) * 60, 2 + az(i, 8)]));
	return {escena, lente, mover: (t, dur) => {
		const v = suave((t - 5) / 20);
		hs.forEach((o, i) => {
			const [x, y] = pos[i];
			const d = Math.hypot(x, y);
			o.position.set(x, y, 3 + 5 * Math.exp(-(((d - t * 11) / 34) ** 2)));
			if (i === elegido) {
				o.position.z = mez(3, 42, v);
				o.rotation.set(mez(-Math.PI / 2 + 0.12, -0.12, v), 0, (1 - v) * 1.2);
				o.scale.setScalar(1 + 0.75 * v);
			}
		});
		an.position.set(0, 2, 42);
		an.scale.setScalar(Math.max(0.001, frena((t - 18) / 12)) * 1.22);
		mirar(lente, mez3([-40, -200, 150], [6, -178, 92], suave(t / dur)), mez3([0, 0, 14], [0, 0, 38], v), 34, 0.68);
		return cielo(dir, {foco: 195, apertura: 6});
	}};
};

// ---- La tarde libre: el celu boca abajo en la mesa y la vida atrás ----
export const dTarde = (): Escena => {
	const {escena, lente, dir} = dia(230, [0, 90, 0], [-0.7, -0.35, 0.6]);
	reflejos(escena, 0.25);
	escena.add(pasto());
	const m = new THREE.Group();
	mesaGeo(m, 130, 50, 26);
	const cel = new THREE.Group();
	parada(cel, 15, 30, 2.4, 1.7, 0, 0, C.tinta);
	caja(cel, 5, 0.4, 5, -3.2, -1.1, 22, C.gris);
	cel.rotation.set(-Math.PI / 2, 0, 0.45, 'ZYX');
	cel.position.set(-18, -14, 27.2);
	m.add(cel);
	// Mate y termo
	poner(m, new THREE.SphereGeometry(4.3, 28, 20), mat(C.ladrillo, {roughness: 0.4}), 17, 0, 30).scale.z = 1.1;
	poner(m, new THREE.CylinderGeometry(3.3, 3.6, 1.6, 28).rotateX(Math.PI / 2), mat(mezcla(C.arena, C.gris, 0.3), {metalness: 0.7, roughness: 0.25}), 17, 0, 34.2);
	barra(m, [17.5, 0, 33], [22, 1, 42], 0.45, mezcla(C.arena, C.gris, 0.2));
	poner(m, new THREE.CylinderGeometry(4.4, 4.4, 24, 32).rotateX(Math.PI / 2), mat(C.hondo, {roughness: 0.3, metalness: 0.2}), 31, 7, 38);
	poner(m, new THREE.CylinderGeometry(3.4, 4, 5, 32).rotateX(Math.PI / 2), mat(C.tinta, {roughness: 0.4}), 31, 7, 52.4);
	m.position.set(0, -52, 0);
	escena.add(m);
	en(escena, casa(C.blanco, C.hondo), -62, 190, 3.4, 0.25);
	const uno = persona(C.naranja, C.monte, true), dos = persona(C.monte, C.sol, true);
	en(escena, uno, -20, 78, 3.4, 0.12);
	en(escena, dos, 22, 92, 2.6, -0.2);
	arboleda(escena, [[66, 190, 2.4], [130, 230, 2.4], [10, 270, 2.4], [-170, 260, 2.4], [190, 200, 2.2]]);
	escena.add(claras(copias(mata(12, 4, FLORES, 0.8), regar(900, 301, (a, b) => [-190 + a * 380, -10 + b * 190])), 1.4));
	const pel = poner(escena, new THREE.SphereGeometry(6, 28, 20), mat(C.sol, {roughness: 0.5}), 0, 60, 6);
	return {escena, lente, mover: (t, dur) => {
		const q = suave((t - 18) / 22);
		uno.userData.saludar(t);
		dos.userData.saludar(t + 6);
		uno.position.z = 4 * Math.abs(Math.sin(t * 0.17));
		dos.position.z = 5 * Math.abs(Math.sin(t * 0.17 + 1));
		pel.position.set(4 + 14 * Math.sin(t * 0.06), 62, 6 + 26 * Math.abs(Math.sin(t * 0.13)));
		mirar(lente, mez3([-26, -150, 58], [6, -160, 54], t / dur), mez3([-4, -20, 34], [0, 0, 36], q), 36, 0.68);
		return cielo(dir, {foco: mez(100, 238, q), apertura: 12});
	}};
};

// ---- Eso es Chaco Al Toque: el símbolo del logo sobre el pueblo ----
export const dRadar = (): Escena => {
	const {escena, lente, dir} = dia(620, [0, 60, 0]);
	escena.add(campo());
	escena.add(claras(copias(arbolMonte(420, 3, 2.1), cortinas(5)), 1.8));
	for (let i = 0; i < 20; i++) en(escena, casa([C.blanco, C.solClaro][i % 2], [C.hondo, C.ladrillo, C.naranja][i % 3]), -115 + (i % 5) * 57, -100 + Math.floor(i / 5) * 62, 1.5, 0);
	const r = simbolo();
	escena.add(r);
	const ondas = [0, 1, 2].map(() => {
		const o = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 90), new THREE.MeshBasicMaterial({color: C.blanco, transparent: true, depthWrite: false}));
		o.position.z = 4;
		escena.add(o);
		return o;
	});
	return {escena, lente, mover: (t, dur) => {
		const k = t / dur;
		const a = mez(-0.45, 0.1, suave(k));
		const s = frena((t + 3) / 20);
		r.scale.setScalar(s * 1.75);
		r.rotation.set(0, 0, a + (1 - s) * 2);
		r.position.z = mez(50, 158, s) + 3 * Math.sin(t * 0.1);
		ondas.forEach((o, i) => {
			const u = ((t + i * 16) % 48) / 48;
			o.scale.setScalar(20 + u * 460);
			(o.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - u);
		});
		mirar(lente, v3(Math.sin(a) * 560, -Math.cos(a) * 560, mez(210, 260, k)), v3(0, 0, 112), 34, 0.65);
		return cielo(dir, {bruma: 0.0004});
	}};
};

// ---- Cierre: el camino al pueblo, con el sol de frente ----
export const dCierre = (): Escena => {
	const sol: V3 = [0.18, 1, 0.3];
	const {escena, lente, dir} = dia(300, [0, 120, 0], [-0.8, -0.1, 0.55], 3, 1.8);
	escena.add(pasto());
	const via = new THREE.Mesh(new THREE.PlaneGeometry(44, 3000), pasto(SENDA).material as THREE.Material);
	via.position.set(0, 1200, 0.3);
	via.receiveShadow = true;
	escena.add(via);
	for (let i = 0; i < 12; i++) {
		const l = i % 2 ? 1 : -1;
		en(escena, casa([C.blanco, C.solClaro, C.blanco][i % 3], [C.hondo, C.ladrillo, C.naranja, C.monte][i % 4]), l * (80 + 10 * az(i, 3)), 100 + Math.floor(i / 2) * 92, 2.3, -l * 0.95);
	}
	escena.add(claras(copias(mata(12, 5, FLORES, 0.8), regar(2400, 311, (a, b) => {
		const x = -260 + a * 520;
		return Math.abs(x) < 25 ? null : [x, -110 + b * 330];
	})), 1.5));
	arboleda(escena, Array.from({length: 26}, (_, i) => [(i % 2 ? 1 : -1) * (125 + az(i, 7) * 130), 40 + i * 24, 1.5 + az(i, 8)]));
	const mo = molino();
	mo.scale.setScalar(2);
	mo.position.set(-52, 40, 0);
	escena.add(mo);
	const p = persona(C.naranja, C.monte, true);
	en(escena, p, 34, -20, 2.5, -0.15);
	const ca = camioneta(C.hondo);
	ca.scale.setScalar(2);
	ca.rotation.z = -Math.PI / 2;
	escena.add(ca);
	const po = polvo(escena, 16, SENDA, 36);
	return {escena, lente, mover: (t, dur) => {
		const k = suave(t / dur);
		p.userData.saludar(t);
		mo.userData.girar(t * 1.4);
		const y = (n: number) => 330 - 300 * frena(n / 150);
		ca.position.set(-6, y(t), 0.4);
		po(t, 44, (n) => [-6, y(n) + 32, 5], 0.22);
		mirar(lente, mez3([10, -190, 26], [0, -215, 46], k), mez3([4, 40, 34], [0, 60, 46], k), 32, mez(0.72, 0.79, k));
		return cielo(sol, {foco: 190, apertura: 3, bruma: 0.0002, resplandor: C.solClaro});
	}};
};
