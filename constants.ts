import { SimulationParams } from './types';

export const INITIAL_PARAMS: SimulationParams = {
  palette: 'Ocean',
  shape: 'ring',
  population: 5000,
  size: 7.7,
  opacity: 1.0,
  friction: 0.85,
  force: 0.8,
  separation: 10.0,
  alignment: 10.0,
  cohesion: 6.1,
  visualRange: 35,
  showTrails: false, // Default Off
  boundaryMode: 'bounce', // Default Bounce
  cursorTheme: 'Ghost',
  cursorShape: 'plus',
  cursorRadius: 100,
  cursorReactionOpacity: 0.8,
  cursorVisualSize: 2,
  instrument: 'Pluck',
};

export const PALETTES: Record<string, string[]> = {
  Sunset: ['#FFC300', '#FF5733', '#C70039', '#900C3F', '#581845'],
  Ocean: ['#CAF0F8', '#90E0EF', '#00B4D8', '#0077B6', '#03045E'],
  Forest: ['#D8F3DC', '#B7E4C7', '#74C69D', '#40916C', '#1B4332'],
  Cyber: ['#FF0055', '#00FFCC', '#CCFF00', '#9D00FF', '#FFFFFF', '#FF00FF'],
  Mono: ['#333333', '#666666', '#999999', '#CCCCCC', '#FFFFFF'],
  
  // Vibrant & Diverse Palettes
  Neon: ['#FF00FF', '#00FFFF', '#FFFF00', '#FF00CC', '#00CCFF'],
  Pastel: ['#FFB3BA', '#FFDFBA', '#FFFFBA', '#BAFFC9', '#BAE1FF'],
  Fire: ['#6A040F', '#9D0208', '#D00000', '#DC2F02', '#E85D04', '#F48C06', '#FAA307', '#FFBA08'],
  Matrix: ['#00FF41', '#008F11', '#003B00', '#0D0208'],
  Berry: ['#590d22', '#800f2f', '#a4133c', '#c9184a', '#ff4d6d'],
  Midnight: ['#000000', '#14213d', '#2c003e', '#3c096c', '#5a189a', '#7b2cbf', '#9d4edd'],
  Glacier: ['#ffffff', '#e3f2fd', '#bbdefb', '#90caf9', '#64b5f6', '#78909c', '#546e7a'],
  Volcano: ['#370617', '#6a040f', '#9d0208', '#d00000', '#dc2f02', '#e85d04', '#f48c06', '#faa307'],
  CottonCandy: ['#cdb4db', '#ffc8dd', '#ffafcc', '#bde0fe', '#a2d2ff'],
  Toxic: ['#ccff33', '#9ef01a', '#70e000', '#38b000', '#008000', '#004b23'],
  
  // New Additions
  Aurora: ['#010b19', '#004e64', '#00a896', '#02c39a', '#f0f3bd'],
  Candy: ['#ffbe0b', '#fb5607', '#ff006e', '#8338ec', '#3a86ff'],
  Blueprint: ['#001219', '#005f73', '#0a9396', '#94d2bd', '#e9d8a6'],
  Heatmap: ['#0000ff', '#00ffff', '#00ff00', '#ffff00', '#ff0000'],
  Firefly: ['#710101', '#ED2010', '#FF7F3A', '#FFD700', '#FFFDCC'],
};

// [Repel Color, Attract Color]
export const CURSOR_THEMES: Record<string, [string, string]> = {
    Functional: ['#FF0055', '#00FF00'], // Red / Green
    Cyber: ['#FF00CC', '#00FFFF'], // Hot Pink / Cyan
    Gold: ['#FFFFFF', '#FFD700'], // White / Gold
    Ghost: ['#444444', '#FFFFFF'], // Dark Gray / White
    Plasma: ['#7B2CBF', '#CCFF33'], // Purple / Lime
    Inferno: ['#FF4500', '#FFD700'], // OrangeRed / Gold
    Azure: ['#00008B', '#00BFFF'], // DarkBlue / DeepSkyBlue
};

export const WIKI_CONTEXT = `
Boids is an artificial life program... (context remains the same)
`;

// Musical Scales (intervals in semitones relative to root)
export const SCALES = {
    MAJOR_PENTATONIC: [0, 2, 4, 7, 9, 12],
    MINOR_PENTATONIC: [0, 3, 5, 7, 10, 12],
    LYDIAN: [0, 2, 4, 6, 7, 9, 11, 12],
    DORIAN: [0, 2, 3, 5, 7, 9, 10, 12],
    HARMONIC_RESONANCE: [0, 4, 7, 11, 14, 18], // Major 11th spread for resonance
    WHOLE_TONE: [0, 2, 4, 6, 8, 10, 12],
    PHRYGIAN: [0, 1, 3, 5, 7, 8, 10, 12],
    MIXOLYDIAN: [0, 2, 4, 5, 7, 9, 10, 12],
};

// Chord Progressions definition
export const CHORD_SETS = {
    // Calm: C Major 9 -> F Major 7
    ETHEREAL: [
        { rootFreq: 130.81, scale: SCALES.MAJOR_PENTATONIC }, // C3
        { rootFreq: 174.61, scale: SCALES.LYDIAN },           // F3
    ],
    // Active: D Minor -> A Minor
    MELANCHOLY: [
        { rootFreq: 146.83, scale: SCALES.DORIAN },           // D3
        { rootFreq: 110.00, scale: SCALES.MINOR_PENTATONIC }, // A2
    ],
    // Chaos: E Phrygian dominant feel
    TENSION: [
        { rootFreq: 82.41, scale: SCALES.MINOR_PENTATONIC },  // E2
        { rootFreq: 123.47, scale: SCALES.LYDIAN },           // B2
    ],
    // Sustained, consonant chords, wide intervals
    AMBIENT: [
        { rootFreq: 65.41, scale: SCALES.MAJOR_PENTATONIC },  // C2
        { rootFreq: 98.00, scale: SCALES.MAJOR_PENTATONIC },  // G2
    ],
    // Faster harmonic rhythm, complex chords
    ENERGETIC: [
        { rootFreq: 146.83, scale: SCALES.MIXOLYDIAN },       // D3
        { rootFreq: 196.00, scale: SCALES.DORIAN },           // G3
        { rootFreq: 220.00, scale: SCALES.MINOR_PENTATONIC }, // A3
        { rootFreq: 174.61, scale: SCALES.LYDIAN },           // F3
    ],
    // Dissonant or unusual intervals
    MYSTICAL: [
        { rootFreq: 110.00, scale: SCALES.PHRYGIAN },         // A2
        { rootFreq: 155.56, scale: SCALES.WHOLE_TONE },       // Eb3 (approx)
        { rootFreq: 138.59, scale: SCALES.HARMONIC_RESONANCE }, // C#3
    ],
    // High Resonance: Lush, Major 11th based
    RESONANCE: [
        { rootFreq: 130.81, scale: SCALES.HARMONIC_RESONANCE }, // C3 Major 11
        { rootFreq: 164.81, scale: SCALES.LYDIAN },             // E3 Lydian
        { rootFreq: 196.00, scale: SCALES.MAJOR_PENTATONIC },   // G3
    ]
};