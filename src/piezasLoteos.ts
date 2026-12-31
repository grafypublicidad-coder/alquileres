// Piezas 3D de "Terreno en cuotas". Mismos ejes que piezas.ts: el frente mira hacia -y.
import * as THREE from 'three';
import {C, mezcla} from './marca';
import {arbol, caja, cartel, cartelVenta, casa, mat, poner} from './piezas';
import {PASTO, alambrado, base, en, persona} from './piezasCampo';
import {VEREDA, barra, parada} from './piezasVenta';

const METAL = mezcla(C.gris, C.arena, 0.55);
const ASFALTO = mezcla(C.gris, C.arena, 0.4);
const LOTE = mezcla(PASTO, C.solClaro, 0.5);
const RENGLON = mezcla(C.gris, C.arena, 0.55);
const tope = (x: number) => Math.min(1, Math.max(0, x));
const brota = (x: number) => {
	const t = tope(x) - 1;
	return Math.max(0.001, 1 + 2.7 * t * t * t + 1.7 * t * t);
};

const moneda = (r = 4.6) => {
	const g = new THREE.Group();
	poner(g, new THREE.CylinderGeometry(r, r, 1.5, 32).rotateX(Math.PI / 2), mat(C.sol, {roughness: 0.35}));
	poner(g, new THREE.CylinderGeometry(r * 0.76, r * 0.76, 1.8, 32).rotateX(Math.PI / 2), mat(C.naranja, {roughness: 0.35}));
	return g;
};
const estaca = (g: THREE.Object3D, x: number, y: number, alto = 9, color: string = C.hondo) => caja(g, 1.5, 1.5, alto, x, y, 0, color);
const banderin = (color: string) => {
	const g = new THREE.Group();
	barra(g, [0, 0, 0], [0, 0, 15], 0.5, C.blanco);
	const s = new THREE.Shape([new THREE.Vector2(0, 15), new THREE.Vector2(9, 12), new THREE.Vector2(0, 9)]);
	poner(g, new THREE.ExtrudeGeometry(s, {depth: 0.6, bevelEnabled: false}).rotateX(Math.PI / 2), mat(color));
	return g;
};
// Cartel con dos patas; el texto va al frente.
const arco = (texto: string, w: number, alto: number, h: number, color: string) => {
	const g = new THREE.Group();
	for (const l of [-1, 1]) caja(g, 2, 2, alto + h, l * (w / 2 - 2), 0, 0, METAL);
	caja(g, w, 2.4, h, 0, -0.6, alto, color);
	const t = cartel(texto, w - 1.6, h - 1.4, color, C.blanco);
	t.position.set(0, -2, alto + h / 2);
	g.add(t);
	return g;
};

// 1. El terreno soñado y el frasco de ahorros, que no se llena
const mQuiero = () => {
	const {g, s} = base(PASTO);
	const l = new THREE.Group();
	caja(l, 58, 46, 0.5, 0, 0, 0.6, LOTE);
	alambrado(l, [[-29, -23], [-29, 23], [29, 23], [29, -23]], 7);
	for (const [x, y] of [[-29, -23], [29, -23], [29, 23], [-29, 23]]) estaca(l, x, y, 11);
	en(l, cartelVenta('TERRENO'), 0, 4, 1.7);
	en(s, l, -14, 9);
	const p = persona(C.hondo, C.monte, true);
	en(s, p, -27, -21, 1.95, 0.2);
	en(s, arbol(1.3), -42, 27);
	const f = new THREE.Group();
	const vidrio = new THREE.MeshStandardMaterial({color: mezcla(C.monte, C.blanco, 0.8), transparent: true, opacity: 0.3, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false});
	const cuerpo = poner(f, new THREE.CylinderGeometry(12, 12, 36, 40, 1, true).rotateX(Math.PI / 2), vidrio, 0, 0, 18);
	cuerpo.castShadow = false;
	for (const z of [0.6, 36]) poner(f, new THREE.TorusGeometry(12, 0.8, 12, 48), mat(C.blanco), 0, 0, z);
	const lugares = [[-5, -3, 0.2], [5, -2, -0.15], [0, 5.4, 0.1], [-4, 3, -0.25], [4.6, 2.6, 0.2], [0, -5, -0.1], [-5, -1, 0.15], [4, -3.6, 0.2]];
	const monedas = lugares.map(([x, y, r], i) => {
		const m = moneda();
		m.position.set(x, y, 0);
		m.rotation.set(r, -r, 0);
		m.userData.z = 2 + Math.floor(i / 3) * 2.6 + (i % 3) * 0.5;
		f.add(m);
		return m;
	});
	en(s, f, 31, -17, 0.98);
	g.userData.mover = (t: number) => {
		p.userData.saludar(t);
		monedas.forEach((m, i) => {
			const k = tope((t - 14 - i * 6) / 11);
			m.visible = k > 0;
			m.position.z = m.userData.z + (1 - k * k) * 50;
		});
	};
	return g;
};

