import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

for (const w of ['400', '500', '600', '700']) {
	loadFont({family: 'InterLocal', url: staticFile(`fonts/inter-latin-${w}-normal.woff2`), weight: w});
}
for (const w of ['500', '600', '700']) {
	loadFont({family: 'SerifLocal', url: staticFile(`fonts/source-serif-4-latin-${w}-normal.woff2`), weight: w});
}
export const sans = 'InterLocal, sans-serif';
export const serif = 'SerifLocal, serif';

export const C = {
	bgTop: '#0D2233',
	bgBottom: '#132F45',
	deep: '#163B57',
	blue: '#2F6F98',
	river: '#5FA3C9',
	riverLight: '#9CCBE3',
	white: '#F4EEE3',
	whiteDim: 'rgba(244,238,227,0.72)',
	whiteFaint: 'rgba(244,238,227,0.35)',
	earth1: '#8A6A4C',
	earth2: '#6B533E',
	earth3: '#A88763',
	earth4: '#C9AE8A',
	sand: '#D8C3A0',
	green: '#7E9B6A',
	greenDark: '#5D7A4F',
	amber: '#E3A33A',
	amberSoft: 'rgba(227,163,58,0.22)',
	gray: '#7C8A95',
};
