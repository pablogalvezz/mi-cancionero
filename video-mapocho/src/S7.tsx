import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Chip, Kicker, SvgLabel} from './Common';
import {Barrier, Factory, Pause, Sensor, Shield, Truck} from './Icons';
import {C, sans, serif} from './theme';
import {cueAt, prog, rise} from './util';

export const S7: React.FC = () => {
	const frame = useCurrentFrame();
	const c = (i: number, o = 0) => cueAt('s7', i, o);
	const paused = prog(frame, c(2), 24);
	const active = prog(frame, c(3), 24);
	const pulse = 0.5 + 0.5 * Math.sin(frame / 8);
	return (
		<AbsoluteFill>
			<Kicker n={7}>Nueva descarga y paralización</Kicker>
			{/* calendar */}
			<div style={{position: 'absolute', top: 400, left: 90, width: 230, borderRadius: 18, overflow: 'hidden', background: C.white, ...rise(frame, c(0), 24)}}>
				<div style={{background: C.amber, color: C.bgTop, fontFamily: sans, fontWeight: 700, fontSize: 30, textAlign: 'center', padding: '10px 0', letterSpacing: 2}}>DICIEMBRE</div>
				<div style={{fontFamily: serif, fontWeight: 600, fontSize: 120, color: C.bgTop, textAlign: 'center', lineHeight: 1.15}}>19</div>
			</div>
			<div style={{position: 'absolute', top: 430, left: 360, right: 90, display: 'flex', flexDirection: 'column', gap: 18}}>
				<div style={rise(frame, c(0, 20), 20)}><Chip color={C.amber} fontSize={32}>Nueva descarga</Chip></div>
				<div style={rise(frame, c(1), 20)}><Chip color={C.white} fontSize={32}>Autorización del Tribunal Ambiental</Chip></div>
			</div>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
				{/* paused operations */}
				<g opacity={prog(frame, c(1, 20), 20)}>
					<rect x={90} y={680} width={900} height={210} rx={22} fill="rgba(244,238,227,0.05)" stroke={C.whiteFaint} strokeWidth={2} />
					<g opacity={1 - 0.55 * paused}>
						<Truck x={220} y={765} s={1} color={C.white} />
						<Factory x={420} y={765} s={1} color={C.white} />
					</g>
					<SvgLabel x={220} y={855} size={28} color={C.whiteDim}>Extracción</SvgLabel>
					<SvgLabel x={420} y={855} size={28} color={C.whiteDim}>Producción</SvgLabel>
					<g opacity={paused}>
						<Pause x={660} y={770} s={0.9} color={C.amber} />
						<SvgLabel x={730} y={782} size={36} color={C.amber} anchor="start">En pausa</SvgLabel>
					</g>
				</g>
				{/* continuing work */}
				<g opacity={prog(frame, c(1, 30), 20)}>
					<rect x={90} y={915} width={900} height={210} rx={22} fill="rgba(95,163,201,0.08)" stroke={C.river} strokeWidth={2} />
					{[
						{x: 200, Icon: Barrier, l: 'Contención'},
						{x: 380, Icon: Sensor, l: 'Monitoreo'},
						{x: 560, Icon: Shield, l: 'Seguridad'},
					].map((p, i) => (
						<g key={p.l} opacity={0.5 + 0.5 * active}>
							<circle cx={p.x} cy={1000} r={54} fill="none" stroke={C.riverLight} strokeWidth={2} opacity={active * (0.2 + 0.4 * ((pulse + i * 0.3) % 1))} />
							<p.Icon x={p.x} y={1000} s={0.75} color={C.riverLight} />
							<SvgLabel x={p.x} y={1095} size={28} color={C.whiteDim}>{p.l}</SvgLabel>
						</g>
					))}
					<g opacity={active}>
						<SvgLabel x={850} y={1015} size={36} color={C.riverLight} anchor="middle">Continúan</SvgLabel>
					</g>
				</g>
			</svg>
			{/* 10 days */}
			<div style={{position: 'absolute', top: 1165, left: 90, right: 90, opacity: paused}}>
				<div style={{fontFamily: serif, fontSize: 64, fontWeight: 600, color: C.white, lineHeight: 1.1, ...rise(frame, c(2), 20)}}>
					Paralización por <span style={{color: C.amber}}>10 días corridos</span>
				</div>
				<div style={{display: 'flex', gap: 12, marginTop: 22}}>
					{Array.from({length: 10}).map((_, i) => (
						<div key={i} style={{flex: 1, height: 48, borderRadius: 10, border: `2px solid ${C.amber}`, background: C.amberSoft, opacity: prog(frame, c(2, 20 + i * 5), 12)}} />
					))}
				</div>
			</div>
		</AbsoluteFill>
	);
};