// 2. Du Graty: el lote sobre el acceso. Media superficie es la entrega; la otra mitad se completa con 18 baldosas, una por cuota.
export const PAGO = 78; // cuadro propio en que arranca la forma de pago
const mDuGraty = () => {
	const {g, s} = base(PASTO);
	caja(s, 98, 15, 0.7, 0, -28, 0, ASFALTO);
	for (let i = 0; i < 7; i++) caja(s, 8, 1.1, 0.2, -42 + i * 14, -28, 0.7, C.blanco);
	const l = new THREE.Group();
	const [W, D] = [66, 42];
	caja(l, W, D, 0.5, 0, 0, 0.6, LOTE);
	alambrado(l, [[-W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2]], 6);
	for (const [x, y] of [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]]) estaca(l, x, y, 12);
	const mitad = caja(l, W / 2 - 3, D - 4, 2.4, -W / 4, 0, 1, C.hondo);
	const cuotas: THREE.Object3D[] = [];
	const [cw, cd] = [(W / 2 - 3) / 6, (D - 4) / 3];
	for (let f = 0; f < 3; f++)
		for (let i = 0; i < 6; i++) {
			const c = new THREE.Group();
			caja(c, cw - 0.9, cd - 0.9, 2.4, 0, 0, 0, (i + f) % 2 ? C.sol : C.naranja);
			c.position.set(2 + cw * (i + 0.5), -(D - 4) / 2 + cd * (f + 0.5), 1);
			l.add(c);
			cuotas.push(c);
		}
	const venta = cartelVenta('EN VENTA');
	en(l, venta, 0, 0, 1.55);
	en(s, l, -2, 9);
	const cs = arco('ACCESO SUR', 34, 17, 9, C.monte);
	en(s, cs, 28, 33, 1.1, 0);
	en(s, arbol(1.5), -43, 22);
	const z0 = mitad.position.z;
	g.userData.mover = (t: number) => {
		const k = tope((t - PAGO) / 9);
		mitad.visible = k > 0;
		mitad.scale.x = brota(k);
		mitad.position.set(-W / 2 + 2 + ((W / 2 - 3) * mitad.scale.x) / 2, 0, z0);
		cuotas.forEach((c, i) => {
			const e = tope((t - PAGO - 22 - i * 2.2) / 7);
			c.visible = e > 0;
			c.scale.setScalar(brota(e));
			c.position.z = 1 + Math.sin(Math.PI * e) * 5;
		});
		// Con la forma de pago, el cartel se corre al fondo, sobre la mitad de la entrega.
		const v = tope((t - PAGO + 8) / 10);
		venta.position.y = v * v * (3 - 2 * v) * 17;
		venta.position.x = -v * v * (3 - 2 * v) * 16;
	};
	return g;
};

