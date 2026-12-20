import {Easing, interpolate, useCurrentFrame} from 'remotion';
import timeline from './timeline.json';

export const FPS = 30;
export type Cue = {text: string; from: number; to: number};
export const sceneById = (id: string) => timeline.scenes.find((s) => s.id === id)!;

/** Frame (relative to the scene) at which cue i starts. */
export const cueAt = (id: string, i: number, offset = 0) => sceneById(id).cues[i].from + offset;

const ease = Easing.bezier(0.33, 0, 0.2, 1);
/** 0→1 progress beginning at `start`, lasting `dur` frames. */
export const prog = (frame: number, start: number, dur = 20) =>
	interpolate(frame, [start, start + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

export const useProg = (start: number, dur = 20) => prog(useCurrentFrame(), start, dur);

/** fade-in + rise style for an element appearing at `start` */
export const rise = (frame: number, start: number, dist = 30, dur = 22) => {
	const p = prog(frame, start, dur);
	return {opacity: p, transform: `translateY(${(1 - p) * dist}px)`};
};

/** opacity for an element visible between start and end (with fades) */
export const vis = (frame: number, start: number, end: number, fade = 14) =>
	Math.min(prog(frame, start, fade), 1 - prog(frame, end - fade, fade));
