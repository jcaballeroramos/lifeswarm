import { SimulationParams } from './types';

export const INITIAL_PARAMS: SimulationParams = {
  palette: 'Ocean',
  shape: 'ring',  // Like v0.9
  population: 5000,  // Good balance
  size: 4,  // Smaller for dense look
  opacity: 0.95,
  friction: 0.94,  // Higher = smoother
  force: 0.5,  // Lower = gentler
  separation: 6.0,  // Lower within groups
  alignment: 5.0,
  cohesion: 10.0,  // HIGH = tight clusters like v0.9
  visualRange: 70,  // Larger for better grouping
  showTrails: false,
  boundaryMode: 'bounce',
  cursorTheme: 'Ghost',
  cursorShape: 'plus',  // Like v0.9
  cursorRadius: 100,  // Like v0.9
  cursorReactionOpacity: 0.80,  // Like v0.9
  cursorVisualSize: 7,  // Like v0.9
  instrument: 'Lead',  // Good for chicha
  rhythmStyle: 'Chicha',  // Chicha style
  turbulence: 0.15,  // Very low for organic calm
};

export const PALETTES: Record<string, string[]> = {
  Sunset: ['#FFC300', '#FF5733', '#C70039', '#900C3F', '#581845'],
  Ocean: ['#CAF0F8', '#90E0EF', '#00B4D8', '#0077B6', '#03045E'],
  Forest: ['#D8F3DC', '#B7E4C7', '#74C69D', '#40916C', '#1B4332'],
  Cyber: ['#FF0055', '#00FFCC', '#CCFF00', '#9D00FF', '#FFFFFF', '#FF00FF'],
  Mono: ['#333333', '#666666', '#999999', '#CCCCCC', '#FFFFFF'],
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
  Aurora: ['#010b19', '#004e64', '#00a896', '#02c39a', '#f0f3bd'],
  Candy: ['#ffbe0b', '#fb5607', '#ff006e', '#8338ec', '#3a86ff'],
  Blueprint: ['#001219', '#005f73', '#0a9396', '#94d2bd', '#e9d8a6'],
  Heatmap: ['#0000ff', '#00ffff', '#00ff00', '#ffff00', '#ff0000'],
  Firefly: ['#710101', '#ED2010', '#FF7F3A', '#FFD700', '#FFFDCC'],
};

export const CURSOR_THEMES: Record<string, [string, string]> = {
    Functional: ['#FF0055', '#00FF00'],
    Cyber: ['#FF00CC', '#00FFFF'],
    Gold: ['#FFFFFF', '#FFD700'],
    Ghost: ['#444444', '#FFFFFF'],
    Plasma: ['#7B2CBF', '#CCFF33'],
    Inferno: ['#FF4500', '#FFD700'],
    Azure: ['#00008B', '#00BFFF'],
};

export const WIKI_CONTEXT = `
# LIFESWARM - Audience Research Tool for Independent Cinema

LIFESWARM is an experimental audiovisual simulation designed for audience research in independent cinema. It uses Craig Reynolds' Boids algorithm (1986) to visualize emergent collective behavior - the same principles that govern audience reactions, social dynamics, and crowd psychology.

## Purpose
This tool helps filmmakers and producers understand:
- **Emergent Behavior**: How individual viewers form collective responses
- **Group Dynamics**: How different audience segments (color groups) naturally cluster and separate
- **Emotional Waves**: How reactions propagate through an audience
- **Interaction Patterns**: How external stimuli (the cursor/hand) affect group cohesion

## The Algorithm
Each particle ("boid") follows three simple rules:
1. **Separation**: Avoid crowding neighbors (especially from other groups)
2. **Alignment**: Steer towards average heading of same-group neighbors
3. **Cohesion**: Move toward center of same-group neighbors

Different color groups represent different audience segments (demographics, psychographics, viewing preferences). The strong separation between groups with tight cohesion within groups mirrors real audience clustering behavior.

## Audio-Visual Synesthesia
The generative music responds to collective boid behavior:
- Density affects rhythm intensity
- Alignment triggers melodic patterns
- Hand gestures control harmonic tension

## Hand Tracking Interaction
When camera is enabled:
- Open hand REPELS particles (like a negative stimulus)
- Pinch gesture ATTRACTS particles (like a compelling moment)
- Hand position controls audio filters and pitch

## Customization
Adjust parameters to simulate different audience scenarios:
- Higher COHESION = More tribal audience behavior
- Higher SEPARATION = More individualistic responses
- Higher TURBULENCE = More unpredictable reactions
- POPULATION = Audience size

Press 'R' to rescatter and observe new emergent patterns.
`;

