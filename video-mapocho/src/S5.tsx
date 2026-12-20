import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Chip, Kicker, SvgLabel} from './Common';
import {Drop, Flask, Leaf, Person, Soil} from './Icons';
import {C} from './theme';
import {cueAt, prog, rise} from './util';

const CANAL = 'M 140 640 C 260 700, 300 780, 420 820 S 640 880, 720 960';

export const S5: React.FC = () => {
	const frame = useCurrentFrame();
	const c = (i: number, o = 0) => cueAt('s5', i, o);
	const canal = prog(frame, 10, 60);
	const t = (frame % 90) / 90;
	const vig = prog(frame, c(4), 24);
	return (
		<AbsoluteFill>
			<Kicker n={5}>Riego y alerta sanitaria</Kicker>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
				{/* field in soft perspective */}
				<path d="M 0 860 L 1080 760 L 1080 1460 L 0 1460 Z" fill="#3E4A33" opacity={0.9} />
				{Array.from({length: 9}).map((_, r) => {
					const y = 900 + r * 62;
					const sway = Math.sin(frame / 40 + r) * 2;
					return (
						<g key={r}>
							<path d={`M ${330 + r * -30} ${y - (r === 0 ? 0 : 0)} L 1080 ${y - 90 + r * 6}`} stroke={C.greenDark} strokeWidth={14 + r * 2} strokeLinecap="round" opacity={0.9} />
							{Array.from({length: 7}).map((__, k) => {
								const x = 400 + k * 100 + r * -20;
								const yy = y - 90 * ((x - (330 - r * 30)) / (1080 - (330 - r * 30))) + r * 6 * ((x - 330) / 750);
								return <ellipse key={k} cx={x + sway} cy={yy - 10} rx={10 + r * 1.5} ry={14 + r * 2} fill={C.green} opacity={0.9} />;
							})}
						</g>
					);
				})}
				{/* river and canal */}
				<path d="M -20 600 C 200 640, 600 560, 1100 600" stroke={C.river} strokeWidth={40} fill="none" />
				<path d="M -20 600 C 200 640, 600 560, 1100 600" stroke={C.amber} strokeWidth={40} fill="none" opacity={0.35} />
				<SvgLabel x={900} y={560} size={32} color={C.riverLight}>Río</SvgLabel>
				<path d={CANAL} stroke={C.blue} strokeWidth={16} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - canal} />
				<path d={CANAL} stroke={C.riverLight} strokeWidth={5} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="0.03 0.06" strokeDashoffset={-t * 0.09} opacity={canal * 0.8} />
				<g opacity={prog(frame, 50, 20)}>
					<SvgLabel x={250} y={800} size={32} color={C.riverLight}>Canal de riego</SvgLabel>
				</g>
				{/* samplers */}
				{[
					{x: 250, y: 1080, Icon: Drop, label: 'Agua', col: C.riverLight},
					{x: 540, y: 1180, Icon: Soil, label: 'Suelos', col: C.earth4},
					{x: 830, y: 1080, Icon: Leaf, label: 'Alimentos', col: C.green},
				].map((p, i) => {
					const o = prog(frame, c(4, 10 + i * 14), 20);
					return (
						<g key={p.label} opacity={o} transform={`translate(0 ${(1 - o) * 20})`}>
							<circle cx={p.x} cy={p.y} r={78} fill="rgba(8,22,33,0.82)" stroke={p.col} strokeWidth={3} />
							<p.Icon x={p.x} y={p.y} s={0.85} color={p.col} />
							<SvgLabel x={p.x} y={p.y + 125} size={32}>{p.label}</SvgLabel>
						</g>
					);
				})}
				<g opacity={prog(frame, c(1), 20)}>
					<Person x={760} y={760} s={0.8} color={C.white} />
					<Flask x={815} y={770} s={0.42} level={0.5} fill={C.earth3} />
				</g>
			</svg>
			<div style={{position: 'absolute', top: 330, left: 90, ...rise(frame, c(1), 20), opacity: prog(frame, c(1), 20) * (1 - prog(frame, c(3) - 12, 12))}}>
				<Chip color={C.white} fontSize={34}>4 de diciembre</Chip>
			</div>
			<div style={{position: 'absolute', top: 330, left: 90, ...rise(frame, c(3), 20)}}>
				<Chip color={C.amber} fontSize={34} style={{background: C.bgTop}}>Alerta sanitaria · 19 de diciembre</Chip>
			</div>
			<div style={{position: 'absolute', top: 420, left: 90, right: 90, opacity: vig}}>
				<div style={{...rise(frame, c(4), 20), fontFamily: 'InterLocal', fontSize: 40, fontWeight: 600, color: C.white}}>Vigilancia de agua, suelos y alimentos</div>
			</div>
			<div style={{position: 'absolute', top: 1370, left: 0, right: 0, textAlign: 'center', ...rise(frame, c(7), 20)}}>
				<Chip color={C.sand} fontSize={34} style={{background: C.bgTop}}>Emergencia agrícola</Chip>
			</div>
		</AbsoluteFill>
	);
};
