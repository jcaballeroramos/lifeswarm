import React, { useState } from 'react';
import { SimulationParams, PaletteName, ShapeType, CursorTheme, CursorShape, InstrumentType, RhythmStyle } from '../types';
import { PALETTES, CURSOR_THEMES, INITIAL_PARAMS, RHYTHM_TEMPOS } from '../constants';

interface ControlPanelProps {
  params: SimulationParams;
  setParams: React.Dispatch<React.SetStateAction<SimulationParams>>;
  toggleAudio: () => void;
  audioEnabled: boolean;
  isPlaying: boolean;
  togglePlay: () => void;
  cameraEnabled: boolean;
  toggleCamera: () => void;
}

const TOOLTIPS: Record<string, string> = {
  PLAY: "Start or pause the simulation physics engine.",
  AUDIO: "Toggle the generative rhythmic sequencer.",
  CAM: "Enable Webcam for hand tracking interaction.",
  PALETTE: "Color theme applied to the flocking groups.",
  SHAPE: "Geometric form of the entities. Directional shapes rotate with velocity.",
  CURSOR_THEME: "Color scheme for your interaction cursor (Repel/Attract colors).",
  CURSOR_SHAPE: "Geometric shape of your interaction cursor.",
  CURSOR_RAD: "The physics radius of the cursor influence.",
  CURSOR_OPACITY: "How transparent the boids become when touched (ghost effect).",
  CURSOR_SIZE: "The visual size of the cursor icon.",
  BOUNDARY: "Switch between 'WRAP' (teleport) and 'BOUNCE' (deflect).",
  TRAILS: "Show velocity indicators for flocking boids.",
  POPULATION: "Total number of entities (up to 15,000). More = complex patterns.",
  SIZE: "Radius/Scale of each boid.",
  OPACITY: "Transparency (Alpha). Lower values create ghostly trails.",
  FRICTION: "Movement resistance. High = liquid. Low = icy.",
  FORCE: "Global strength multiplier for all steering behaviors.",
  SEPARATION: "Personal space. Higher values spread boids out.",
  ALIGNMENT: "Peer pressure. Boids steer towards group heading.",
  COHESION: "Social instinct. Boids steer towards group center.",
  RAD: "Visual Radius. How far each boid can see.",
  INSTRUMENT: "Synthesis method: Granular, FM, Additive, classic synth voices.",
  RHYTHM: "Contemporary electronic: Generative, Glitch, Microsound, IDM, Ambient...",
  TURBULENCE: "Organic movement intensity. Higher = more natural, chaotic flow.",
};

const SliderControl: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  onHover: (key: string | null) => void;
  tooltipKey: string;
  unit?: string;
}> = ({ label, value, min, max, step, onChange, onHover, tooltipKey, unit = '' }) => (
  <div 
    className="mb-3 group"
    onMouseEnter={() => onHover(tooltipKey)}
    onMouseLeave={() => onHover(null)}
  >
    <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 mb-1 group-hover:text-teal-400 transition-colors">
      <span>{label}</span>
      <span className="font-mono text-teal-100">{value.toFixed(step < 1 ? 2 : 0)}{unit}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-teal-500 hover:accent-teal-400"
    />
  </div>
);

const ToggleControl: React.FC<{
  label: string;
  value: boolean;
  onChange: (val: boolean) => void;
  onHover: (key: string | null) => void;
  tooltipKey: string;
}> = ({ label, value, onChange, onHover, tooltipKey }) => (
  <div 
    className="mb-3 flex justify-between items-center group cursor-pointer"
    onClick={() => onChange(!value)}
    onMouseEnter={() => onHover(tooltipKey)}
    onMouseLeave={() => onHover(null)}
  >
    <span className="text-[10px] font-bold text-gray-400 group-hover:text-teal-400 transition-colors">{label}</span>
    <div className={`w-8 h-4 rounded-full p-0.5 transition-colors ${value ? 'bg-teal-600' : 'bg-gray-700'}`}>
       <div className={`w-3 h-3 bg-white rounded-full shadow-sm transform transition-transform ${value ? 'translate-x-4' : 'translate-x-0'}`} />
    </div>
  </div>
);

