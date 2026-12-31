import {Composition} from 'remotion';
import {AlquileresMuestra} from './AlquileresMuestra';
import {DURACION} from './camara';

export const RemotionRoot = () => {
	return (
		<Composition
			id="AlquileresMuestra"
			component={AlquileresMuestra}
			durationInFrames={DURACION}
			fps={30}
			width={1080}
			height={1920}
		/>
	);
};
