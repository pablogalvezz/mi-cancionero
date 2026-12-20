import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Chip, Kicker, SvgLabel} from './Common';
import {Bolt, Snow} from './Icons';
import {City, LandDefs, ridge} from './Landscape';
import {C, sans} from './theme';
import {cueAt, prog, rise} from './util';

const ESTERO = 'M 560 720 C 560 800, 470 840, 450 900 S 400 1000, 420 1060';
const TRIB = 'M 980 900 C 860 960, 600 990, 420 1060';
const MAPOCHO = 'M 420 1060 C 440 1120, 560 1150, 640 1200 S 720 1300, 640 1360 S 380 1420, 220 1440';

const Pool: React.FC<{x: number; y: number; w: number; level: number; spill: number}> = ({x, y, w, level, spill}) => {
	const h = 60;
	const liquidTop = y + h - h * level;
	return (
		<g>
			<rect x={x} y={y} width={w} height={h} rx={10} fill="#2B2620" stroke={C.earth4} strokeWidth={3} />
			<rect x={x + 4} y={Math.max(y + 2, liquidTop)} width={w - 8} height={y + h - Math.max(y + 2, liquidTop) - 4} rx={7} fill={spill > 0 ? C.amber : C.earth3} opacity={0.75} />
			{spill > 0 && (
				<path d={`M ${x + w - 6} ${y + 4} C ${x + w + 16} ${y + 10}, ${x + w + 18} ${y + 40}, ${x + w + 10} ${y + 40 + 50 * spill}`} stroke={C.amber} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.8 * spill} />
			)}
		</g>
	);
};

const Flow: React.FC<{d: string; reveal: number; frame: number; color?: string; width?: number}> = ({d, reveal, frame, color = C.amber, width = 10}) => (
	<g>
		<path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - reveal} opacity={0.55} />
		<path d={d} fill="none" stroke={color} strokeWidth={width * 0.55} strokeLinecap="round" pathLength={1} strokeDasharray="0.02 0.06" strokeDashoffset={-(frame % 120) / 120 * 0.08 * 3} opacity={reveal > 0.02 ? 0.95 : 0} style={{}} mask={undefined} />
	</g>
);

export const S2: React.FC = () => {
	const frame = useCurrentFrame();
	const back = ridge(31, 760, 220, 8);
	const icons = prog(frame, cueAt('s2', 1), 20);
	const rebalse = prog(frame, cueAt('s2', 2, 10), 50);
	const estero = prog(frame, cueAt('s2', 3), 70);
	const nuevas = prog(frame, cueAt('s2', 4), 16);
	const mapocho = prog(frame, cueAt('s2', 3, 50), 140);
	const level = 0.55 + 0.45 * rebalse;
	const pulse = nuevas > 0 ? 0.5 + 0.5 * Math.sin((frame - cueAt('s2', 4)) / 7) : 0;
	return (
		<AbsoluteFill>
			<Kicker n={2} size={66}>Cómo llegan las descargas al río</Kicker>
			<div style={{position: 'absolute', top: 400, left: 90, ...rise(frame, cueAt('s2', 0), 20)}}>
				<Chip color={C.amber}>25 de noviembre</Chip>
			</div>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
				<LandDefs />
				<g opacity={0.55}>
					<path d={back.d} fill="#2A3846" />
				</g>
				<path d="M -20 1000 C 300 960, 700 980, 1100 940 L 1100 1920 L -20 1920 Z" fill="url(#valley)" opacity={0.85} />
				{/* faena (esquema) */}
				<g opacity={prog(frame, 10, 20)}>
					<rect x={400} y={560} width={340} height={180} rx={22} fill="rgba(20,30,40,0.55)" stroke={C.earth4} strokeWidth={2} strokeDasharray="8 8" />
					<Pool x={425} y={600} w={130} level={level} spill={rebalse} />
					<Pool x={580} y={600} w={130} level={level * 0.95} spill={rebalse * 0.8} />
					<SvgLabel x={570} y={540} size={40}>Los Bronces</SvgLabel>
				</g>
				{/* cause icons */}
				<g opacity={icons}>
					<Bolt x={300} y={620} s={0.8} color={C.amber} />
					<SvgLabel x={300} y={700} size={28} color={C.whiteDim}>Falla eléctrica</SvgLabel>
					<Snow x={850} y={620} s={0.7} color={C.riverLight} />
					<SvgLabel x={850} y={700} size={28} color={C.whiteDim}>Deshielo</SvgLabel>
				</g>
				{/* watercourses (base) */}
				<path d={TRIB} fill="none" stroke={C.river} strokeWidth={7} strokeLinecap="round" opacity={0.55 * prog(frame, 20, 30)} />
				<path d={ESTERO} fill="none" stroke={C.river} strokeWidth={8} strokeLinecap="round" opacity={0.85 * prog(frame, 20, 30)} />
				<path d={MAPOCHO} fill="none" stroke={C.river} strokeWidth={13} strokeLinecap="round" opacity={0.85 * prog(frame, 30, 30)} />
				<City cx={250} cy={1420} spread={180} count={70} />
				<path d={MAPOCHO} fill="none" stroke={C.river} strokeWidth={13} strokeLinecap="round" opacity={0.85 * prog(frame, 30, 30)} />
				<Flow d={ESTERO} reveal={estero} frame={frame} width={9} />
				<Flow d={MAPOCHO} reveal={mapocho} frame={frame} width={13} />
				{/* direction arrows */}
				{[0, 1].map((i) => {
					const o = prog(frame, cueAt('s2', 3, 20 + i * 30), 20);
					const [x, y, r] = i === 0 ? [500, 830, 120] : [690, 1235, 70];
					return (
						<g key={i} opacity={o * 0.9} transform={`translate(${x} ${y}) rotate(${r})`}>
							<path d="M -14 -12 L 4 0 L -14 12" stroke={C.white} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
						</g>
					);
				})}
				<g opacity={prog(frame, cueAt('s2', 3, 10), 20)}>
					<SvgLabel x={300} y={880} size={32} color={C.riverLight}>Estero</SvgLabel>
					<SvgLabel x={300} y={918} size={32} color={C.riverLight}>San Francisco</SvgLabel>
				</g>
				<g opacity={prog(frame, cueAt('s2', 3, 60), 20)}>
					<SvgLabel x={800} y={1180} size={36} color={C.riverLight}>Río Mapocho</SvgLabel>
				</g>
				<g opacity={prog(frame, cueAt('s2', 5, 20), 20)}>
					<SvgLabel x={200} y={1320} size={36}>Santiago</SvgLabel>
				</g>
				{/* nuevas descargas pulse */}
				<circle cx={630} cy={660} r={110 + pulse * 20} fill="none" stroke={C.amber} strokeWidth={3} opacity={nuevas * (0.25 + 0.35 * pulse)} />
				<text x={1010} y={1470} fill={C.whiteFaint} fontFamily={sans} fontSize={24} textAnchor="end">Esquema ilustrativo, no a escala</text>
			</svg>
			<div style={{position: 'absolute', top: 400, right: 90, ...rise(frame, cueAt('s2', 4), 20)}}>
				<Chip color={C.amber} fontSize={34}>Nuevas descargas</Chip>
			</div>
		</AbsoluteFill>
	);
};
