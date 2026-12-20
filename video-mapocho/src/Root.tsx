import React from 'react';
import {Composition, Folder} from 'remotion';
import timeline from './timeline.json';
import {Main} from './Main';
import {Background, SceneShell} from './Common';
import {S1} from './S1';
import {S2} from './S2';
import {S3} from './S3';
import {S4} from './S4';
import {S5} from './S5';
import {S6} from './S6';
import {S7} from './S7';
import {S8} from './S8';

const list: [string, React.FC][] = [['s1', S1], ['s2', S2], ['s3', S3], ['s4', S4], ['s5', S5], ['s6', S6], ['s7', S7], ['s8', S8]];

const wrap = (C: React.FC) => {
	const W: React.FC = () => (
		<>
			<Background />
			<SceneShell>
				<C />
			</SceneShell>
		</>
	);
	return W;
};

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="Mapocho" component={Main} width={1080} height={1920} fps={30} durationInFrames={timeline.totalFrames} />
		<Folder name="Escenas">
			{list.map(([id, C]) => (
				<Composition key={id} id={`Escena-${id}`} component={wrap(C)} width={1080} height={1920} fps={30}
					durationInFrames={timeline.scenes.find((s) => s.id === id)!.durationInFrames} />
			))}
		</Folder>
	</>
);
