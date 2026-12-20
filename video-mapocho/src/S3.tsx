import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Chip, Kicker, SvgLabel} from './Common';
import {Flask} from './Icons';
import {C, sans, serif} from './theme';
import {cueAt, prog, rise} from './util';

const RIVER = 'M 1100 700 C 900 740, 820 640, 640 700 S 360 800, 200 740 S 0 700, -20 720';

export const S3: React.FC = () => {
	const frame = useCurrentFrame();
	const c = (i: number, o = 0) => cueAt('s3', i, o);
	const dip = prog(frame, 10, 40);
	const lift = prog(frame, 60, 30);
	const fill = prog(frame, 30, 40);
	// part 1 (numbers) visible until cue 4; part 2 (map) after
	const part2 = prog(frame, c(4, -6), 24);
	const flaskY = 620 + dip * 120 - lift * 90;
	return (
		<AbsoluteFill>
			<Kicker n={3}>Qué se ha medido</Kicker>
			{/* Part 1: sample + numbers */}
			<AbsoluteFill style={{opacity: 1 - part2}}>
				<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
					<rect x={-20} y={700} width={1120} height={70} fill={C.deep} />
					<path d="M -20 712 C 200 700, 400 724, 600 708 S 900 716, 1100 706" stroke={C.river} strokeWidth={4} fill="none" opacity={0.7} />
					<line x1={860} y1={420} x2={860} y2={flaskY - 50} stroke={C.whiteDim} strokeWidth={3} />
					<Flask x={860} y={flaskY} s={0.9} level={0.15 + 0.6 * fill} fill={C.earth3} />
				</svg>
				<div style={{position: 'absolute', top: 410, left: 90, right: 300, fontFamily: sans, fontSize: 40, fontWeight: 600, color: C.white, lineHeight: 1.25, ...rise(frame, c(1), 20)}}>
					Manganeso
					<div style={{fontSize: 34, fontWeight: 500, color: C.whiteDim}}>muestra del 4 de diciembre</div>
				</div>
				<div style={{position: 'absolute', top: 830, left: 90, right: 90}}>
					<div style={{fontFamily: sans, fontSize: 40, fontWeight: 600, color: C.riverLight, letterSpacing: 1, ...rise(frame, c(1, 30), 20)}}>El Arrayán</div>
					<div style={{fontFamily: serif, fontSize: 150, fontWeight: 600, color: C.white, lineHeight: 1.05, letterSpacing: -2, ...rise(frame, c(1, 40), 24)}}>
						18,772 <span style={{fontSize: 64, fontWeight: 500}}>mg/L</span>
					</div>
					<div style={{height: 2, background: C.whiteFaint, margin: '34px 0', width: `${100 * prog(frame, c(2), 30)}%`}} />
					<div style={{fontFamily: sans, fontSize: 42, fontWeight: 500, color: C.whiteDim, ...rise(frame, c(2, 10), 20)}}>
						Referencia para riego: <span style={{color: C.white, fontWeight: 700}}>0,2 mg/L</span>
					</div>
					<div style={{fontFamily: serif, fontSize: 76, fontWeight: 600, color: C.amber, marginTop: 30, lineHeight: 1.1, ...rise(frame, c(3), 24)}}>
						Casi 94 veces ese límite
					</div>
				</div>
			</AbsoluteFill>
			{/* Part 2: specific points */}
			<AbsoluteFill style={{opacity: part2}}>
				<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, top: 260}}>
					<path d={RIVER} fill="none" stroke={C.river} strokeWidth={14} strokeLinecap="round" />
					{[
						{x: 840, y: 690, name: 'El Arrayán', when: c(4, -6), dir: -1},
						{x: 260, y: 758, name: 'Quinta Normal', when: c(4, 10), dir: 1},
					].map((p) => {
						const o = prog(frame, p.when, 20);
						const ring = ((frame - p.when) % 60) / 60;
						return (
							<g key={p.name} opacity={o}>
								<circle cx={p.x} cy={p.y} r={18 + ring * 30} fill="none" stroke={C.amber} strokeWidth={3} opacity={1 - ring} />
								<circle cx={p.x} cy={p.y} r={16} fill={C.amber} stroke={C.bgTop} strokeWidth={4} />
								<line x1={p.x} y1={p.y + 20 * p.dir} x2={p.x} y2={p.y + 110 * p.dir} stroke={C.whiteDim} strokeWidth={2} />
								<SvgLabel x={p.x} y={p.dir < 0 ? p.y - 125 : p.y + 160} size={40}>{p.name}</SvgLabel>
							</g>
						);
					})}
					<g opacity={prog(frame, c(4, 10), 20)}>
						<SvgLabel x={540} y={540} size={30} color={C.whiteDim}>Río Mapocho</SvgLabel>
					</g>
				</svg>
				<div style={{position: 'absolute', top: 1330, left: 0, right: 0, textAlign: 'center', ...rise(frame, c(5), 20)}}>
					<Chip color={C.white} fontSize={36}>Resultados de puntos y fechas específicos</Chip>
				</div>
				<div style={{position: 'absolute', top: 1250, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontSize: 28, color: C.whiteFaint, opacity: interpolate(frame, [c(5), c(5, 20)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
					Esquema ilustrativo, no a escala
				</div>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