// 3. Villa Ángela: loteo nuevo, con calles y banderines que van apareciendo
const loteo = (g: THREE.Object3D) => {
	const tierra = mezcla(C.arena, C.ladrillo, 0.2);
	caja(g, 98, 11, 0.8, 0, -2, 0, tierra);
	caja(g, 10, 72, 0.8, 0, 0, 0, tierra);
	const banderas: THREE.Object3D[] = [];
	for (const [y, d] of [[-21, 25], [19.5, 29]])
		for (let i = 0; i < 6; i++) {
			const x = (i < 3 ? -42 : 12) + (i % 3) * 15;
			caja(g, 13.4, d, 0.7, x, y, 0.6, i % 2 ? LOTE : mezcla(PASTO, C.solClaro, 0.3));
			for (const a of [-1, 1]) for (const b of [-1, 1]) estaca(g, x + a * 6.4, y + (b * d) / 2, 4, C.blanco);
			const b = banderin([C.hondo, C.sol, C.monte][(i + (y > 0 ? 1 : 0)) % 3]);
			en(g, b, x - 2, y);
			banderas.push(b);
		}
	return (t: number) => banderas.forEach((b, i) => {
		b.scale.setScalar(brota((t - 8 - ((i * 5) % 12) * 2.2) / 9));
		b.rotation.z = 0.22 * Math.sin(t * 0.16 + i);
	});
};
const mVilla = () => {
	const {g, s} = base(PASTO);
	const flamear = loteo(s);
	en(s, arco('LOTES', 40, 15, 12, C.hondo), 0, 32);
	en(s, arbol(1.3), -45, 32);
	en(s, arbol(1.3), 45, 32);
	g.userData.mover = flamear;
	return g;
};

// 4. Las Breñas: un lote que guarda la proporción de 11 por 20, con sus medidas
const mBrenas = () => {
	const {g, s} = base(PASTO);
	const U = 2.55; // unidades por metro
	const [W, D] = [11 * U, 20 * U];
	const y0 = 3;
	caja(s, 98, 10, 0.8, 0, -31, 0, mezcla(C.arena, C.ladrillo, 0.2));
	for (const x of [-W - 1.5, W + 1.5]) {
		caja(s, W, D, 0.6, x, y0, 0.6, LOTE);
		for (const a of [-1, 1]) for (const b of [-1, 1]) estaca(s, x + (a * W) / 2, y0 + (b * D) / 2, 5, C.blanco);
	}
	const lote = new THREE.Group();
	caja(lote, W, D, 3, 0, 0, 0, C.solClaro);
	for (const a of [-1, 1]) for (const b of [-1, 1]) estaca(lote, (a * W) / 2, (b * D) / 2, 12);
	const cota = (texto: string, a: [number, number], b: [number, number], x: number, y: number) => {
		barra(lote, [a[0], a[1], 4], [b[0], b[1], 4], 0.6, C.hondo);
		for (const [p, q] of [[a, b], [b, a]]) poner(lote, new THREE.ConeGeometry(1.9, 4.4, 16), mat(C.hondo), p[0], p[1], 4).rotation.z = Math.atan2(p[1] - q[1], p[0] - q[0]) - Math.PI / 2;
		const placa = new THREE.Group();
		caja(placa, 14, 1.2, 10, 0, 0.8, -5, C.hondo);
		placa.add(cartel(texto, 14, 10, C.hondo, C.blanco));
		placa.rotation.x = -0.45;
		placa.position.set(x, y, 9.6);
		lote.add(placa);
		return placa;
	};
	const c1 = cota('11', [-W / 2 + 3, -D / 2 + 4], [W / 2 - 3, -D / 2 + 4], 0, -D / 2 + 4);
	const c2 = cota('20', [W / 2 - 4, -D / 2 + 9], [W / 2 - 4, D / 2 - 3], W / 2 - 5, 5);
	en(s, lote, 0, y0);
	en(s, arco('LOTEO DON JARA', 74, 16, 11, C.monte), 0, 33);
	en(s, casa(C.blanco, C.hondo), -W - 1.5, 10, 0.95);
	en(s, arbol(1.1), W + 6, 16);
	en(s, arbol(1.3), -46, 32);
	g.userData.mover = (t: number) => {
		lote.position.z = 0.6 + 3.4 * brota((t - 10) / 14);
		c1.scale.setScalar(brota((t - 18) / 9));
		c2.scale.setScalar(brota((t - 25) / 9));
	};
	return g;
};

