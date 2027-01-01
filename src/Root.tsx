import {Contratistas, DURACION_CONTRATISTAS} from './Contratistas';
import {AlquilarUncaus, DURACION_UNCAUS} from './AlquilarUncaus';
import {Algodon, DURACION_ALGODON} from './Algodon';
import {AlquilarCharataVilla, DURACION_ALQUILAR} from './AlquilarCharataVilla';
import {DURACION_2800_CINE, MasDe2800Cine} from './MasDe2800Cine';
import {ArrendarCampo, DURACION_ARRENDAR} from './ArrendarCampo';
import {DURACION_EL_CAMPO, ElCampo} from './ElCampo';
import {DURACION_MUESTRA, MuestraEstudio} from './MuestraEstudio';
import {DURACION_SIN_SORPRESAS, SinSorpresas} from './SinSorpresas';
import {DURACION_TERRENO, TerrenoEnCuotas} from './TerrenoEnCuotas';
import {DURACION_LOCAL, UnLocal} from './UnLocal';
import {Composition} from 'remotion';
import {AlquileresMuestra} from './AlquileresMuestra';
import {DURACION} from './camara';
import {DURACION_2800, MasDe2800} from './MasDe2800';
import {DURACION_NEGOCIOS, ParaNegocios} from './ParaNegocios';
import {DURACION_NACE, PorQueNace} from './PorQueNace';
import {DURACION_WHATSAPP, PublicaPorWhatsApp} from './PublicaPorWhatsApp';
import {DURACION_TODO, TodoEnUnLugar} from './TodoEnUnLugar';
import {DURACION_TODO_LARGO, TodoEnUnLugarLargo} from './TodoEnUnLugarLargo';

export const RemotionRoot = () => {
	return (
		<>
		<Composition
			id="AlquileresMuestra"
			component={AlquileresMuestra}
			durationInFrames={DURACION}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="PorQueNace"
			component={PorQueNace}
			durationInFrames={DURACION_NACE}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="ParaNegocios"
			component={ParaNegocios}
			durationInFrames={DURACION_NEGOCIOS}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="TodoEnUnLugar"
			component={TodoEnUnLugar}
			durationInFrames={DURACION_TODO}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="TodoEnUnLugarLargo"
			component={TodoEnUnLugarLargo}
			durationInFrames={DURACION_TODO_LARGO}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="PublicaPorWhatsApp"
			component={PublicaPorWhatsApp}
			durationInFrames={DURACION_WHATSAPP}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="MasDe2800"
			component={MasDe2800}
			durationInFrames={DURACION_2800}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="UnLocal"
			component={UnLocal}
			durationInFrames={DURACION_LOCAL}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="TerrenoEnCuotas"
			component={TerrenoEnCuotas}
			durationInFrames={DURACION_TERRENO}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="SinSorpresas"
			component={SinSorpresas}
			durationInFrames={DURACION_SIN_SORPRESAS}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="MuestraEstudio"
			component={MuestraEstudio}
			defaultProps={{cine: true}}
			durationInFrames={DURACION_MUESTRA}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="ElCampo"
			component={ElCampo}
			durationInFrames={DURACION_EL_CAMPO}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="ArrendarCampo"
			component={ArrendarCampo}
			durationInFrames={DURACION_ARRENDAR}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="MasDe2800Cine"
			component={MasDe2800Cine}
			durationInFrames={DURACION_2800_CINE}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="AlquilarCharataVilla"
			component={AlquilarCharataVilla}
			durationInFrames={DURACION_ALQUILAR}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="Algodon"
			component={Algodon}
			durationInFrames={DURACION_ALGODON}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="AlquilarUncaus"
			component={AlquilarUncaus}
			durationInFrames={DURACION_UNCAUS}
			fps={30}
			width={1080}
			height={1920}
		/>
		<Composition
			id="Contratistas"
			component={Contratistas}
			durationInFrames={DURACION_CONTRATISTAS}
			fps={30}
			width={1080}
			height={1920}
		/>
		</>
	);
};