// ========== SOPHISTICATED SCALES ==========
export const SCALES = {
    // Classic
    MAJOR_PENTATONIC: [0, 2, 4, 7, 9, 12],
    MINOR_PENTATONIC: [0, 3, 5, 7, 10, 12],
    DORIAN: [0, 2, 3, 5, 7, 9, 10, 12],
    LYDIAN: [0, 2, 4, 6, 7, 9, 11, 12],
    MIXOLYDIAN: [0, 2, 4, 5, 7, 9, 10, 12],
    HARMONIC_MINOR: [0, 2, 3, 5, 7, 8, 11, 12],
    PHRYGIAN: [0, 1, 3, 5, 7, 8, 10, 12],
    
    // Contemporary / Experimental
    WHOLE_TONE: [0, 2, 4, 6, 8, 10, 12],
    DIMINISHED: [0, 2, 3, 5, 6, 8, 9, 11, 12],
    AUGMENTED: [0, 3, 4, 7, 8, 11, 12],
    CHROMATIC_CLUSTER: [0, 1, 2, 3, 4, 5],
    MESSIAEN_MODE3: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12], // Olivier Messiaen
    PROMETHEUS: [0, 2, 4, 6, 9, 10, 12], // Scriabin
    ENIGMATIC: [0, 1, 4, 6, 8, 10, 11, 12],
    HIRAJOSHI: [0, 2, 3, 7, 8, 12], // Japanese
    
    // Microtonal approximations (in 12-TET)
    QUARTER_TONE_APPROX: [0, 1, 3, 4, 6, 7, 9, 10, 12],
    SPECTRAL: [0, 4, 7, 10, 14, 17], // Overtone series approx
};

// ========== CHORD SETS BY STYLE ==========
export const CHORD_SETS = {
    // Traditional
    CHICHA: [
        { rootFreq: 110.00, scale: SCALES.MINOR_PENTATONIC },
        { rootFreq: 130.81, scale: SCALES.MAJOR_PENTATONIC },
        { rootFreq: 98.00, scale: SCALES.MIXOLYDIAN },
        { rootFreq: 82.41, scale: SCALES.HARMONIC_MINOR },
    ],
    FUNK: [
        { rootFreq: 82.41, scale: SCALES.MIXOLYDIAN },
        { rootFreq: 55.00, scale: SCALES.DORIAN },
        { rootFreq: 82.41, scale: SCALES.MINOR_PENTATONIC },
        { rootFreq: 73.42, scale: SCALES.MIXOLYDIAN },
    ],
    
    // Contemporary Electronic
    GENERATIVE: [
        { rootFreq: 55.00, scale: SCALES.SPECTRAL },
        { rootFreq: 73.42, scale: SCALES.MESSIAEN_MODE3 },
        { rootFreq: 82.41, scale: SCALES.WHOLE_TONE },
        { rootFreq: 61.74, scale: SCALES.PROMETHEUS },
    ],
    GLITCH: [
        { rootFreq: 110.00, scale: SCALES.CHROMATIC_CLUSTER },
        { rootFreq: 146.83, scale: SCALES.DIMINISHED },
        { rootFreq: 130.81, scale: SCALES.AUGMENTED },
        { rootFreq: 164.81, scale: SCALES.ENIGMATIC },
    ],
    AMBIENT_DEEP: [
        { rootFreq: 36.71, scale: SCALES.LYDIAN },
        { rootFreq: 41.20, scale: SCALES.DORIAN },
        { rootFreq: 32.70, scale: SCALES.PHRYGIAN },
        { rootFreq: 43.65, scale: SCALES.HIRAJOSHI },
    ],
    MICROSOUND: [
        { rootFreq: 220.00, scale: SCALES.QUARTER_TONE_APPROX },
        { rootFreq: 261.63, scale: SCALES.SPECTRAL },
        { rootFreq: 196.00, scale: SCALES.MESSIAEN_MODE3 },
        { rootFreq: 293.66, scale: SCALES.PROMETHEUS },
    ],
    IDM: [
        { rootFreq: 130.81, scale: SCALES.WHOLE_TONE },
        { rootFreq: 155.56, scale: SCALES.AUGMENTED },
        { rootFreq: 174.61, scale: SCALES.DIMINISHED },
        { rootFreq: 196.00, scale: SCALES.ENIGMATIC },
    ],
    DRONE: [
        { rootFreq: 27.50, scale: SCALES.SPECTRAL },
        { rootFreq: 32.70, scale: SCALES.LYDIAN },
        { rootFreq: 36.71, scale: SCALES.DORIAN },
        { rootFreq: 41.20, scale: SCALES.PHRYGIAN },
    ],
    TECHNO: [
        { rootFreq: 55.00, scale: SCALES.MINOR_PENTATONIC },
        { rootFreq: 65.41, scale: SCALES.DORIAN },
        { rootFreq: 73.42, scale: SCALES.PHRYGIAN },
        { rootFreq: 82.41, scale: SCALES.HARMONIC_MINOR },
    ],
    HOUSE: [
        { rootFreq: 73.42, scale: SCALES.DORIAN },
        { rootFreq: 82.41, scale: SCALES.MIXOLYDIAN },
        { rootFreq: 98.00, scale: SCALES.MAJOR_PENTATONIC },
        { rootFreq: 110.00, scale: SCALES.DORIAN },
    ],
};