// 5. La mensura: el plano del lote en un tablero, y el teodolito que lo midió
const mMensura = () => {
	const {g, s} = base(PASTO);
	const t = new THREE.Group();
	for (const x of [-23, 23]) caja(t, 2, 2, 52, x, 1.4, 0, C.ladrillo);
	parada(t, 62, 46, 2.5, 2, 0, 8, C.hondo);
	const c = document.createElement('canvas');
	c.width = 1160;
	c.height = 840;
	const x = c.getContext('2d')!;
	x.fillStyle = C.blanco;
	x.fillRect(0, 0, 1160, 840);
	x.fillStyle = C.tinta;
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.font = '800 116px Manrope';
	x.fillText('MENSURA', 580, 92);
	const pts: [number, number][] = [[250, 240], [760, 200], [800, 700], [230, 740]];
	x.fillStyle = mezcla(C.solClaro, C.blanco, 0.2);
	x.strokeStyle = C.hondo;
	x.lineWidth = 16;
	x.beginPath();
	pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
	x.closePath();
	x.fill();
	x.stroke();
	x.fillStyle = C.hondo;
	for (const [a, b] of pts) x.fillRect(a - 22, b - 22, 44, 44);
	x.strokeStyle = C.monte;
	x.lineWidth = 9;
	x.setLineDash([26, 18]);
	for (const [a, b] of [[[170, 260], [150, 730]], [[270, 800], [780, 762]]]) {
		x.beginPath();
		x.moveTo(a[0], a[1]);
		x.lineTo(b[0], b[1]);
		x.stroke();
	}
	x.setLineDash([]);
	// Norte
	x.fillStyle = C.monte;
	x.beginPath();
	x.moveTo(980, 250);
	x.lineTo(1040, 420);
	x.lineTo(980, 380);
	x.lineTo(920, 420);
	x.fill();
	x.font = '800 90px Manrope';
	x.fillText('N', 980, 490);
	x.fillStyle = RENGLON;
	for (const [i, w] of [200, 150, 180].entries()) x.fillRect(880, 590 + i * 54, w, 20);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 8;
	const hoja = new THREE.Mesh(new THREE.PlaneGeometry(58, 42).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({map: tex}));
	hoja.position.set(0, -1.3, 31);
	t.add(hoja);
	en(s, t, 8, 14);
	const te = new THREE.Group();
	for (let i = 0; i < 3; i++) {
		const a = (i / 3) * Math.PI * 2 + 0.5;
		barra(te, [Math.cos(a) * 7, Math.sin(a) * 7, 0], [0, 0, 20], 0.7, C.sol);
	}
	poner(te, new THREE.CylinderGeometry(3, 3, 1.6, 20).rotateX(Math.PI / 2), mat(C.tinta), 0, 0, 20.6);
	const cab = new THREE.Group();
	cab.position.z = 24.5;
	caja(cab, 5, 5, 7, 0, 0, -3, C.hondo);
	poner(cab, new THREE.CylinderGeometry(1.7, 1.7, 10, 20), mat(C.tinta), 0, 0, 1);
	poner(cab, new THREE.CylinderGeometry(1.3, 1.3, 10.4, 20), mat(C.solClaro), 0, 0, 1);
	te.add(cab);
	en(s, te, 31, -20, 1.15);
	const p = persona(C.naranja, C.monte, true);
	en(s, p, -34, -17, 2, 0.2);
	g.userData.mover = (q: number) => {
		p.userData.saludar(q);
		cab.rotation.z = 0.5 * Math.sin(q * 0.07);
	};
	return g;
};

