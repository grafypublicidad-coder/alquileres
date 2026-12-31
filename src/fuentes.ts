import {continueRender, delayRender, staticFile} from 'remotion';

const h = delayRender('Cargando fuentes');
const fuentes = [
	new FontFace('Manrope', `url(${staticFile('fonts/Manrope-ExtraBold.ttf')})`, {weight: '800'}),
	new FontFace('Inter', `url(${staticFile('fonts/Inter.ttf')})`, {weight: '100 900'}),
];
export const fuentesListas = Promise.all(fuentes.map((f) => f.load()))
	.then((cargadas) => {
		cargadas.forEach((f) => document.fonts.add(f));
		continueRender(h);
	})
	.catch((e) => {
		console.error(e);
		continueRender(h);
	});
