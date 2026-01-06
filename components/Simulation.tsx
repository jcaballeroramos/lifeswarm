import React, { useRef, useEffect, useCallback } from 'react';
import { SimulationParams, Boid, InstrumentType } from '../types';
import { PALETTES, CHORD_SETS } from '../constants';

interface SimulationProps {
  params: SimulationParams;
  audioEnabled: boolean;
  isPlaying: boolean;
  cameraEnabled: boolean;
}

interface SequencerState {
  density: number;
  alignment: number;
  energy: number;
  nextNoteTime: number;
  arpIndex: number;
  arpDirection: number;
}

const Simulation: React.FC<SimulationProps> = ({ params, audioEnabled, isPlaying, cameraEnabled }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const boidsRef = useRef<Boid[]>([]);
  
  // Audio Context & State
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerIDRef = useRef<number>();
  const stepRef = useRef<number>(0);
  const seqRef = useRef<SequencerState>({
    density: 0.5,
    alignment: 5.0,
    energy: 0.5,
    nextNoteTime: 0,
    arpIndex: 0,
    arpDirection: 1
  });

  // Initialize Boids
  useEffect(() => {
    const initBoids = () => {
        const count = params.population;
        // Basic re-initialization if size changes significantly, or just fill gaps
        const currentCount = boidsRef.current.length;
        if (currentCount !== count) {
            const newBoids: Boid[] = [...boidsRef.current];
            if (count > currentCount) {
                for(let i=currentCount; i<count; i++) {
                    newBoids.push({
                        x: Math.random() * window.innerWidth,
                        y: Math.random() * window.innerHeight,
                        vx: (Math.random() - 0.5) * 4,
                        vy: (Math.random() - 0.5) * 4,
                        group: Math.floor(Math.random() * 5)
                    });
                }
            } else {
                newBoids.length = count;
            }
            boidsRef.current = newBoids;
        }
    };
    initBoids();
  }, [params.population]);

  // Audio Context Management
  useEffect(() => {
    if (audioEnabled && !audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
        seqRef.current.nextNoteTime = audioCtxRef.current.currentTime + 0.1;
        scheduleAudio();
    } else if (!audioEnabled && audioCtxRef.current) {
        if (timerIDRef.current) clearTimeout(timerIDRef.current);
        audioCtxRef.current.close();
        audioCtxRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioEnabled]);

  const triggerArp = useCallback((time: number, freq: number, instrument: InstrumentType, dynamics: number) => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    switch(instrument) {
        case 'Glass': osc.type = 'sine'; break;
        case 'Retro': osc.type = 'sawtooth'; break;
        case '8Bit': osc.type = 'square'; break;
        case 'Flute': osc.type = 'triangle'; break;
        case 'Drone': osc.type = 'sawtooth'; break; // Placeholder
        default: osc.type = 'triangle';
    }

    osc.frequency.setValueAtTime(freq, time);
    
    // Simple envelope
    const attack = 0.02;
    const decay = 0.1;
    const sustainLevel = 0.1;
    const release = 0.3;
    
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(dynamics * 0.2, time + attack);
    gain.gain.exponentialRampToValueAtTime(dynamics * sustainLevel, time + attack + decay);
    gain.gain.exponentialRampToValueAtTime(0.001, time + attack + decay + 0.5 + release); // Sustain for a bit

    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(time);
    osc.stop(time + attack + decay + 1.0 + release);
  }, []);

  const scheduleAudio = useCallback(() => {
    if (!audioCtxRef.current || !audioEnabled) return;
    
    const ctx = audioCtxRef.current;
    const lookahead = 25.0; // ms
    const scheduleAheadTime = 0.1; // seconds

    while (seqRef.current.nextNoteTime < ctx.currentTime + scheduleAheadTime) {
        const currentStep = stepRef.current;
        const seq = seqRef.current;
        const step = currentStep;
        const instrument = params.instrument;

        // Determine Chord based on simple progression logic
        const progression = CHORD_SETS.CHICHA;
        const chordForStep = progression[Math.floor(step / 4) % progression.length];

        // --- USER SNIPPET INTEGRATION START ---
        // ARPEGGIATOR (Melodic Fills)
        // Use the passed 'instrument' variable correctly
        const arpProb = 0.2 + (seq.density * 0.6); 
        const isOffbeat = step % 2 !== 0; // Upbeats preferred for Chicha
        
        if (isOffbeat && Math.random() < arpProb && chordForStep && chordForStep.scale.length > 0) {
                const scale = chordForStep.scale;
                let noteIdx;

                // REFINED LOGIC: Map Alignment to Musical Order
                // High Alignment (> 5.0) -> Structured Ping-Pong Arpeggio
                // Low Alignment (< 5.0)  -> Random Note Selection (Chaos)
                if (seq.alignment > 5.0) {
                seq.arpIndex += seq.arpDirection;
                
                // Ping-Pong Bounds Check
                if (seq.arpIndex >= scale.length) {
                    seq.arpIndex = Math.max(0, scale.length - 2); // Turn around
                    seq.arpDirection = -1;
                }
                if (seq.arpIndex < 0) {
                    seq.arpIndex = Math.min(1, scale.length - 1); // Turn around
                    seq.arpDirection = 1;
                }
                noteIdx = seq.arpIndex;
                } else {
                // Chaotic / Random selection
                noteIdx = Math.floor(Math.random() * scale.length);
                seq.arpIndex = noteIdx; // Sync index so structure can resume smoothly later
                }
                
                // Safety Clamp
                noteIdx = Math.max(0, Math.min(noteIdx, scale.length - 1));
                
                const safeIndex = noteIdx;
                const interval = scale[safeIndex];
                
                // Slight Swing
                let swing = 0;
                if (step % 2 === 1) swing = 0.02; 

                const freq = chordForStep.rootFreq * Math.pow(2, interval/12) * 2; // +1 Octave
                const dynamics = 0.5 + (seq.energy * 0.5); 
                
                // IMPORTANT: Pass the instrument selected in UI
                triggerArp(seq.nextNoteTime + swing, freq, instrument, dynamics);
        }
        // --- USER SNIPPET INTEGRATION END ---

        // Advance step
        const secondsPerBeat = 60.0 / 120; // 120 BPM
        const stepDuration = secondsPerBeat / 4; // 16th notes
        seqRef.current.nextNoteTime += stepDuration;
        stepRef.current = (stepRef.current + 1) % 16;
    }

    timerIDRef.current = window.setTimeout(scheduleAudio, lookahead);
  }, [audioEnabled, params.instrument, triggerArp]);

  useEffect(() => {
    if (audioEnabled) {
        scheduleAudio();
    }
  }, [scheduleAudio, audioEnabled]);

  // Animation Loop
  const animate = useCallback(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    
    // Handle Canvas Size
    if (canvasRef.current.width !== window.innerWidth || canvasRef.current.height !== window.innerHeight) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
    }
    const width = canvasRef.current.width;
    const height = canvasRef.current.height;

    // Clear with fade effect? No, simple clear for now
    ctx.fillStyle = '#050505'; // Match background
    ctx.fillRect(0, 0, width, height);

    const boids = boidsRef.current;
    
    if (isPlaying) {
        // Simple Physics
        for (let i = 0; i < boids.length; i++) {
            const b = boids[i];
            
            // Move
            b.x += b.vx;
            b.y += b.vy;

            // Boundary
            if (params.boundaryMode === 'bounce') {
                if (b.x < 0 || b.x > width) b.vx *= -1;
                if (b.y < 0 || b.y > height) b.vy *= -1;
            } else {
                if (b.x < 0) b.x = width;
                else if (b.x > width) b.x = 0;
                if (b.y < 0) b.y = height;
                else if (b.y > height) b.y = 0;
            }
        }
        seqRef.current.density = params.population / 5000;
        seqRef.current.alignment = params.alignment;
        seqRef.current.energy = params.force;
    }

    // Draw
    const palette = PALETTES[params.palette] || PALETTES.Ocean;
    ctx.globalAlpha = params.opacity;
    
    for (const b of boids) {
        ctx.fillStyle = palette[b.group % palette.length];
        ctx.beginPath();
        // Simplified drawing
        const r = params.size;
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    requestRef.current = requestAnimationFrame(animate);
  }, [isPlaying, params]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  return <canvas ref={canvasRef} className="fixed top-0 left-0 w-full h-full" />;
};

export default Simulation;