// 6. Los papeles: hojas paradas, un sello y la lupa que las recorre
const mPapeles = () => {
	const {g, s} = base(VEREDA);
	const hojas = [[-25, 12, 0.16, C.naranja], [23, 13, -0.16, C.sol], [-1, 1, 0, C.hondo]] as const;
	const grupos = hojas.map(([x, y, r, color], k) => {
		const h = new THREE.Group();
		parada(h, 35, 48, 2, 1.6, 0, 1, C.blanco);
		parada(h, 35, 9, 2, 1.8, -0.2, 40, color);
		for (let i = 0; i < 6; i++) caja(h, i % 3 === 2 ? 16 : 26, 0.5, 1.7, i % 3 === 2 ? -5 : 0, -1.1, 34 - i * 4.1, RENGLON);
		const sello = poner(h, new THREE.TorusGeometry(4, 0.8, 10, 32).rotateX(Math.PI / 2), mat(k === 2 ? C.monte : C.hondo), 9, -1.3, 8);
		sello.castShadow = false;
		barra(h, [-13, -1.3, 6], [-3, -1.3, 6], 0.35, C.tinta);
		caja(h, 30, 7, 1.4, 0, 0, 0, C.ladrillo);
		en(s, h, x, y, 1, r);
		return h;
	});
	const lupa = new THREE.Group();
	poner(lupa, new THREE.TorusGeometry(8.6, 1.4, 14, 48).rotateX(Math.PI / 2), mat(C.tinta));
	const v = poner(lupa, new THREE.CylinderGeometry(8, 8, 0.6, 40), new THREE.MeshStandardMaterial({color: C.solClaro, transparent: true, opacity: 0.35, roughness: 0.1}));
	v.castShadow = false;
	barra(lupa, [6.4, 0, -6.4], [16, 0, -16], 1.9, C.hondo);
	s.add(lupa);
	const p = persona(C.monte, C.hondo, true);
	en(s, p, -38, -21, 1.9, 0.2);
	g.userData.mover = (q: number) => {
		p.userData.saludar(q);
		grupos.forEach((h, i) => h.scale.setScalar(brota((q - i * 5) / 10)));
		lupa.position.set(1 + 11 * Math.sin(q * 0.08), -13, 27 + 8 * Math.cos(q * 0.08));
	};
	return g;
};

// 7. ¿En tu pueblo hay loteos nuevos?
const mPregunta = () => {
	const {g, s} = base(PASTO);
	const flamear = loteo(s);
	const cubo = new THREE.Group();
	poner(cubo, new THREE.BoxGeometry(19, 19, 19), mat(C.hondo, {roughness: 0.45}));
	for (let i = 0; i < 4; i++) {
		const cara = new THREE.Group();
		const t = cartel('?', 18, 18, C.hondo, C.blanco);
		t.position.y = -9.7;
		cara.add(t);
		cara.rotation.z = (i * Math.PI) / 2;
		cubo.add(cara);
	}
	s.add(cubo);
	const ps = [persona(C.naranja, C.monte, true), persona(C.sol, C.ladrillo, true)];
	en(s, ps[0], -20, -26, 1.9, 0.2);
	en(s, ps[1], 20, -26, 1.9, -0.2);
	g.userData.mover = (q: number) => {
		flamear(q);
		cubo.position.set(0, 4, 33 + Math.sin(q * 0.12) * 1.8);
		cubo.rotation.z = q * 0.06;
		ps.forEach((p, i) => p.userData.saludar(q + i * 9));
	};
	return g;
};

export const LOTEOS = {quiero: mQuiero, dugraty: mDuGraty, villa: mVilla, brenas: mBrenas, mensura: mMensura, papeles: mPapeles, pregunta: mPregunta};
