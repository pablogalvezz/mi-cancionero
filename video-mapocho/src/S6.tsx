import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Chip, Kicker} from './Common';
import {C, sans} from './theme';
import {cueAt, prog, rise} from './util';

const cards = ['Prevención y mitigación', 'Información tardía e incompleta', 'Transmisión de monitoreo'];

export const S6: React.FC = () => {
	const frame = useCurrentFrame();
	const c = (i: number, o = 0) => cueAt('s6', i, o);
	const proc = prog(frame, c(6), 24);
	const steps = ['Cargos formulados', 'Procedimiento en curso', 'Sanción o absolución'];
	const pulse = 0.5 + 0.5 * Math.sin(frame / 9);
	return (
		<AbsoluteFill>
			<Kicker n={6}>Los cargos contra la empresa</Kicker>
			<div style={{position: 'absolute', top: 410, left: 90, right: 90, display: 'flex', flexDirection: 'column', gap: 14, ...rise(frame, c(0), 20)}}>
				<div><Chip color={C.amber} fontSize={34}>17 de diciembre</Chip></div>
				<div style={{fontFamily: sans, fontSize: 34, fontWeight: 500, color: C.whiteDim}}>Superintendencia del Medio Ambiente</div>
			</div>
			<div style={{position: 'absolute', top: 600, left: 90, right: 90, display: 'flex', flexDirection: 'column', gap: 22, opacity: 1 - 0.35 * proc}}>
				{cards.map((t, i) => (
					<div key={t} style={{display: 'flex', alignItems: 'center', gap: 28, padding: '26px 32px', borderRadius: 18, background: 'rgba(244,238,227,0.07)', border: `2px solid ${C.whiteFaint}`, ...rise(frame, c(2 + i), 26, 20)}}>
						<div style={{width: 64, height: 64, borderRadius: 32, border: `3px solid ${C.white}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 700, fontSize: 32, color: C.white, flexShrink: 0}}>{i + 1}</div>
						<div style={{fontFamily: sans, fontSize: 42, fontWeight: 600, color: C.white, lineHeight: 1.15}}>{t}</div>
					</div>
				))}
			</div>
			<div style={{position: 'absolute', top: 1025, left: 90, ...rise(frame, c(5), 20)}}>
				<Chip color={C.amber} fontSize={34}>Uno de los tres: calificado como gravísimo</Chip>
			</div>
			{/* procedure */}
			<div style={{position: 'absolute', top: 1140, left: 90, right: 90, opacity: proc}}>
				<div style={{position: 'relative', height: 200}}>
					<div style={{position: 'absolute', top: 23, left: 60, right: 60, height: 3, background: C.whiteFaint}} />
					<div style={{position: 'absolute', top: 23, left: 60, width: `${45 * prog(frame, c(6, 10), 40)}%`, height: 3, background: C.white}} />
					{steps.map((s, i) => {
						const x = ['0%', '50%', '100%'][i];
						const active = i === 1;
						return (
							<div key={s} style={{position: 'absolute', left: x, top: 0, transform: `translateX(${i === 0 ? 0 : i === 1 ? -50 : -100}%)`, display: 'flex', flexDirection: 'column', alignItems: i === 0 ? 'flex-start' : i === 1 ? 'center' : 'flex-end', width: 300, opacity: prog(frame, c(6, i * 14), 18)}}>
								<div style={{width: 48, height: 48, borderRadius: 24, marginLeft: i === 0 ? 36 : 0, marginRight: i === 2 ? 36 : 0, border: `3px solid ${active ? C.amber : C.white}`, background: i === 0 ? C.white : active ? `rgba(227,163,58,${0.2 + 0.3 * pulse})` : C.bgTop}} />
								<div style={{marginTop: 18, fontFamily: sans, fontSize: 32, fontWeight: 600, color: active ? C.amber : C.white, textAlign: i === 0 ? 'left' : i === 1 ? 'center' : 'right', lineHeight: 1.2}}>{s}</div>
							</div>
						);
					})}
				</div>
			</div>
			<div style={{position: 'absolute', top: 1370, left: 0, right: 0, textAlign: 'center', ...rise(frame, c(7), 20)}}>
				<Chip color={C.white} fontSize={34}>Investigación penal abierta</Chip>
			</div>
		</AbsoluteFill>
	);
};
