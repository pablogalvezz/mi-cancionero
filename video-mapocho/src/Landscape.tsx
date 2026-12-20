import React from 'react';
import {C} from './theme';

/** Deterministic ridge path: peaks across width, base y. */
export const ridge = (seed: number, baseY: number, amp: number, n: number, width = 1080, closeY = 1920) => {
	let s = seed;
	const rnd = () => {
		s = (s * 9301 + 49297) % 233280;
		return s / 233280;
	};
	const pts: [number, number][] = [];
	for (let i = 0; i <= n; i++) {
		const x = (i / n) * width;
		const y = baseY - amp * (0.35 + 0.65 * rnd()) * (i % 2 === 0 ? 1 : 0.55);
		pts.push([x, y]);
	}
	let d = `M -20 ${closeY} L -20 ${pts[0][1]} `;
	for (let i = 0; i < pts.length; i++) d += `L ${pts[i][0]} ${pts[i][1]} `;
	d += `L ${width + 20} ${pts[pts.length - 1][1]} L ${width + 20} ${closeY} Z`;
	return {d, pts};
};

export const Mountains: React.FC<{snow?: boolean}> = ({snow = true}) => {
	const far = ridge(23, 800, 260, 7);
	const back = ridge(11, 900, 300, 9);
	const front = ridge(5, 1010, 170, 13);
	const cap = (x: number, y: number, k: number, op: number) => (
		<path key={`${x}-${y}`} d={`M ${x - 70 * k} ${y + 62 * k} L ${x - 30 * k} ${y + 44 * k} L ${x} ${y} L ${x + 26 * k} ${y + 30 * k} L ${x + 52 * k} ${y + 52 * k} L ${x + 18 * k} ${y + 40 * k} L ${x - 10 * k} ${y + 58 * k} Z`} fill={C.white} opacity={op} />
	);
	return (
		<g>
			<path d={far.d} fill="#2A3846" />
			{snow && far.pts.map(([x, y], i) => (i % 2 === 0 && i > 0 && i < far.pts.length - 1 ? cap(x, y, 0.8, 0.45) : null))}
			<path d={back.d} fill="#3D4753" />
			{snow && back.pts.map(([x, y], i) => (i % 2 === 0 && i > 0 && i < back.pts.length - 1 ? cap(x, y, 1, 0.8) : null))}
			<path d={back.d} fill="url(#haze)" />
			<path d={front.d} fill={C.earth2} />
			<path d={front.d} fill="url(#haze2)" />
		</g>
	);
};

export const LandDefs: React.FC = () => (
	<defs>
		<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0.45" stopColor="#0D2233" stopOpacity={0} />
			<stop offset="1" stopColor="#0D2233" stopOpacity={0.45} />
		</linearGradient>
		<linearGradient id="haze2" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0.5" stopColor="#000" stopOpacity={0} />
			<stop offset="0.6" stopColor="#000" stopOpacity={0.12} />
		</linearGradient>
		<linearGradient id="valley" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stopColor={C.earth1} />
			<stop offset="0.45" stopColor="#5E4A37" />
			<stop offset="1" stopColor="#2C251F" />
		</linearGradient>
	</defs>
);

/** Small clustered buildings suggesting a city, around (cx, cy). */
export const City: React.FC<{cx: number; cy: number; spread?: number; count?: number}> = ({cx, cy, spread = 300, count = 90}) => {
	let s = 17;
	const rnd = () => {
		s = (s * 9301 + 49297) % 233280;
		return s / 233280;
	};
	const items = Array.from({length: count}).map(() => {
		const a = rnd() * Math.PI * 2;
		const r = Math.sqrt(rnd()) * spread;
		const x = cx + Math.cos(a) * r * 1.3;
		const y = cy + Math.sin(a) * r * 0.42;
		const near = 1 - r / spread;
		const w = 12 + rnd() * 16;
		const h = 10 + rnd() * 30 + near * 60 * rnd();
		return {x, y, w, h, shade: rnd()};
	});
	items.sort((a, b) => a.y - b.y);
	return (
		<g>
			{items.map((b, i) => (
				<g key={i}>
					<rect x={b.x} y={b.y - b.h} width={b.w} height={b.h} fill={b.shade > 0.5 ? '#3A3F46' : '#454B53'} />
					<rect x={b.x} y={b.y - b.h} width={b.w} height={3} fill="#5C636B" />
				</g>
			))}
		</g>
	);
};
