// Piezas 3D de la maqueta (local, concesionaria, casas y vehículos), dibujadas con three.js.
// Ejes de cada pieza: x = derecha, y = fondo, z = arriba. El frente mira hacia -y.
import * as THREE from 'three';
import {C, mezcla} from './marca';

export const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.75, ...extra});
export const VIDRIO = mezcla(C.tinta, C.arena, 0.22);
export const VIDRIO_CLARO = mezcla(C.monte, C.blanco, 0.68);

export const poner = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
	const o = new THREE.Mesh(geo, m);
	o.position.set(x, y, z);
	o.castShadow = true;
	o.receiveShadow = true;
	g.add(o);
	return o;
};
// Caja apoyada en z.
export const caja = (g: THREE.Object3D, w: number, d: number, h: number, x: number, y: number, z: number, color: string) =>
	poner(g, new THREE.BoxGeometry(w, d, h), mat(color), x, y, z + h / 2);

// Perfil (x, z) estirado a lo ancho (y), con bordes redondeados.
export const perfil = (pts: [number, number][], ancho: number, bisel = 0.35) => {
	const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
	const geo = new THREE.ExtrudeGeometry(s, {depth: ancho - bisel * 2, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 3});
	geo.translate(0, 0, -(ancho - bisel * 2) / 2);
	geo.rotateX(Math.PI / 2);
	return geo;
};

export const cartel = (texto: string, w: number, h: number, fondo: string, letra: string) => {
	const c = document.createElement('canvas');
	c.width = 1024;
	c.height = Math.round((1024 * h) / w);
	const x = c.getContext('2d')!;
	x.fillStyle = fondo;
	x.fillRect(0, 0, c.width, c.height);
	x.fillStyle = letra;
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	let t = c.height * 0.66;
	x.font = `800 ${t}px Manrope`;
	t *= Math.min(1, (c.width * 0.88) / x.measureText(texto).width);
	x.font = `800 ${t}px Manrope`;
	x.fillText(texto, c.width / 2, c.height * 0.53);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 8;
	const geo = new THREE.PlaneGeometry(w, h);
	geo.rotateX(Math.PI / 2);
	return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: tex}));
};

export const plataforma = (w: number, d: number) => {
	const g = new THREE.Group();
	const placa = (a: number, b: number, r: number, h: number, z: number, color: string) => {
		const s = new THREE.Shape();
		s.moveTo(-a / 2 + r, -b / 2);
		s.lineTo(a / 2 - r, -b / 2).quadraticCurveTo(a / 2, -b / 2, a / 2, -b / 2 + r);
		s.lineTo(a / 2, b / 2 - r).quadraticCurveTo(a / 2, b / 2, a / 2 - r, b / 2);
		s.lineTo(-a / 2 + r, b / 2).quadraticCurveTo(-a / 2, b / 2, -a / 2, b / 2 - r);
		s.lineTo(-a / 2, -b / 2 + r).quadraticCurveTo(-a / 2, -b / 2, -a / 2 + r, -b / 2);
		poner(g, new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: false, curveSegments: 10}), mat(color), 0, 0, z);
	};
	placa(w, d, 9, 5, 0, C.naranja);
	placa(w - 2.4, d - 2.4, 8, 1, 5, mezcla(C.arena, C.solClaro, 0.3));
	return g;
};

export const casa = (pared: string = C.blanco, techo: string = C.hondo) => {
	const g = new THREE.Group();
	caja(g, 24, 18, 12, 0, 0, 0, pared);
	poner(g, perfil([[-14.5, 0], [14.5, 0], [0, 9.5]], 22, 0.3), mat(techo), 0, 0, 12);
	caja(g, 3, 3, 7, 7, 4, 15, C.arena);
	caja(g, 5, 0.8, 8, 0, -9.2, 0, mezcla(C.ladrillo, C.tinta, 0.35));
	for (const x of [-7.5, 7.5]) {
		caja(g, 6, 0.6, 5.4, x, -9.1, 3.6, C.arena);
		caja(g, 4.8, 0.8, 4.2, x, -9.2, 4.2, VIDRIO_CLARO);
	}
	return g;
};

export const arbol = (alto = 1) => {
	const g = new THREE.Group();
	poner(g, new THREE.CylinderGeometry(0.7, 0.9, 6, 10).rotateX(Math.PI / 2), mat(C.ladrillo), 0, 0, 3);
	poner(g, new THREE.IcosahedronGeometry(4.6, 3), mat(C.monte), 0, 0, 9);
	poner(g, new THREE.IcosahedronGeometry(3.2, 3), mat(mezcla(C.monte, C.sol, 0.25)), 1.4, -1.4, 12);
	g.scale.setScalar(alto);
	return g;
};

