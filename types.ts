export interface Boid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  group: number;
  lastCollision?: number; // Timestamp for visual feedback
}

export type PaletteName = 'Sunset' | 'Ocean' | 'Forest' | 'Cyber' | 'Mono' | 'Neon' | 'Pastel' | 'Fire' | 'Matrix' | 'Berry' | 'Midnight' | 'Glacier' | 'Volcano' | 'CottonCandy' | 'Toxic' | 'Aurora' | 'Candy' | 'Blueprint' | 'Heatmap' | 'Firefly';

export type ShapeType = 'circle' | 'triangle' | 'chevron' | 'square' | 'star' | 'diamond' | 'cross' | 'ring' | 'pentagon' | 'bird' | 'fish' | 'insect' | 'arrow' | 'spiral';

export type CursorTheme = 'Functional' | 'Cyber' | 'Gold' | 'Ghost' | 'Plasma' | 'Inferno' | 'Azure';
export type CursorShape = 'circle' | 'ring' | 'square' | 'diamond' | 'target' | 'plus' | 'crosshair' | 'star' | 'fish' | 'bird';

export type BoundaryMode = 'wrap' | 'bounce';

export type InstrumentType = 'Glass' | 'Pluck' | 'Retro' | 'Mallet' | 'Synth' | 'Chime' | 'Drone' | '8Bit' | 'Flute' | 'Rhodes' | 'Marimba' | 'Koto';

export interface SimulationParams {
  palette: PaletteName;
  shape: ShapeType; 
  population: number;
  size: number;
  opacity: number; // 0 to 1
  friction: number; // 0 to 1
  force: number; // Multiplier for steering forces
  alignment: number;
  cohesion: number;
  separation: number;
  visualRange: number;
  showTrails: boolean;
  boundaryMode: BoundaryMode; // New Wall Mode
  // Interaction Settings
  cursorTheme: CursorTheme;
  cursorShape: CursorShape;
  cursorRadius: number;
  cursorReactionOpacity: number; // New variable for interaction opacity
  cursorVisualSize: number; // New visual size slider
  // Audio
  instrument: InstrumentType;
}

export interface AudioState {
  isPlaying: boolean;
}