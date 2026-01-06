export interface Boid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  group: number;
  lastCollision?: number;
  // NEW: Organic movement properties
  phase?: number; // Individual phase offset for turbulence
  energy?: number; // Individual energy level
}

export type PaletteName = 'Sunset' | 'Ocean' | 'Forest' | 'Cyber' | 'Mono' | 'Neon' | 'Pastel' | 'Fire' | 'Matrix' | 'Berry' | 'Midnight' | 'Glacier' | 'Volcano' | 'CottonCandy' | 'Toxic' | 'Aurora' | 'Candy' | 'Blueprint' | 'Heatmap' | 'Firefly';

export type ShapeType = 'circle' | 'triangle' | 'chevron' | 'square' | 'star' | 'diamond' | 'cross' | 'ring' | 'pentagon' | 'bird' | 'fish' | 'insect' | 'arrow' | 'spiral';

export type CursorTheme = 'Functional' | 'Cyber' | 'Gold' | 'Ghost' | 'Plasma' | 'Inferno' | 'Azure';
export type CursorShape = 'circle' | 'ring' | 'square' | 'diamond' | 'target' | 'plus' | 'crosshair' | 'star' | 'fish' | 'bird';

export type BoundaryMode = 'wrap' | 'bounce';

// Contemporary synthesis instruments
export type InstrumentType = 
  // Experimental / Contemporary
  | 'Granular'   // Granular synthesis
  | 'FM'         // FM synthesis
  | 'Additive'   // Additive synthesis
  | 'Noise'      // Filtered noise textures
  // Classic synth
  | 'Synth'      // Modern polysynth
  | 'Lead'       // Cutting lead
  | 'Acid'       // TB-303 style
  | 'Pad'        // Soft evolving pad
  // Organic
  | 'Glass';     // Crystal clear sine

// Rhythm style - contemporary electronic
export type RhythmStyle = 
  | 'Generative'  // Sparse, unpredictable, algorithmic
  | 'Glitch'      // Broken, stuttery, IDM-style
  | 'Microsound'  // Pointillist, granular textures
  | 'Ambient'     // Slow drift, atmospheric
  | 'IDM'         // Intelligent dance music
  | 'Techno'      // Minimal Berlin-style
  | 'House'       // Deep, not cheesy
  | 'Drone'       // Very slow, sustained
  | 'Chicha'      // Peruvian cumbia
  | 'Funk';       // Groove-based

export interface SimulationParams {
  palette: PaletteName;
  shape: ShapeType; 
  population: number;
  size: number;
  opacity: number;
  friction: number;
  force: number;
  alignment: number;
  cohesion: number;
  separation: number;
  visualRange: number;
  showTrails: boolean;
  boundaryMode: BoundaryMode;
  cursorTheme: CursorTheme;
  cursorShape: CursorShape;
  cursorRadius: number;
  cursorReactionOpacity: number;
  cursorVisualSize: number;
  instrument: InstrumentType;
  // NEW properties
  rhythmStyle: RhythmStyle;
  turbulence: number; // 0-1, organic movement intensity
}

export interface AudioState {
  isPlaying: boolean;
}