export const ruedas = (g: THREE.Object3D, xs: number[], ancho: number, r: number) => {
	for (const x of xs)
		for (const l of [-1, 1]) {
			poner(g, new THREE.CylinderGeometry(r, r, 1.9, 28), mat(C.tinta), x, l * (ancho / 2 - 0.5), r);
			poner(g, new THREE.CylinderGeometry(r * 0.52, r * 0.52, 2.1, 20), mat(C.arena), x, l * (ancho / 2 - 0.45), r);
		}
};
const luces = (g: THREE.Object3D, adelante: number, atras: number, z: number, ancho: number) => {
	for (const l of [-1, 1]) {
		caja(g, 0.7, 2, 1.1, adelante, l * (ancho / 2 - 1.7), z, C.solClaro);
		caja(g, 0.7, 1.6, 1.2, atras, l * (ancho / 2 - 1.5), z, C.ladrillo);
	}
};

// Los vehículos miran hacia +x.
export const auto = (color: string = C.hondo) => {
	const g = new THREE.Group();
	const W = 10;
	poner(g, perfil([[-11.5, 1.8], [11.3, 1.8], [11.8, 4.2], [10.6, 5.6], [5, 6.3], [-9.8, 6.5], [-11.8, 5.6]], W, 0.5), mat(color, {roughness: 0.35}));
	poner(g, perfil([[-9.2, 6.4], [5.2, 6.4], [1.2, 10], [-6.4, 10]], W - 1.5, 0.35), mat(VIDRIO, {roughness: 0.15}));
	poner(g, perfil([[-6.6, 10.1], [1.4, 10.1], [0.9, 10.6], [-6, 10.6]], W - 1.4, 0.2), mat(color, {roughness: 0.35}));
	poner(g, perfil([[-2.9, 6.4], [-2.1, 6.4], [-2.1, 10.2], [-2.9, 10.2]], W - 1.1, 0.1), mat(color, {roughness: 0.35}));
	ruedas(g, [-7, 7], W, 2.3);
	luces(g, 12, -12, 4, W);
	return g;
};

export const camioneta = (color: string = C.monte) => {
	const g = new THREE.Group();
	const W = 11;
	const pintura = mat(color, {roughness: 0.35});
	poner(g, perfil([[-14, 2.8], [13.6, 2.8], [14, 6.6], [13, 7.6], [6.5, 8.2], [-3.6, 8.2], [-3.6, 5.2], [-14, 5.2]], W, 0.5), pintura);
	for (const l of [-1, 1]) caja(g, 10.6, 1, 3.4, -9, l * (W / 2 - 0.5), 5, color);
	caja(g, 1, W, 3.4, -14, 0, 5, color);
	poner(g, perfil([[-3.4, 8.2], [6.6, 8.2], [3.2, 12.4], [-2.8, 12.4]], W - 1.4, 0.35), mat(VIDRIO, {roughness: 0.15}));
	poner(g, perfil([[-3.2, 12.5], [3.4, 12.5], [2.9, 13.1], [-2.7, 13.1]], W - 1.3, 0.2), pintura);
	poner(g, perfil([[0, 8.2], [0.8, 8.2], [0.8, 12.6], [0, 12.6]], W - 1, 0.1), pintura);
	ruedas(g, [-8.8, 8.8], W, 2.9);
	luces(g, 14.3, -14.6, 5.4, W);
	return g;
};

export const cartelVenta = (texto = 'EN VENTA') => {
	const g = new THREE.Group();
	caja(g, 1.2, 1.2, 17, -9, 0, 0, C.ladrillo);
	caja(g, 1.2, 1.2, 17, 9, 0, 0, C.ladrillo);
	caja(g, 25, 1.4, 9.4, 0, 0, 9, C.blanco);
	const t = cartel(texto, 23.6, 8, C.hondo, C.blanco);
	t.position.set(0, -0.9, 13.7);
	g.add(t);
	return g;
};

const toldo = (g: THREE.Object3D, w: number, y: number, z: number) => {
	const n = 8;
	for (let i = 0; i < n; i++) {
		const o = poner(g, new THREE.BoxGeometry(w / n, 8, 0.9), mat(i % 2 ? C.blanco : C.naranja), -w / 2 + (w / n) * (i + 0.5), y - 3.4, z);
		o.rotation.x = 0.42;
	}
};

