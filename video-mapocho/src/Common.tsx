import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, sans, serif} from './theme';
import {rise} from './util';

export const Background: React.FC = () => {
	const frame = useCurrentFrame();
	const drift = Math.sin(frame / 300) * 40;
	return (
		<AbsoluteFill style={{background: `linear-gradient(180deg, ${C.bgTop} 0%, ${C.bgBottom} 100%)`}}>
			<AbsoluteFill
				style={{
					background: `radial-gradient(ellipse 900px 700px at ${540 + drift}px 820px, rgba(95,163,201,0.10), transparent 70%)`,
				}}
			/>
		</AbsoluteFill>
	);
};

/** Wraps a scene: fade in / out of its content */
export const SceneShell: React.FC<{children: React.ReactNode}> = ({children}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const op = interpolate(frame, [0, 14, durationInFrames - 14, durationInFrames], [0, 1, 1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	return <AbsoluteFill style={{opacity: op}}>{children}</AbsoluteFill>;
};

export const Kicker: React.FC<{n: number; children: React.ReactNode; start?: number; size?: number}> = ({n, children, start = 0, size = 72}) => {
	const frame = useCurrentFrame();
	return (
		<div style={{position: 'absolute', top: 150, left: 90, right: 90, ...rise(frame, start, 20)}}>
			<div style={{fontFamily: sans, fontSize: 30, fontWeight: 600, color: C.river, letterSpacing: 3, textTransform: 'uppercase'}}>
				{String(n).padStart(2, '0')}
			</div>
			<div style={{fontFamily: serif, fontSize: size, fontWeight: 600, color: C.white, lineHeight: 1.08, marginTop: 12, letterSpacing: -0.5}}>
				{children}
			</div>
		</div>
	);
};

export const Chip: React.FC<{children: React.ReactNode; color?: string; style?: React.CSSProperties; fontSize?: number}> = ({
	children,
	color = C.white,
	style,
	fontSize = 38,
}) => (
	<div
		style={{
			display: 'inline-flex',
			alignItems: 'center',
			gap: 14,
			padding: '14px 26px',
			borderRadius: 999,
			border: `2px solid ${color}`,
			color,
			fontFamily: sans,
			fontWeight: 600,
			fontSize,
			background: 'rgba(8,22,33,0.55)',
			...style,
		}}
	>
		{children}
	</div>
);

export const SvgLabel: React.FC<{x: number; y: number; children: React.ReactNode; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number; opacity?: number}> = ({
	x,
	y,
	children,
	size = 36,
	color = C.white,
	anchor = 'middle',
	weight = 600,
	opacity = 1,
}) => (
	<text x={x} y={y} fill={color} fontFamily={sans} fontSize={size} fontWeight={weight} textAnchor={anchor} opacity={opacity}
		style={{paintOrder: 'stroke', stroke: 'rgba(10,28,42,0.85)', strokeWidth: 8, strokeLinejoin: 'round'}}>
		{children}
	</text>
);
