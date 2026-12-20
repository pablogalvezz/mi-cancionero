import React from 'react';
import {AbsoluteFill, Sequence, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import timeline from './timeline.json';
import {Background, SceneShell} from './Common';
import {Subtitles} from './Subtitles';
import {S1} from './S1';
import {S2} from './S2';
import {S3} from './S3';
import {S4} from './S4';
import {S5} from './S5';
import {S6} from './S6';
import {S7} from './S7';
import {S8} from './S8';

const scenes: Record<string, React.FC> = {s1: S1, s2: S2, s3: S3, s4: S4, s5: S5, s6: S6, s7: S7, s8: S8};

export const Main: React.FC = () => (
	<AbsoluteFill>
		<Background />
		{timeline.scenes.map((s) => {
			const Comp = scenes[s.id];
			return (
				<Sequence key={s.id} name={s.id} from={s.startFrame} durationInFrames={s.durationInFrames}>
					<SceneShell>
						<Comp />
					</SceneShell>
				</Sequence>
			);
		})}
		<Subtitles />
		<Audio src={staticFile('mix.wav')} />
	</AbsoluteFill>
);
