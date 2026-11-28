/** @type {import('tailwindcss').Config} */
export default {
	content: ['./index.html', './src/**/*.{ts,tsx}'],
	theme: { extend: { colors: { ink: '#192620', paper: '#f8f8f6', surface: '#f1f2ef', line: '#e6e7e2', muted: '#777f79', mint: '#75d4b4', coral: '#ee806f', lavender: '#a99ae8', amber: '#eab95f' }, fontFamily: { sans: ['DM Sans', 'sans-serif'], display: ['Manrope', 'sans-serif'] } } },
	plugins: [],
};
