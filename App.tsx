import React, { useState } from 'react';
import Simulation from './components/Simulation';
import ControlPanel from './components/ControlPanel';
import AboutPanel from './components/AboutPanel';
import { INITIAL_PARAMS } from './constants';
import { SimulationParams } from './types';

const App: React.FC = () => {
  const [params, setParams] = useState<SimulationParams>(INITIAL_PARAMS);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(false);

  const toggleAudio = () => {
    setAudioEnabled(!audioEnabled);
  };

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const toggleCamera = () => {
      setCameraEnabled(!cameraEnabled);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050505]">
      {/* Background Simulation */}
      <Simulation 
        params={params} 
        audioEnabled={audioEnabled} 
        isPlaying={isPlaying}
        cameraEnabled={cameraEnabled}
      />
      
      {/* UI Overlay */}
      <ControlPanel 
        params={params} 
        setParams={setParams} 
        toggleAudio={toggleAudio}
        audioEnabled={audioEnabled}
        isPlaying={isPlaying}
        togglePlay={togglePlay}
        cameraEnabled={cameraEnabled}
        toggleCamera={toggleCamera}
      />

      <AboutPanel />
      
      {/* Decorative corners */}
      <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-teal-500/30 m-2 pointer-events-none"></div>
      <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-teal-500/30 m-2 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-teal-500/30 m-2 pointer-events-none"></div>
      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-teal-500/30 m-2 pointer-events-none"></div>
    </div>
  );
};

export default App;