const ControlPanel: React.FC<ControlPanelProps> = ({ params, setParams, toggleAudio, audioEnabled, isPlaying, togglePlay, cameraEnabled, toggleCamera }) => {
  const [hoveredInfo, setHoveredInfo] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const cycleShape = (direction: 1 | -1) => {
    const shapes: ShapeType[] = ['bird', 'fish', 'insect', 'arrow', 'triangle', 'chevron', 'circle', 'square', 'star', 'diamond', 'cross', 'ring', 'pentagon', 'spiral'];
    const idx = shapes.indexOf(params.shape);
    const newIdx = (idx + direction + shapes.length) % shapes.length;
    setParams(p => ({ ...p, shape: shapes[newIdx] }));
  };

  const updateParam = (key: keyof SimulationParams, val: any) => {
    setParams(p => ({ ...p, [key]: val }));
  };

  const resetParams = () => {
    setParams({
        ...INITIAL_PARAMS,
        palette: params.palette, 
        cursorTheme: params.cursorTheme
    });
    // Also rescatter boids
    if ((window as any).lifeswarmRescatter) {
      (window as any).lifeswarmRescatter();
    }
  };
  
  const rescatter = () => {
    if ((window as any).lifeswarmRescatter) {
      (window as any).lifeswarmRescatter();
    }
  };

  const tempoRange = RHYTHM_TEMPOS[params.rhythmStyle] || [100, 130];

  return (
    <div className="absolute top-4 left-6 z-10 font-mono flex flex-col pointer-events-auto w-72 transition-all duration-300">
      
      {/* Header */}
      <div className="bg-black/90 backdrop-blur-md p-3 rounded-t border border-white/10 flex justify-between items-center select-none shadow-lg">
         <div className="flex flex-col">
             <span className="text-xs font-bold text-teal-500 tracking-widest">ARTEFACTO</span>
             <span className="text-[9px] text-gray-400 tracking-wider">LIFESWARM v1.0</span>
         </div>
         <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="text-gray-400 hover:text-white focus:outline-none p-1"
         >
            {isCollapsed ? '▼' : '▲'}
         </button>
      </div>

      {/* Main Content */}
      {!isCollapsed && (
        <div className="bg-black/80 backdrop-blur-xl p-4 border-x border-b border-white/10 space-y-4 shadow-2xl rounded-b flex flex-col">
          
          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-2 mb-2 shrink-0">
            <button 
                onClick={togglePlay}
                onMouseEnter={() => setHoveredInfo("PLAY")}
                onMouseLeave={() => setHoveredInfo(null)}
                className={`text-[9px] font-bold py-2 px-1 rounded border transition-all ${isPlaying ? 'bg-teal-900/40 border-teal-700 text-teal-300' : 'bg-yellow-900/40 border-yellow-700 text-yellow-300'}`}
            >
                {isPlaying ? 'PAUSE' : 'RESUME'}
            </button>
            <button 
                onClick={toggleAudio}
                onMouseEnter={() => setHoveredInfo("AUDIO")}
                onMouseLeave={() => setHoveredInfo(null)}
                className={`text-[9px] font-bold py-2 px-1 rounded border transition-all ${audioEnabled ? 'bg-green-900/40 border-green-700 text-green-300' : 'bg-gray-800 border-gray-600 text-gray-400'}`}
            >
                {audioEnabled ? 'SOUND: ON' : 'SOUND: OFF'}
            </button>
            <button 
                onClick={toggleCamera}
                onMouseEnter={() => setHoveredInfo("CAM")}
                onMouseLeave={() => setHoveredInfo(null)}
                className={`text-[9px] font-bold py-2 px-1 rounded border transition-all ${cameraEnabled ? 'bg-red-900/40 border-red-600 text-red-300' : 'bg-gray-800 border-gray-600 text-gray-400'}`}
            >
                {cameraEnabled ? 'CAM: ON' : 'CAM: OFF'}
            </button>
          </div>

          <div className="space-y-4 overflow-y-auto pr-2 scrollbar-thin max-h-[55vh]">
            
            {/* Aesthetics */}
            <div>
               <div className="text-[9px] text-gray-600 font-bold mb-2 border-b border-gray-800 pb-1">AESTHETICS</div>
               
               {/* Palette Selector */}
               <div 
                 className="mb-3"
                 onMouseEnter={() => setHoveredInfo("PALETTE")}
                 onMouseLeave={() => setHoveredInfo(null)}
               >
                 <div className="flex justify-between items-center mb-1">
                     <span className="text-[10px] font-bold text-gray-400">THEME</span>
                     <select 
                        value={params.palette}
                        onChange={(e) => updateParam('palette', e.target.value as PaletteName)}
                        className="bg-gray-900 border border-gray-700 text-teal-100 text-[10px] rounded px-1 py-0.5 outline-none focus:border-teal-500 uppercase cursor-pointer hover:bg-gray-800 transition-colors w-28"
                     >
                        {Object.keys(PALETTES).map((name) => (
                            <option key={name} value={name}>{name}</option>
                        ))}
                     </select>
                 </div>
                 <div className="flex h-1.5 w-full rounded-sm overflow-hidden gap-[1px] opacity-80 mt-1">
                    {PALETTES[params.palette]?.map((color, i) => (
                        <div key={i} style={{ backgroundColor: color }} className="flex-1" />
                    ))}
                 </div>
               </div>

               {/* Shape Selector */}
               <div 
                 className="mb-3 flex justify-between items-center group"
                 onMouseEnter={() => setHoveredInfo("SHAPE")}
                 onMouseLeave={() => setHoveredInfo(null)}
               >
                 <span className="text-[10px] font-bold text-gray-400 group-hover:text-teal-400">SHAPE</span>
                 <div className="flex items-center gap-2">
                    <button onClick={() => cycleShape(-1)} className="text-gray-500 hover:text-white px-1">‹</button>
                    <span className="text-[10px] text-teal-100 min-w-[50px] text-center uppercase">{params.shape}</span>
                    <button onClick={() => cycleShape(1)} className="text-gray-500 hover:text-white px-1">›</button>
                 </div>
               </div>
            </div>

            {/* Audio Settings - IMPROVED */}
            <div>
               <div className="text-[9px] text-gray-600 font-bold mb-2 border-b border-gray-800 pb-1">
                 AUDIO <span className="text-teal-600 ml-1">{tempoRange[0]}-{tempoRange[1]} BPM</span>
               </div>
               
               {/* Rhythm Style - Contemporary Electronic */}
               <div 
                 className="mb-3"
                 onMouseEnter={() => setHoveredInfo("RHYTHM")}
                 onMouseLeave={() => setHoveredInfo(null)}
               >
                 <div className="flex justify-between items-center">
                     <span className="text-[10px] font-bold text-gray-400">RHYTHM</span>
                     <select 
                        value={params.rhythmStyle}
                        onChange={(e) => updateParam('rhythmStyle', e.target.value as RhythmStyle)}
                        className="bg-gray-900 border border-gray-700 text-teal-100 text-[10px] rounded px-1 py-0.5 outline-none focus:border-teal-500 uppercase cursor-pointer hover:bg-gray-800 transition-colors w-28"
                     >
                        <option value="Generative">GENERATIVE</option>
                        <option value="Glitch">GLITCH</option>
                        <option value="Microsound">MICROSOUND</option>
                        <option value="Ambient">AMBIENT</option>
                        <option value="IDM">IDM</option>
                        <option value="Drone">DRONE</option>
                        <option value="Techno">TECHNO</option>
                        <option value="House">HOUSE</option>
                        <option value="Chicha">CHICHA</option>
                        <option value="Funk">FUNK</option>
                     </select>
                 </div>
               </div>

               {/* Instrument - Contemporary Synthesis */}
               <div 
                 className="mb-3"
                 onMouseEnter={() => setHoveredInfo("INSTRUMENT")}
                 onMouseLeave={() => setHoveredInfo(null)}
               >
                 <div className="flex justify-between items-center">
                     <span className="text-[10px] font-bold text-gray-400">INSTRUMENT</span>
                     <select 
                        value={params.instrument}
                        onChange={(e) => updateParam('instrument', e.target.value as InstrumentType)}
                        className="bg-gray-900 border border-gray-700 text-teal-100 text-[10px] rounded px-1 py-0.5 outline-none focus:border-teal-500 uppercase cursor-pointer hover:bg-gray-800 transition-colors w-28"
                     >
                        <optgroup label="Experimental">
                          <option value="Granular">GRANULAR</option>
                          <option value="FM">FM SYNTH</option>
                          <option value="Additive">ADDITIVE</option>
                          <option value="Noise">NOISE</option>
                        </optgroup>
                        <optgroup label="Classic Synth">
                          <option value="Synth">POLYSYNTH</option>
                          <option value="Lead">LEAD</option>
                          <option value="Acid">ACID 303</option>
                          <option value="Pad">PAD</option>
                        </optgroup>
                        <optgroup label="Organic">
                          <option value="Glass">GLASS</option>
                        </optgroup>
                     </select>
                 </div>
               </div>
            </div>

            {/* Interaction Settings */}
            <div>
                <div className="text-[9px] text-gray-600 font-bold mb-2 border-b border-gray-800 pb-1">INTERACTION</div>
                
                {/* Cursor Theme */}
                <div 
                 className="mb-3"
                 onMouseEnter={() => setHoveredInfo("CURSOR_THEME")}
                 onMouseLeave={() => setHoveredInfo(null)}
               >
                 <div className="flex justify-between items-center mb-1">
                     <span className="text-[10px] font-bold text-gray-400">CURSOR COLOR</span>
                     <select 
                        value={params.cursorTheme}
                        onChange={(e) => updateParam('cursorTheme', e.target.value as CursorTheme)}
                        className="bg-gray-900 border border-gray-700 text-teal-100 text-[10px] rounded px-1 py-0.5 outline-none focus:border-teal-500 uppercase cursor-pointer hover:bg-gray-800 transition-colors w-28"
                     >
                        {Object.keys(CURSOR_THEMES).map((name) => (
                            <option key={name} value={name}>{name}</option>
                        ))}
                     </select>
                 </div>
                 <div className="flex h-1.5 w-full rounded-sm overflow-hidden gap-[1px] opacity-80 mt-1">
                    <div style={{ backgroundColor: CURSOR_THEMES[params.cursorTheme][0] }} className="flex-1" />
                    <div style={{ backgroundColor: CURSOR_THEMES[params.cursorTheme][1] }} className="flex-1" />
                 </div>
               </div>

               {/* Cursor Shape */}
               <div 
                 className="mb-3"
                 onMouseEnter={() => setHoveredInfo("CURSOR_SHAPE")}
                 onMouseLeave={() => setHoveredInfo(null)}
               >
                 <div className="flex justify-between items-center">
                     <span className="text-[10px] font-bold text-gray-400">CURSOR SHAPE</span>
                     <select 
                        value={params.cursorShape}
                        onChange={(e) => updateParam('cursorShape', e.target.value as CursorShape)}
                        className="bg-gray-900 border border-gray-700 text-teal-100 text-[10px] rounded px-1 py-0.5 outline-none focus:border-teal-500 uppercase cursor-pointer hover:bg-gray-800 transition-colors w-28"
                     >
                        <option value="circle">CIRCLE</option>
                        <option value="ring">RING</option>
                        <option value="fish">FISH</option>
                        <option value="bird">BIRD</option>
                        <option value="square">SQUARE</option>
                        <option value="diamond">DIAMOND</option>
                        <option value="target">TARGET</option>
                        <option value="plus">PLUS</option>
                        <option value="crosshair">CROSSHAIR</option>
                        <option value="star">STAR</option>
                     </select>
                 </div>
               </div>
               
               <SliderControl 
                  label="CURSOR SIZE" value={params.cursorVisualSize} min={2} max={100} step={1} unit="px"
                  onChange={(v) => updateParam('cursorVisualSize', v)} onHover={setHoveredInfo} tooltipKey="CURSOR_SIZE"
               />

                <SliderControl 
                  label="EFFECT RADIUS" value={params.cursorRadius} min={50} max={600} step={10} unit="px"
                  onChange={(v) => updateParam('cursorRadius', v)} onHover={setHoveredInfo} tooltipKey="CURSOR_RAD"
               />

               <SliderControl 
                  label="REACTION OPACITY" value={params.cursorReactionOpacity} min={0} max={1} step={0.05}
                  onChange={(v) => updateParam('cursorReactionOpacity', v)} onHover={setHoveredInfo} tooltipKey="CURSOR_OPACITY"
               />

            </div>

            {/* Boids Rules */}
            <div>
               <div className="text-[9px] text-gray-600 font-bold mb-2 border-b border-gray-800 pb-1">FLOCKING RULES</div>
               
               {/* Wall Mode */}
               <div 
                 className="mb-3 flex justify-between items-center group cursor-pointer"
                 onClick={() => updateParam('boundaryMode', params.boundaryMode === 'wrap' ? 'bounce' : 'wrap')}
                 onMouseEnter={() => setHoveredInfo("BOUNDARY")}
                 onMouseLeave={() => setHoveredInfo(null)}
               >
                 <span className="text-[10px] font-bold text-gray-400 group-hover:text-teal-400 transition-colors">WALL MODE</span>
                 <div className="flex items-center bg-gray-900 border border-gray-700 rounded p-0.5">
                     <span className={`px-2 py-0.5 text-[9px] rounded ${params.boundaryMode === 'wrap' ? 'bg-teal-700 text-white' : 'text-gray-500'}`}>WRAP</span>
                     <span className={`px-2 py-0.5 text-[9px] rounded ${params.boundaryMode === 'bounce' ? 'bg-teal-700 text-white' : 'text-gray-500'}`}>BOUNCE</span>
                 </div>
               </div>

               <ToggleControl 
                 label="SHOW TRAILS" 
                 value={params.showTrails} 
                 onChange={(v) => updateParam('showTrails', v)} 
                 onHover={setHoveredInfo} 
                 tooltipKey="TRAILS"
               />

               {/* POPULATION - Increased to 15,000 */}
               <SliderControl 
                  label="POPULATION" value={params.population} min={0} max={15000} step={100}
                  onChange={(v) => updateParam('population', v)} onHover={setHoveredInfo} tooltipKey="POPULATION"
               />

               {/* TURBULENCE - NEW */}
               <SliderControl 
                  label="TURBULENCE" value={params.turbulence} min={0} max={1} step={0.05}
                  onChange={(v) => updateParam('turbulence', v)} onHover={setHoveredInfo} tooltipKey="TURBULENCE"
               />

               <SliderControl 
                  label="SIZE" value={params.size} min={0.5} max={10} step={0.1} unit="px"
                  onChange={(v) => updateParam('size', v)} onHover={setHoveredInfo} tooltipKey="SIZE"
               />
               <SliderControl 
                  label="OPACITY" value={params.opacity} min={0.1} max={1} step={0.05}
                  onChange={(v) => updateParam('opacity', v)} onHover={setHoveredInfo} tooltipKey="OPACITY"
               />
               <SliderControl 
                  label="FRICTION" value={params.friction} min={0.80} max={0.99} step={0.01}
                  onChange={(v) => updateParam('friction', v)} onHover={setHoveredInfo} tooltipKey="FRICTION"
               />
               <SliderControl 
                  label="FORCE" value={params.force} min={0.1} max={5} step={0.1} unit="x"
                  onChange={(v) => updateParam('force', v)} onHover={setHoveredInfo} tooltipKey="FORCE"
               />
               <SliderControl 
                  label="SEPARATION" value={params.separation} min={0} max={10} step={0.1}
                  onChange={(v) => updateParam('separation', v)} onHover={setHoveredInfo} tooltipKey="SEPARATION"
               />
               <SliderControl 
                  label="ALIGNMENT" value={params.alignment} min={0} max={10} step={0.1}
                  onChange={(v) => updateParam('alignment', v)} onHover={setHoveredInfo} tooltipKey="ALIGNMENT"
               />
               <SliderControl 
                  label="COHESION" value={params.cohesion} min={0} max={10} step={0.1}
                  onChange={(v) => updateParam('cohesion', v)} onHover={setHoveredInfo} tooltipKey="COHESION"
               />
               <SliderControl 
                  label="VISUAL RANGE" value={params.visualRange} min={10} max={300} step={5} unit="px"
                  onChange={(v) => updateParam('visualRange', v)} onHover={setHoveredInfo} tooltipKey="RAD"
               />
            </div>
          </div>
          
          <div className="pt-2 border-t border-white/5 flex justify-between items-center shrink-0">
             <button 
                onClick={rescatter}
                className="text-[9px] text-gray-500 hover:text-teal-400 transition-colors cursor-pointer"
             >
                PRESS 'R' TO RESCATTER
             </button>
             <button 
                onClick={resetParams}
                className="text-[9px] font-bold text-teal-500 hover:text-teal-300 border border-teal-800/50 px-2 py-0.5 rounded bg-teal-900/20 hover:bg-teal-900/40 transition-all"
             >
                RESET DEFAULTS
             </button>
          </div>

          {/* Info Terminal */}
          <div className="mt-2 min-h-[50px] p-2 bg-black/40 border border-teal-900/50 rounded flex items-center shrink-0">
            {hoveredInfo ? (
               <div className="animate-in fade-in duration-200">
                  <span className="text-[9px] text-teal-500 font-bold mr-2">[{hoveredInfo}]</span>
                  <span className="text-[10px] text-gray-300 leading-3">{TOOLTIPS[hoveredInfo]}</span>
               </div>
            ) : (
                <span className="text-[9px] text-gray-700 italic">Hover controls for info...</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ControlPanel;