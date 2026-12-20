import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Kicker, SvgLabel} from './Common';
import {City, LandDefs, Mountains} from './Landscape';
import {C, sans} from './theme';
import {cueAt, prog, rise} from './util';

export const RIVER_PATH = 'M 985 905 C 960 950, 930 985, 905 1010 C 860 1080, 760 1110, 700 1170 S 560 1240, 520 1300 S 360 1350, 300 1400 S 120 1440, -20 1460';

export const S1: React.FC = () => {
	const frame = useCurrentFrame();
	const zoomIn = prog(frame, cueAt('s1', 4), 80);
	const scale = interpolate(frame, [0, 300], [1.06, 1.0], {extrapolateRight: 'clamp'}) + zoomIn * 0.35;
	const draw = prog(frame, 20, 150);
	const shimmer = (frame % 90) / 90;
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{transform: `scale(${scale})`, transformOrigin: '820px 900px'}}>
				<svg width={1080} height={1920} viewBox="0 0 1080 1920">
					<LandDefs />
					<g transform={`translate(${(1 - draw) * 10} 0)`}>
						<Mountains />
					</g>
					<path d="M -20 1080 C 300 1040, 700 1060, 1100 1020 L 1100 1920 L -20 1920 Z" fill="url(#valley)" />
					<City cx={300} cy={1400} spread={300} count={140} />
					<path d={RIVER_PATH} fill="none" stroke={C.river} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
					<path d={RIVER_PATH} fill="none" stroke={C.riverLight} strokeWidth={3} strokeLinecap="round" pathLength={1} strokeDasharray={`0.04 0.12`} strokeDashoffset={-shimmer * 0.16} opacity={draw * 0.7} />
					<g opacity={prog(frame, 70, 20)}>
						<SvgLabel x={820} y={590} size={34} color={C.whiteDim}>Cordillera</SvgLabel>
					</g>
					<g opacity={prog(frame, 110, 20)}>
						<SvgLabel x={640} y={1150} size={36} color={C.riverLight}>Río Mapocho</SvgLabel>
					</g>
					<g opacity={prog(frame, 150, 20)}>
						<SvgLabel x={260} y={1235} size={40}>Santiago</SvgLabel>
					</g>
				</svg>
			</AbsoluteFill>
			<AbsoluteFill style={{opacity: 1 - zoomIn}}>
				<Kicker n={1}>Qué está pasando con el Mapocho</Kicker>
				<div style={{position: 'absolute', top: 410, left: 90, fontFamily: sans, fontSize: 34, fontWeight: 500, color: C.amber, ...rise(frame, 30)}}>
					Información al 20 de diciembre de 2026
				</div>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
