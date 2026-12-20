import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import timeline from './timeline.json';
import {C, sans} from './theme';

const all = timeline.scenes.flatMap((s) => s.cues.map((c) => ({text: c.text, from: c.from + s.startFrame, to: c.to + s.startFrame})));

export const Subtitles: React.FC = () => {
	const frame = useCurrentFrame();
	const idx = all.findIndex((c, i) => {
		const next = all[i + 1];
		// keep a cue on screen through short gaps until the next one starts (max 12 frames)
		const end = next ? Math.min(next.from, c.to + 12) : c.to + 12;
		return frame >= c.from && frame < end;
	});
	if (idx < 0) return null;
	const c = all[idx];
	const op = interpolate(frame, [c.from, c.from + 5], [0, 1], {extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 250}}>
			<div
				style={{
					maxWidth: 940,
					padding: '18px 28px',
					background: 'rgba(8,22,33,0.78)',
					borderRadius: 14,
					color: C.white,
					fontFamily: sans,
					fontSize: 42,
					fontWeight: 500,
					lineHeight: 1.28,
					textAlign: 'center',
					opacity: op,
					letterSpacing: -0.2,
				}}
			>
				{c.text}
			</div>
		</AbsoluteFill>
	);
};