const inmobiliaria = () => {
	const g = new THREE.Group();
	g.add(plataforma(104, 78));
	const s = new THREE.Group();
	s.position.set(0, 0, 6);
	g.add(s);
	const l = new THREE.Group();
	l.position.set(-14, 14, 0);
	s.add(l);
	caja(l, 52, 26, 24, 0, 0, 0, C.arena);
	caja(l, 55, 29, 2.4, 0, 0, 24, C.blanco);
	caja(l, 21, 1, 13, -13, -13.1, 2.4, C.blanco);
	caja(l, 19, 1.4, 11, -13, -13.1, 3.4, VIDRIO_CLARO);
	caja(l, 21, 1, 13, 13, -13.1, 2.4, C.blanco);
	caja(l, 19, 1.4, 11, 13, -13.1, 3.4, VIDRIO_CLARO);
	// Fichas de propiedades en la vidriera
	for (const x of [-18.5, -13, -7.5, 7.5, 13, 18.5]) {
		caja(l, 4, 0.4, 5.4, x, -14, 6, C.blanco);
		caja(l, 3.2, 0.4, 2.4, x, -14.2, 8.4, x % 2 ? C.naranja : C.monte);
	}
	toldo(l, 52, -13, 18.5);
	caja(l, 50, 2.4, 11, 0, -15, 24, C.hondo);
	const t = cartel('INMOBILIARIA', 48, 9.4, C.hondo, C.blanco);
	t.position.set(0, -16.4, 29.5);
	l.add(t);
	const c1 = casa(C.blanco, C.ladrillo);
	c1.position.set(34, 12, 0);
	const c2 = casa(mezcla(C.solClaro, C.blanco, 0.3), C.hondo);
	c2.scale.setScalar(0.8);
	c2.position.set(33, -19, 0);
	const v = cartelVenta();
	v.scale.setScalar(0.8);
	v.position.set(7, -25, 0);
	const a1 = arbol();
	a1.position.set(-44, -14, 0);
	const a2 = arbol(0.8);
	a2.position.set(-33, -27, 0);
	s.add(c1, c2, v, a1, a2);
	return g;
};

const concesionaria = () => {
	const g = new THREE.Group();
	g.add(plataforma(104, 78));
	const s = new THREE.Group();
	s.position.set(0, 0, 6);
	g.add(s);
	const l = new THREE.Group();
	l.position.set(0, 18, 0);
	s.add(l);
	caja(l, 82, 28, 20, 0, 0, 0, C.arena);
	caja(l, 76, 1, 16, 0, -14.1, 1.5, VIDRIO_CLARO);
	for (let i = 0; i <= 5; i++) caja(l, 1.4, 1.6, 17, -38 + i * 15.2, -14.2, 1, C.blanco);
	caja(l, 88, 36, 3, 0, -3, 20, C.blanco);
	caja(l, 60, 2.4, 12, 0, -19, 22, C.monte);
	const t = cartel('CONCESIONARIA', 58, 10.4, C.monte, C.blanco);
	t.position.set(0, -20.3, 28);
	l.add(t);
	const autos: [THREE.Object3D, number, number, number][] = [
		[auto(C.hondo), -33, -17, -1.15],
		[camioneta(C.blanco), -11, -18, -1.15],
		[auto(C.sol), 12, -17, -1.15],
		[camioneta(C.ladrillo), 35, -18, -1.15],
	];
	for (const [a, x, y, r] of autos) {
		a.position.set(x, y, 0);
		a.rotation.z = r;
		s.add(a);
	}
	return g;
};

const vendedor = () => {
	const g = new THREE.Group();
	g.add(plataforma(104, 78));
	const s = new THREE.Group();
	s.position.set(0, 0, 6);
	g.add(s);
	const a = camioneta(C.hondo);
	a.scale.setScalar(2.15);
	a.position.set(-12, 11, 0);
	a.rotation.z = -0.42;
	const b = auto(C.monte);
	b.scale.setScalar(1.55);
	b.position.set(21, -17, 0);
	b.rotation.z = -0.5;
	const v = cartelVenta();
	v.scale.setScalar(1.15);
	v.position.set(-28, -24, 0);
	const t = arbol(1.1);
	t.position.set(40, 25, 0);
	s.add(a, b, v, t);
	return g;
};

export const LOCALES = [inmobiliaria, concesionaria, vendedor];

// Fichas chicas que se paran en los pueblos: cada una con su base.
export const ficha = (i: number, vehiculo: boolean) => {
	const g = new THREE.Group();
	const base = plataforma(40, 30);
	base.scale.z = 0.5;
	g.add(base);
	const p = vehiculo
		? i % 2
			? camioneta([C.hondo, C.blanco, C.sol][i % 3])
			: auto([C.monte, C.hondo, C.sol][i % 3])
		: casa([C.blanco, C.arena, mezcla(C.solClaro, C.blanco, 0.3)][i % 3], i % 2 ? C.ladrillo : C.hondo);
	p.position.z = 3;
	if (vehiculo) {
		p.scale.setScalar(1.25);
		p.rotation.z = -0.35;
	}
	g.add(p);
	return g;
};