// ========== POLYRHYTHMIC PATTERNS (16 Steps with velocity 0-4) ==========
// These are NOT machacón - using polyrhythms, odd groupings, and space
export const PATTERNS = {
    // === GENERATIVE / EXPERIMENTAL ===
    GEN_A: { // Sparse, unpredictable
        kick:  [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0],
        snare: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 2, 0, 0],
        hat:   [0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
        bass:  [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    },
    GEN_B: { // 7/8 feel in 16
        kick:  [3, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0],
        snare: [0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
        hat:   [1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1],
        bass:  [2, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 2, 0]
    },
    GEN_C: { // Almost silent, textural
        kick:  [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        hat:   [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
        bass:  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    },
    
    // === GLITCH / IDM ===
    GLITCH_A: { // Broken, stuttery
        kick:  [3, 2, 0, 0, 1, 0, 0, 3, 0, 1, 0, 0, 2, 0, 1, 0],
        snare: [0, 0, 2, 1, 0, 0, 2, 0, 1, 0, 2, 0, 0, 1, 0, 2],
        hat:   [1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0],
        bass:  [2, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 0, 2, 0, 1]
    },
    GLITCH_B: { // Quintuplet feel
        kick:  [3, 0, 0, 2, 0, 0, 0, 1, 0, 0, 3, 0, 0, 1, 0, 0],
        snare: [0, 0, 2, 0, 0, 1, 0, 0, 2, 0, 0, 0, 2, 0, 0, 1],
        hat:   [0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0],
        bass:  [2, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 2, 0, 0, 0]
    },
    
    // === MICROSOUND / GRANULAR ===
    MICRO_A: { // Pointillist
        kick:  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
        hat:   [0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
        bass:  [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]
    },
    MICRO_B: { // Grain clouds
        kick:  [2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2],
        snare: [0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
        hat:   [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0],
        bass:  [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]
    },
    
    // === AMBIENT / DRONE ===
    AMBIENT_A: {
        kick:  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        hat:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        bass:  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    },
    AMBIENT_B: {
        kick:  [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        hat:   [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        bass:  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    },
    
    // === TECHNO (but not machacón - minimal) ===
    TECHNO_MIN_A: { // Berlin dub techno
        kick:  [3, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0],
        snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        hat:   [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        bass:  [2, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 2]
    },
    TECHNO_MIN_B: { // Hypnotic
        kick:  [3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0],
        snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0],
        hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        bass:  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    },
    
    // === HOUSE (deep, not cheesy) ===
    HOUSE_DEEP_A: {
        kick:  [3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0],
        snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        hat:   [0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 1],
        bass:  [2, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0]
    },
    HOUSE_DEEP_B: {
        kick:  [3, 0, 0, 0, 3, 0, 0, 1, 3, 0, 0, 0, 3, 0, 0, 0],
        snare: [0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
        hat:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 2],
        bass:  [2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 2, 0]
    },
    
    // === CHICHA / FUNK (psychedelic cumbia) ===
    CHICHA_A: {
        kick:  [3, 0, 0, 0, 0, 0, 2, 0, 3, 0, 0, 0, 0, 0, 2, 0], 
        snare: [0, 0, 2, 0, 1, 0, 0, 2, 0, 0, 2, 0, 1, 0, 0, 1], 
        hat:   [1, 2, 1, 2, 1, 2, 1, 3, 1, 2, 1, 2, 1, 2, 1, 3], 
        bass:  [2, 0, 0, 1, 0, 0, 1, 0, 2, 0, 0, 1, 0, 0, 1, 0]
    },
    CHICHA_B: {
        kick:  [3, 0, 0, 1, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0, 2, 1], 
        snare: [0, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 2, 0, 1, 0], 
        hat:   [1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 3], 
        bass:  [2, 0, 1, 0, 0, 2, 0, 0, 0, 0, 2, 0, 1, 0, 0, 2]
    },
    FUNK_A: {
        kick:  [3, 0, 0, 2, 0, 0, 0, 2, 0, 0, 3, 0, 0, 2, 0, 1],
        snare: [0, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 2, 0, 0, 1],
        hat:   [1, 2, 1, 2, 1, 2, 1, 3, 1, 2, 1, 2, 1, 2, 1, 2], 
        bass:  [2, 0, 1, 2, 0, 1, 0, 0, 0, 2, 0, 0, 1, 0, 2, 0]
    },
    FUNK_B: {
        kick:  [3, 0, 0, 0, 0, 2, 0, 0, 3, 0, 0, 1, 0, 0, 2, 0],
        snare: [0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 0, 0, 2, 0, 0, 2],
        hat:   [2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 3], 
        bass:  [2, 0, 0, 1, 0, 2, 0, 1, 0, 0, 2, 0, 0, 1, 0, 2]
    },
};

// ========== RHYTHM STYLE MAPPINGS ==========
export const RHYTHM_PATTERNS: Record<string, (keyof typeof PATTERNS)[]> = {
    'Generative': ['GEN_A', 'GEN_B', 'GEN_C'],
    'Glitch': ['GLITCH_A', 'GLITCH_B', 'GEN_B'],
    'Microsound': ['MICRO_A', 'MICRO_B', 'GEN_C'],
    'Ambient': ['AMBIENT_A', 'AMBIENT_B', 'GEN_C'],
    'IDM': ['GLITCH_A', 'GLITCH_B', 'MICRO_A'],
    'Techno': ['TECHNO_MIN_A', 'TECHNO_MIN_B'],
    'House': ['HOUSE_DEEP_A', 'HOUSE_DEEP_B'],
    'Chicha': ['CHICHA_A', 'CHICHA_B', 'FUNK_A', 'FUNK_B'],
    'Funk': ['FUNK_A', 'FUNK_B', 'CHICHA_A', 'CHICHA_B'],
    'Drone': ['AMBIENT_A', 'AMBIENT_B'],
};

export const RHYTHM_CHORDS: Record<string, (keyof typeof CHORD_SETS)[]> = {
    'Generative': ['GENERATIVE', 'MICROSOUND'],
    'Glitch': ['GLITCH', 'IDM'],
    'Microsound': ['MICROSOUND', 'GENERATIVE'],
    'Ambient': ['AMBIENT_DEEP', 'DRONE'],
    'IDM': ['IDM', 'GLITCH'],
    'Techno': ['TECHNO', 'IDM'],
    'House': ['HOUSE', 'FUNK'],
    'Chicha': ['CHICHA', 'FUNK'],
    'Funk': ['FUNK', 'CHICHA'],
    'Drone': ['DRONE', 'AMBIENT_DEEP'],
};

export const RHYTHM_TEMPOS: Record<string, [number, number]> = {
    'Generative': [50, 90],      // Slow, contemplative
    'Glitch': [100, 170],        // Variable, broken
    'Microsound': [40, 80],      // Very slow, granular
    'Ambient': [50, 75],         // Slow drift
    'IDM': [80, 160],            // Wildly variable
    'Techno': [120, 138],        // Hypnotic range
    'House': [118, 128],         // Classic range
    'Chicha': [90, 115],         // Cumbia feel
    'Funk': [95, 120],           // Groove range
    'Drone': [30, 60],           // Very slow
};