import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Chip, Kicker, SvgLabel} from './Common';
import {Barrier, Flask, Microscope, Person} from './Icons';
import {C, serif} from './theme';
import {cueAt, prog, rise} from './util';

const RIVER = 'M -20 780 C 200 820, 360 700, 560 760 S 880 820, 1100 740';

export const S8: React.FC = () => {
	const frame = useCurrentFrame();
	const c = (i: number, o = 0) => cueAt('s8', i, o);
	const dim = prog(frame, c(3), 30);
	const ring = (frame % 75) / 75;
	const lines = [
		{t: 'Contener las descargas.', at: c(3)},
		{t: 'Evaluar los impactos.', at: c(4)},
		{t: 'Determinar responsabilidades.', at: c(4, 55)},
	];
	return (
		<AbsoluteFill>
			<Kicker n={8}>Qué sigue pendiente</Kicker>
			<div style={{position: 'absolute', top: 340, left: 90, right: 90, display: 'flex', flexWrap: 'wrap', gap: 16, opacity: 1 - 0.6 * dim}}>
				<div style={rise(frame, c(0), 20)}><Chip color={C.white} fontSize={32}>Sernageomin</Chip></div>
				<div style={rise(frame, c(1), 20)}><Chip color={C.amber} fontSize={32}>Plazo: 22 de diciembre</Chip></div>
			</div>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, opacity: 1 - 0.55 * dim}}>
				<path d={RIVER} stroke={C.river} strokeWidth={34} fill="none" strokeLinecap="round" />
				<path d={RIVER} stroke={C.amber} strokeWidth={34} fill="none" strokeLinecap="round" opacity={0.3} />
				{[180, 540, 900].map((x, i) => {
					const y = [790, 760, 775][i];
					return (
						<g key={x} opacity={prog(frame, 20 + i * 12, 20)}>
							<circle cx={x} cy={y} r={14 + ring * 34} fill="none" stroke={C.white} strokeWidth={2.5} opacity={1 - ring} />
							<circle cx={x} cy={y} r={12} fill={C.white} stroke={C.bgTop} strokeWidth={4} />
						</g>
					);
				})}
				<g opacity={prog(frame, 40, 20)}>
					<Barrier x={180} y={600} s={0.9} color={C.sand} />
					<Microscope x={540} y={600} s={0.9} color={C.white} />
					<Flask x={620} y={612} s={0.5} level={0.45} fill={C.earth3} />
				</g>
				<g opacity={prog(frame, c(2), 20)}>
					{[860, 940].map((x) => (
						<Person key={x} x={x} y={600} s={0.75} color={C.white} />
					))}
					<SvgLabel x={900} y={690} size={28} color={C.whiteDim}>Fiscalizadores en terreno</SvgLabel>
				</g>
			</svg>
			<div style={{position: 'absolute', top: 960, left: 90, right: 90, display: 'flex', flexDirection: 'column', gap: 26}}>
				{lines.map((l) => (
					<div key={l.t} style={{fontFamily: serif, fontSize: 70, fontWeight: 600, color: C.white, lineHeight: 1.1, ...rise(frame, l.at, 26, 26)}}>
						{l.t}
					</div>
				))}
			</div>
		</AbsoluteFill>
	);
};
