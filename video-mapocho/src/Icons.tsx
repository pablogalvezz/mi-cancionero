import React from 'react';
import {C} from './theme';

type P = {x: number; y: number; s?: number; color?: string; opacity?: number; sw?: number};
const G: React.FC<P & {children: React.ReactNode}> = ({x, y, s = 1, color = C.white, opacity = 1, sw = 4, children}) => (
	<g transform={`translate(${x} ${y}) scale(${s})`} stroke={color} strokeWidth={sw / s} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={opacity}>
		{children}
	</g>
);

// All icons are drawn in a 100x100 box centered at (0,0)
export const Bolt: React.FC<P> = (p) => (
	<G {...p}><path d="M 8 -46 L -24 6 L 0 6 L -8 46 L 26 -8 L 2 -8 Z" fill={p.color ?? C.white} fillOpacity={0.15} /></G>
);
export const Snow: React.FC<P> = (p) => (
	<G {...p}>
		{[0, 60, 120].map((a) => (
			<g key={a} transform={`rotate(${a})`}>
				<line x1={0} y1={-42} x2={0} y2={42} />
				<path d="M -12 -32 L 0 -22 L 12 -32 M -12 32 L 0 22 L 12 32" />
			</g>
		))}
	</G>
);
export const Drop: React.FC<P> = (p) => (
	<G {...p}><path d="M 0 -44 C 18 -18, 32 0, 32 16 C 32 34, 18 44, 0 44 C -18 44, -32 34, -32 16 C -32 0, -18 -18, 0 -44 Z" /></G>
);
export const Flask: React.FC<P & {fill?: string; level?: number}> = ({fill = C.amber, level = 0.5, ...p}) => (
	<G {...p}>
		<clipPath id="flaskclip"><path d="M -14 -44 L -14 -12 L -38 34 C -42 42, -36 46, -30 46 L 30 46 C 36 46, 42 42, 38 34 L 14 -12 L 14 -44 Z" /></clipPath>
		<rect x={-50} y={46 - 90 * level} width={100} height={100} fill={fill} stroke="none" clipPath="url(#flaskclip)" opacity={0.85} />
		<path d="M -14 -44 L -14 -12 L -38 34 C -42 42, -36 46, -30 46 L 30 46 C 36 46, 42 42, 38 34 L 14 -12 L 14 -44" />
		<line x1={-22} y1={-44} x2={22} y2={-44} />
	</G>
);
export const House: React.FC<P> = (p) => (
	<G {...p}><path d="M -36 -2 L 0 -36 L 36 -2 M -26 -10 L -26 36 L 26 36 L 26 -10 M -8 36 L -8 14 L 8 14 L 8 36" /></G>
);
export const Tank: React.FC<P> = (p) => (
	<G {...p}>
		<ellipse cx={0} cy={-30} rx={38} ry={10} />
		<path d="M -38 -30 L -38 30 C -38 44, 38 44, 38 30 L 38 -30" />
		<path d="M -38 0 C -20 8, 20 8, 38 0" opacity={0.6} />
	</G>
);
export const Factory: React.FC<P> = (p) => (
	<G {...p}><path d="M -44 40 L -44 -6 L -20 -22 L -20 -6 L 4 -22 L 4 -6 L 28 -22 L 28 -44 L 42 -44 L 42 40 Z M -30 18 L -18 18 M -6 18 L 6 18 M 18 18 L 30 18" /></G>
);
export const Truck: React.FC<P> = (p) => (
	<G {...p}>
		<path d="M -46 14 L -46 -14 L -10 -26 L 18 -26 L 18 14 Z M 18 -12 L 36 -12 L 46 2 L 46 14 L 18 14" />
		<circle cx={-28} cy={24} r={11} /><circle cx={30} cy={24} r={11} />
	</G>
);
export const Shield: React.FC<P> = (p) => (
	<G {...p}><path d="M 0 -44 L 36 -30 L 36 0 C 36 22, 20 36, 0 46 C -20 36, -36 22, -36 0 L -36 -30 Z M -14 2 L -3 13 L 16 -10" /></G>
);
export const Barrier: React.FC<P> = (p) => (
	<G {...p}>
		<rect x={-44} y={-20} width={88} height={22} rx={4} />
		<path d="M -30 -20 L -16 2 M -2 -20 L 12 2 M 26 -20 L 40 2" />
		<path d="M -34 2 L -34 40 M 34 2 L 34 40 M -46 40 L -22 40 M 22 40 L 46 40" />
	</G>
);
export const Sensor: React.FC<P> = (p) => (
	<G {...p}>
		<rect x={-40} y={-32} width={80} height={60} rx={8} />
		<path d="M -30 2 L -16 2 L -8 -16 L 4 18 L 12 -4 L 30 -4" />
		<path d="M 0 28 L 0 44 M -16 44 L 16 44" />
	</G>
);
export const Person: React.FC<P> = (p) => (
	<G {...p}>
		<circle cx={0} cy={-30} r={13} />
		<path d="M -24 46 L -24 6 C -24 -6, -14 -12, 0 -12 C 14 -12, 24 -6, 24 6 L 24 46" />
	</G>
);
export const Leaf: React.FC<P> = (p) => (
	<G {...p}><path d="M -36 36 C -40 -20, 0 -40, 40 -40 C 40 0, 20 40, -36 36 Z M -36 36 L 18 -18" /></G>
);
export const Soil: React.FC<P> = (p) => (
	<G {...p}>
		<rect x={-40} y={-36} width={80} height={76} rx={6} />
		<path d="M -40 -12 C -20 -18, 20 -6, 40 -12 M -40 14 C -20 8, 20 20, 40 14" />
		<circle cx={-14} cy={0} r={3} /><circle cx={16} cy={-24} r={3} /><circle cx={6} cy={28} r={3} />
	</G>
);
export const Gate: React.FC<P & {closed?: number}> = ({closed = 1, ...p}) => (
	<G {...p}>
		<path d="M -44 -40 L -44 44 M 44 -40 L 44 44 M -52 -40 L 52 -40" />
		<rect x={-36} y={-36 + (1 - closed) * -60} width={72} height={78} rx={4} fill={C.amber} fillOpacity={0.25} />
	</G>
);
export const Pause: React.FC<P> = (p) => (
	<G {...p}><circle cx={0} cy={0} r={44} /><path d="M -12 -18 L -12 18 M 12 -18 L 12 18" strokeWidth={(p.sw ?? 4) * 1.6 / (p.s ?? 1)} /></G>
);
export const Microscope: React.FC<P> = (p) => (
	<G {...p}>
		<path d="M -8 -44 L 8 -44 L 12 -10 L -4 -10 Z M 4 -10 L 4 0 M -30 44 L 34 44 M 20 44 C 40 30, 36 0, 10 -2 M -12 30 L 20 30" />
	</G>
);
export const Check: React.FC<P> = (p) => (
	<G {...p}><circle cx={0} cy={0} r={40} /><path d="M -16 2 L -4 14 L 18 -12" /></G>
);
