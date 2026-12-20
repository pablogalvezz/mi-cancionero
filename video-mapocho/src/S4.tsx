import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Chip, Kicker, SvgLabel} from './Common';
import {Check, Gate, House, Tank} from './Icons';
import {C} from './theme';
import {cueAt, prog, rise} from './util';

const PIPE_B = 'M 250 1060 L 400 1060 C 460 1060, 450 1200, 520 1200 L 1010 1200';
const PIPE_A = 'M 660 700 L 1010 700';

export const S4: React.FC = () => {
	const frame = useCurrentFrame();
	const c = (i: number, o = 0) => cueAt('s4', i, o);
	const laneA = prog(frame, 10, 24);
	const closed = prog(frame, c(0, 40), 30);
	const laneB = prog(frame, c(1), 24);
	const flowB = prog(frame, c(1, 10), 60);
	const red = prog(frame, c(3), 24);
	const riverAmber = 0.45 + 0.25 * prog(frame, c(6), 30) * (0.6 + 0.4 * Math.sin(frame / 10));
	const t = (frame % 60) / 60;
	return (
		<AbsoluteFill>
			<Kicker n={4} size={60}>Agua del río y agua potable: situaciones distintas</Kicker>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
				{/* Lane A: river and suspended intake */}
				<g opacity={laneA}>
					<SvgLabel x={90} y={600} size={36} anchor="start" color={C.riverLight}>Río Mapocho</SvgLabel>
					<path d="M 60 700 C 160 670, 260 730, 360 700 S 520 680, 580 700" stroke={C.river} strokeWidth={46} fill="none" strokeLinecap="round" />
					<path d="M 60 700 C 160 670, 260 730, 360 700 S 520 680, 580 700" stroke={C.amber} strokeWidth={46} fill="none" strokeLinecap="round" opacity={riverAmber} />
					<path d={PIPE_A} stroke={C.gray} strokeWidth={14} fill="none" strokeLinecap="round" opacity={1 - 0.6 * closed} strokeDasharray={closed > 0.5 ? '18 16' : undefined} />
					<Gate x={630} y={700} s={0.9} closed={closed} color={C.white} />
				</g>
				<g opacity={prog(frame, c(0, 50), 20)}>
					<SvgLabel x={630} y={830} size={34} color={C.amber}>Captaciones suspendidas</SvgLabel>
				</g>
				<line x1={90} y1={900} x2={990} y2={900} stroke={C.whiteFaint} strokeWidth={2} strokeDasharray="6 12" opacity={laneB} />
				{/* Lane B: alternative sources -> network -> homes */}
				<g opacity={laneB}>
					<Tank x={180} y={1060} s={1.1} color={C.riverLight} />
					<SvgLabel x={180} y={1150} size={32} color={C.riverLight}>Fuentes</SvgLabel>
					<SvgLabel x={180} y={1190} size={32} color={C.riverLight}>alternativas</SvgLabel>
					<path d={PIPE_B} stroke={C.blue} strokeWidth={14} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - flowB} />
					<path d={PIPE_B} stroke={C.riverLight} strokeWidth={6} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="0.02 0.05" strokeDashoffset={-t * 0.07} opacity={flowB} />
					{[620, 770, 920].map((x, i) => (
						<g key={x} opacity={prog(frame, c(1, 30 + i * 10), 20)}>
							<line x1={x} y1={1200} x2={x} y2={1160} stroke={C.blue} strokeWidth={8} />
							<House x={x} y={1110} s={0.9} color={C.white} />
						</g>
					))}
				</g>
				<g opacity={red}>
					<SvgLabel x={770} y={1290} size={34}>Red de distribución</SvgLabel>
					<Check x={950} y={1000} s={0.7} color={C.riverLight} />
				</g>
			</svg>
			<div style={{position: 'absolute', top: 960, left: 470, ...rise(frame, c(4), 20)}}>
				<Chip color={C.amber} fontSize={34}>19 de diciembre</Chip>
			</div>
		</AbsoluteFill>
	);
};
