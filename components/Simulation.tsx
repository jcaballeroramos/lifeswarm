import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Boid, SimulationParams, InstrumentType, RhythmStyle } from '../types';
import { PALETTES, CURSOR_THEMES, SCALES, CHORD_SETS, PATTERNS, RHYTHM_PATTERNS, RHYTHM_CHORDS, RHYTHM_TEMPOS } from '../constants';

declare global {
  interface Window {
    Hands: any;
    Camera: any;
    drawConnectors: any;
    drawLandmarks: any;
    HAND_CONNECTIONS: any;
  }
}

interface SimulationProps {
  params: SimulationParams;
  audioEnabled: boolean;
  isPlaying: boolean;
  cameraEnabled: boolean;
}

// Pinch detection thresholds
const PINCH_ENTER_THRESH = 0.055;  // Tighter for precision
const PINCH_EXIT_THRESH = 0.095;   // Hysteresis

type PatternType = {
    kick: number[];
    snare: number[];
    hat: number[];
    bass: number[];
};

interface AudioManager {
  ctx: AudioContext;
  masterGain: GainNode;
  masterFilter: BiquadFilterNode; 
  swooshGain: GainNode;
  swooshFilter: BiquadFilterNode;
  delayNode: DelayNode;
  delayFeedback: GainNode;
  reverbSend: GainNode;
  noiseBuffer: AudioBuffer;

  sequencer: {
    nextNoteTime: number;
    current16th: number; 
    measure: number;
    chordIndex: number;
    activeSet: typeof CHORD_SETS.CHICHA;
    currentPattern: PatternType;
    currentRhythm: RhythmStyle;
    globalTension: number; 
    energy: number; 
    density: number; 
    resonance: number;
    alignment: number; 
    interactionStress: number; 
    arpIndex: number;
    arpDirection: 1 | -1;
    // Generative state
    phraseLength: number;
    phrasePosition: number;
    mutationChance: number;
  };

  cursorInteractionTime: number;
  pinchOsc: OscillatorNode | null;
  pinchGain: GainNode | null;
  pinchFilter: BiquadFilterNode | null;

  // Granular synthesis state
  grainPool: { osc: OscillatorNode; gain: GainNode; }[];

  update: (avgSpeed: number, density: number, resonance: number, alignment: number, collisionCount: number, isPinching: boolean, reactionOpacity: number, instrument: InstrumentType, rhythmStyle: RhythmStyle, handVelocity: number, handY: number) => void;
  cleanup: () => void;
  
  triggerKick: (time: number, energy: number, style: RhythmStyle) => void;
  triggerSnare: (time: number, isGhost: boolean, style: RhythmStyle) => void;
  triggerBass: (time: number, freq: number, tension: number, isGhost: boolean, style: RhythmStyle) => void;
  triggerHat: (time: number, density: number, type: number, style: RhythmStyle) => void; 
  triggerArp: (time: number, freq: number, type: InstrumentType, dynamics: number) => void;
  triggerPad: (time: number, rootFreq: number, type: InstrumentType) => void;
  triggerGrain: (time: number, freq: number, duration: number, pan: number) => void;
  triggerClick: (time: number, intensity: number, rootFreq: number, velocityFactor: number) => void;
  updatePinchSound: (isPinching: boolean, now: number, handY: number, instrument: InstrumentType) => void;
}

// ========== HAND TRACKING STATE ==========
interface HandTrackingState {
  // Position history for smoothing
  positionHistory: { x: number; y: number; time: number }[];
  // Velocity estimation
  velocity: { x: number; y: number };
  // Prediction
  predictedPos: { x: number; y: number };
  // Last valid detection time
  lastDetectionTime: number;
  // Confidence accumulator
  confidenceAccum: number;
  // Lost tracking counter
  lostFrames: number;
  // Pinch state with debouncing
  pinchHistory: boolean[];
}

const Simulation: React.FC<SimulationProps> = ({ params, audioEnabled, isPlaying, cameraEnabled }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const feedbackCanvasRef = useRef<HTMLVideoElement | null>(null); 
  const requestRef = useRef<number>(0);
  const boidsRef = useRef<Boid[]>([]);
  const paramsRef = useRef<SimulationParams>(params);
  const audioManagerRef = useRef<AudioManager | null>(null);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isWebcamActiveRef = useRef(false);
  const [showWebcamFeedback, setShowWebcamFeedback] = useState(false);
  const handsRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);
  
  // Enhanced hand tracking state
  const handTrackingRef = useRef<HandTrackingState>({
    positionHistory: [],
    velocity: { x: 0, y: 0 },
    predictedPos: { x: 0.5, y: 0.5 },
    lastDetectionTime: 0,
    confidenceAccum: 0,
    lostFrames: 0,
    pinchHistory: [],
  });
  
  const targetPosRef = useRef({ x: 0.5, y: 0.5 }); 
  const currentPosRef = useRef({ x: 0.5, y: 0.5 }); 
  const isPinchingStateRef = useRef(false);

  const obstacleRef = useRef({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    vx: 2.0, 
    vy: 0.0,
    mode: 'repel' as 'repel' | 'attract'
  });

  // Global time for animations
  const timeRef = useRef(0);

  useEffect(() => { paramsRef.current = params; }, [params]);

  // ========== ENHANCED MEDIAPIPE SETUP ==========
  const setupMediaPipe = useCallback(() => {
    if (!window.Hands) { setTimeout(setupMediaPipe, 500); return; }
    
    const hands = new window.Hands({
      locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/${file}`
    });
    
    // IMPROVED: Higher confidence thresholds for stability
    hands.setOptions({ 
      maxNumHands: 1, 
      modelComplexity: 1, 
      minDetectionConfidence: 0.7,  // Higher than before (was 0.5)
      minTrackingConfidence: 0.6    // Higher than before (was 0.5)
    });
    
    hands.onResults(onResults);
    handsRef.current = hands;

    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } })
      .then(stream => {
        const video = document.createElement('video');
        video.srcObject = stream;
        video.onloadedmetadata = () => {
          video.play();
          videoRef.current = video;
          isWebcamActiveRef.current = true;
          setShowWebcamFeedback(true);
          
          const processFrame = async () => {
            if (videoRef.current && handsRef.current && isWebcamActiveRef.current) {
              await handsRef.current.send({ image: videoRef.current });
            }
            if (isWebcamActiveRef.current) requestAnimationFrame(processFrame);
          };
          processFrame();
        };
      })
      .catch(err => console.warn('Camera access denied:', err));
  }, []);

  // ========== ENHANCED HAND TRACKING PROCESSING ==========
  const onResults = (results: any) => {
    const feedbackCanvas = document.getElementById('hand-feedback') as HTMLCanvasElement;
    if (!feedbackCanvas) return;
    const ctx = feedbackCanvas.getContext('2d');
    if (!ctx) return;
    
    const themeColors = CURSOR_THEMES[paramsRef.current.cursorTheme];
    ctx.clearRect(0, 0, feedbackCanvas.width, feedbackCanvas.height);
    
    const now = performance.now();
    const tracking = handTrackingRef.current;
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        
        // Draw hand skeleton
        if (window.drawConnectors && window.HAND_CONNECTIONS) {
            const isPinching = isPinchingStateRef.current;
            ctx.strokeStyle = isPinching ? themeColors[1] : 'rgba(255,255,255,0.4)';
            ctx.lineWidth = isPinching ? 3 : 1.5;
            window.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, { color: ctx.strokeStyle, lineWidth: ctx.lineWidth });
            window.drawLandmarks(ctx, landmarks, { color: isPinching ? themeColors[1] : 'rgba(255,255,255,0.5)', lineWidth: 1, radius: 3 });
        }
        
        // Get raw position from index finger tip
        const indexTip = landmarks[8];
        const thumb = landmarks[4];
        const rawX = 1 - indexTip.x;  // Mirror
        const rawY = indexTip.y;
        
        // Calculate pinch distance
        const distance = Math.hypot(indexTip.x - thumb.x, indexTip.y - thumb.y);
        
        // ========== POSITION SMOOTHING WITH HISTORY ==========
        tracking.positionHistory.push({ x: rawX, y: rawY, time: now });
        
        // Keep only last 8 frames for smoothing
        if (tracking.positionHistory.length > 8) {
            tracking.positionHistory.shift();
        }
        
        // Weighted average (more recent = higher weight)
        let smoothX = 0, smoothY = 0, totalWeight = 0;
        for (let i = 0; i < tracking.positionHistory.length; i++) {
            const weight = (i + 1) * (i + 1); // Quadratic weighting
            smoothX += tracking.positionHistory[i].x * weight;
            smoothY += tracking.positionHistory[i].y * weight;
            totalWeight += weight;
        }
        smoothX /= totalWeight;
        smoothY /= totalWeight;
        
        // ========== VELOCITY ESTIMATION ==========
        if (tracking.positionHistory.length >= 2) {
            const prev = tracking.positionHistory[tracking.positionHistory.length - 2];
            const curr = tracking.positionHistory[tracking.positionHistory.length - 1];
            const dt = (curr.time - prev.time) / 1000;
            if (dt > 0) {
                tracking.velocity.x = (curr.x - prev.x) / dt;
                tracking.velocity.y = (curr.y - prev.y) / dt;
            }
        }
        
        // Update target position
        targetPosRef.current = { x: smoothX, y: smoothY };
        tracking.lastDetectionTime = now;
        tracking.lostFrames = 0;
        tracking.confidenceAccum = Math.min(1, tracking.confidenceAccum + 0.15);
        
        // ========== PINCH DETECTION WITH DEBOUNCING ==========
        const rawPinch = distance < (isPinchingStateRef.current ? PINCH_EXIT_THRESH : PINCH_ENTER_THRESH);
        tracking.pinchHistory.push(rawPinch);
        if (tracking.pinchHistory.length > 5) tracking.pinchHistory.shift();
        
        // Require 3/5 agreement for state change
        const pinchVotes = tracking.pinchHistory.filter(p => p).length;
        if (isPinchingStateRef.current) {
            if (pinchVotes <= 1) isPinchingStateRef.current = false;
        } else {
            if (pinchVotes >= 4) isPinchingStateRef.current = true;
        }
        
    } else {
        // ========== HAND LOST - USE PREDICTION ==========
        tracking.lostFrames++;
        tracking.confidenceAccum = Math.max(0, tracking.confidenceAccum - 0.05);
        
        // Predict position based on velocity for up to 15 frames
        if (tracking.lostFrames < 15 && tracking.confidenceAccum > 0.3) {
            const dt = 0.033; // ~30fps
            const decay = Math.pow(0.85, tracking.lostFrames);
            targetPosRef.current = {
                x: Math.max(0, Math.min(1, targetPosRef.current.x + tracking.velocity.x * dt * decay)),
                y: Math.max(0, Math.min(1, targetPosRef.current.y + tracking.velocity.y * dt * decay))
            };
        }
        
        // Keep pinch state for a bit when hand is lost briefly
        if (tracking.lostFrames > 10) {
            isPinchingStateRef.current = false;
            tracking.pinchHistory = [];
        }
    }
  };

  // Setup webcam on mount if camera enabled
  useEffect(() => {
    if (cameraEnabled) setupMediaPipe();
    return () => {
      isWebcamActiveRef.current = false;
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      }
    };
  }, [cameraEnabled, setupMediaPipe]);

  // ========== AUDIO ENGINE SETUP ==========
  // Safe frequency helper to avoid Web Audio API errors
  const safeFreq = (f: number) => Math.max(20, Math.min(20000, f || 440));
  
  useEffect(() => {
    if (!audioEnabled || !isPlaying) {
      audioManagerRef.current?.cleanup();
      audioManagerRef.current = null;
      return;
    }

    const ctx = new AudioContext();
    
    // === MASTER CHAIN ===
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.7;

    // Safe audio value function - prevents NaN/Infinity errors
    const safeVal = (v: number, min = 0.001, max = 20000): number => {
      if (!Number.isFinite(v)) return min;
      return Math.max(min, Math.min(max, v));
    };
    const safeFreq = (f: number): number => safeVal(f, 20, 20000);
    const safeGain = (g: number): number => safeVal(g, 0, 1);
    const safeTime = (t: number, now: number): number => {
      if (!Number.isFinite(t) || t < now) return now;
      return t;
    };

    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = 8000;
    masterFilter.Q.value = 0.5;
    
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 15;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.15;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.05;

    masterFilter.connect(compressor);
    compressor.connect(limiter);
    limiter.connect(masterGain);
    masterGain.connect(ctx.destination);

    // === EFFECTS (Psychedelic Chicha) ===
    // Spring reverb style delay - classic chicha sound
    const delayNode = ctx.createDelay(2.0);
    const delayFeedback = ctx.createGain();
    const delaySend = ctx.createGain();
    const delayFilter = ctx.createBiquadFilter();
    
    delayNode.delayTime.value = 0.33; // Triplet feel
    delayFeedback.gain.value = 0.45;  // Moderate feedback
    delaySend.gain.value = 0.30;
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 3000;  // Warm echoes

    delaySend.connect(delayNode);
    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(masterFilter);

    // Lush algorithmic reverb
    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.45;  // More reverb for spacey atmosphere
    
    const reverbDelays: DelayNode[] = [];
    const reverbGains: GainNode[] = [];
    // Longer, more diffused times for ambient wash
    const reverbTimes = [0.031, 0.043, 0.059, 0.073, 0.089, 0.103, 0.127, 0.149];
    
    for (let i = 0; i < reverbTimes.length; i++) {
        const d = ctx.createDelay(0.5);
        const g = ctx.createGain();
        d.delayTime.value = reverbTimes[i];
        g.gain.value = 0.18 * Math.pow(0.85, i);  // Longer tail
        reverbSend.connect(d);
        d.connect(g);
        g.connect(masterFilter);
        reverbDelays.push(d);
        reverbGains.push(g);
    }

    // Swoosh noise - DISABLED (was causing white noise)
    const swooshGain = ctx.createGain();
    swooshGain.gain.value = 0; // Always silent
    const swooshFilter = ctx.createBiquadFilter();
    swooshFilter.type = 'bandpass';
    swooshFilter.frequency.value = 2000;
    swooshFilter.Q.value = 3;
    // NOT CONNECTED - no noise source

    // Noise buffer for instruments only (not ambient)
    const noiseLength = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) {
      noiseData[i] = Math.random() * 2 - 1;
    }
    // No continuous noise source - removed to eliminate white noise

    // ========== INSTRUMENT SYNTHESIS ==========
    
    // KICK - Style-dependent (with validation)
    const triggerKick = (time: number, energy: number, style: RhythmStyle) => {
        if (!Number.isFinite(time) || !Number.isFinite(energy)) return;
        const safeTime = Math.max(ctx.currentTime, time);
        const safeEnergy = Math.max(0, Math.min(1, energy || 0));
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        
        const baseFreq = style === 'Generative' || style === 'Microsound' ? 40 : 55;
        const pitchDrop = style === 'Glitch' ? 300 : 150;
        const decay = style === 'Ambient' || style === 'Drone' ? 0.5 : 0.25;
        
        osc.frequency.setValueAtTime(baseFreq + pitchDrop, safeTime);
        osc.frequency.exponentialRampToValueAtTime(baseFreq, safeTime + 0.05);
        
        const vol = Math.min(0.6, 0.3 + safeEnergy * 0.2);
        gain.gain.setValueAtTime(vol, safeTime);
        gain.gain.exponentialRampToValueAtTime(0.001, safeTime + decay);
        
        osc.connect(gain);
        gain.connect(masterFilter);
        osc.start(safeTime);
        osc.stop(safeTime + decay + 0.1);
    };

    // SNARE - Style-dependent (with validation)
    const triggerSnare = (time: number, isGhost: boolean, style: RhythmStyle) => {
        if (!Number.isFinite(time)) return;
        const safeTime = Math.max(ctx.currentTime, time);
        
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const noiseGain = ctx.createGain();
        const noiseFilter = ctx.createBiquadFilter();
        
        noiseFilter.type = style === 'Glitch' ? 'highpass' : 'bandpass';
        noiseFilter.frequency.value = style === 'Generative' ? 3000 : 2000;
        noiseFilter.Q.value = style === 'Microsound' ? 8 : 2;
        
        const vol = isGhost ? 0.08 : (style === 'Ambient' ? 0.1 : 0.18);
        const decay = style === 'Glitch' ? 0.08 : 0.15;
        
        noiseGain.gain.setValueAtTime(vol, safeTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, safeTime + decay);
        
        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(masterFilter);
        noise.start(safeTime);
        noise.stop(safeTime + decay + 0.05);
        
        // Tonal body for non-glitch styles
        if (style !== 'Glitch' && style !== 'Microsound') {
            const osc = ctx.createOscillator();
            const oscGain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(200, safeTime);
            osc.frequency.exponentialRampToValueAtTime(100, safeTime + 0.05);
            oscGain.gain.setValueAtTime(isGhost ? 0.03 : 0.08, safeTime);
            oscGain.gain.exponentialRampToValueAtTime(0.001, safeTime + 0.1);
            osc.connect(oscGain);
            oscGain.connect(masterFilter);
            osc.start(safeTime);
            osc.stop(safeTime + 0.15);
        }
    };

    // HI-HAT - Style-dependent (with validation)
    const triggerHat = (time: number, density: number, type: number, style: RhythmStyle) => {
        if (!Number.isFinite(time) || !Number.isFinite(density)) return;
        const safeTime = Math.max(ctx.currentTime, time);
        
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        
        filter.type = 'highpass';
        filter.frequency.value = style === 'Glitch' ? 8000 : 6000;
        
        const isOpen = type >= 3;
        const vol = Math.min(0.12, 0.04 + (type / 4) * 0.06);
        const decay = isOpen ? 0.2 : (style === 'Microsound' ? 0.03 : 0.06);
        
        gain.gain.setValueAtTime(vol, safeTime);
        gain.gain.exponentialRampToValueAtTime(0.001, safeTime + decay);
        
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterFilter);
        gain.connect(reverbSend);
        noise.start(safeTime);
        noise.stop(safeTime + decay + 0.05);
    };

    // BASS - Style-dependent with character (with validation)
    const triggerBass = (time: number, freq: number, tension: number, isGhost: boolean, style: RhythmStyle) => {
        if (!Number.isFinite(time) || !Number.isFinite(freq) || freq <= 0) return;
        const safeTime = Math.max(ctx.currentTime, time);
        const safeFreq = Math.max(30, Math.min(500, freq));
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        
        // Different bass character per style
        switch (style) {
            case 'Generative':
            case 'Microsound':
                osc.type = 'sine';
                filter.frequency.value = 400;
                break;
            case 'Glitch':
            case 'IDM':
                osc.type = 'sawtooth';
                filter.frequency.value = 800 + Math.min(1, tension || 0) * 1500;
                filter.Q.value = 8;
                break;
            case 'Techno':
                osc.type = 'sawtooth';
                filter.frequency.setValueAtTime(1200, safeTime);
                filter.frequency.exponentialRampToValueAtTime(200, safeTime + 0.15);
                filter.Q.value = 12; // Acid!
                break;
            default:
                osc.type = 'triangle';
                filter.frequency.value = 600;
        }
        
        filter.type = 'lowpass';
        osc.frequency.value = safeFreq;
        
        const vol = isGhost ? 0.08 : 0.2;
        const decay = style === 'Ambient' || style === 'Drone' ? 0.8 : 0.3;
        
        gain.gain.setValueAtTime(0, safeTime);
        gain.gain.linearRampToValueAtTime(vol, safeTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, safeTime + decay);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterFilter);
        osc.start(safeTime);
        osc.stop(safeTime + decay + 0.1);
    };

    // ========== CONTEMPORARY INSTRUMENT SYNTHESIS ==========
    const triggerArp = (time: number, freq: number, type: InstrumentType, dynamics: number) => {
        // Validate all inputs
        if (!Number.isFinite(time) || !Number.isFinite(freq) || !Number.isFinite(dynamics)) return;
        if (freq <= 0 || freq > 10000) return;
        
        const safeTime = Math.max(ctx.currentTime, time);
        const safeFreq = Math.max(50, Math.min(8000, freq));
        const safeDynamics = Math.max(0.1, Math.min(1, dynamics || 0.5));
        
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.sin(safeTime * 2.7) * 0.7;

        switch (type) {
            case 'Granular': {
                // Granular synthesis - multiple short grains
                const numGrains = 3 + Math.floor(safeDynamics * 4);
                for (let i = 0; i < numGrains; i++) {
                    const grainOsc = ctx.createOscillator();
                    const grainGain = ctx.createGain();
                    const grainFilter = ctx.createBiquadFilter();
                    
                    grainOsc.type = 'sine';
                    // Slight pitch variation
                    grainOsc.frequency.value = safeFreq * (1 + (Math.random() - 0.5) * 0.02);
                    
                    grainFilter.type = 'bandpass';
                    grainFilter.frequency.value = safeFreq * 2;
                    grainFilter.Q.value = 2;
                    
                    const grainTime = safeTime + i * 0.02 * (1 + Math.random() * 0.5);
                    const grainDur = 0.05 + Math.random() * 0.08;
                    const grainVol = 0.06 * safeDynamics * (1 - i / numGrains);
                    
                    grainGain.gain.setValueAtTime(0, grainTime);
                    grainGain.gain.linearRampToValueAtTime(Math.max(0.001, grainVol), grainTime + 0.01);
                    grainGain.gain.exponentialRampToValueAtTime(0.001, grainTime + grainDur);
                    
                    grainOsc.connect(grainFilter);
                    grainFilter.connect(grainGain);
                    grainGain.connect(panner);
                    grainOsc.start(grainTime);
                    grainOsc.stop(grainTime + grainDur + 0.02);
                }
                panner.connect(masterFilter);
                panner.connect(reverbSend);
                break;
            }
            
            case 'FM': {
                // FM synthesis
                const carrier = ctx.createOscillator();
                const modulator = ctx.createOscillator();
                const modGain = ctx.createGain();
                const carrierGain = ctx.createGain();
                
                carrier.type = 'sine';
                carrier.frequency.value = safeFreq;
                modulator.type = 'sine';
                modulator.frequency.value = safeFreq * 2.01; // Slight detuning for movement
                
                // Modulation index varies with dynamics
                modGain.gain.setValueAtTime(safeFreq * safeDynamics * 3, safeTime);
                modGain.gain.exponentialRampToValueAtTime(safeFreq * 0.5, safeTime + 0.4);
                
                modulator.connect(modGain);
                modGain.connect(carrier.frequency);
                
                carrierGain.gain.setValueAtTime(0, safeTime);
                carrierGain.gain.linearRampToValueAtTime(0.12 * safeDynamics, safeTime + 0.01);
                carrierGain.gain.exponentialRampToValueAtTime(0.001, safeTime + 0.5);
                
                carrier.connect(carrierGain);
                carrierGain.connect(panner);
                panner.connect(masterFilter);
                panner.connect(reverbSend);
                
                carrier.start(safeTime);
                modulator.start(safeTime);
                carrier.stop(safeTime + 0.6);
                modulator.stop(safeTime + 0.6);
                break;
            }
            
            case 'Additive': {
                // Additive synthesis - build timbre from harmonics
                const harmonics = [1, 2, 3, 4, 5, 6, 8, 10];
                const masterOscGain = ctx.createGain();
                masterOscGain.gain.setValueAtTime(0, safeTime);
                masterOscGain.gain.linearRampToValueAtTime(0.1 * safeDynamics, safeTime + 0.02);
                masterOscGain.gain.exponentialRampToValueAtTime(0.001, safeTime + 0.6);
                
                harmonics.forEach((h, i) => {
                    const osc = ctx.createOscillator();
                    const oscGain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.value = safeFreq * h;
                    // Higher harmonics decay faster
                    oscGain.gain.value = 1 / (h * (1 + i * 0.3));
                    osc.connect(oscGain);
                    oscGain.connect(masterOscGain);
                    osc.start(safeTime);
                    osc.stop(safeTime + 0.7);
                });
                
                masterOscGain.connect(panner);
                panner.connect(masterFilter);
                panner.connect(reverbSend);
                break;
            }
            
            case 'Noise': {
                // Filtered noise texture
                const noise = ctx.createBufferSource();
                noise.buffer = noiseBuffer;
                const noiseGain = ctx.createGain();
                const noiseBP = ctx.createBiquadFilter();
                
                noiseBP.type = 'bandpass';
                noiseBP.frequency.value = safeFreq;
                noiseBP.Q.value = 30; // Very resonant
                
                noiseGain.gain.setValueAtTime(0, safeTime);
                noiseGain.gain.linearRampToValueAtTime(0.08 * safeDynamics, safeTime + 0.01);
                noiseGain.gain.exponentialRampToValueAtTime(0.001, safeTime + 0.3);
                
                noise.connect(noiseBP);
                noiseBP.connect(noiseGain);
                noiseGain.connect(panner);
                panner.connect(masterFilter);
                panner.connect(reverbSend);
                noise.start(safeTime);
                noise.stop(safeTime + 0.35);
                break;
            }
            
            case 'Synth': {
                // Modern polysynth
                const osc = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gain = ctx.createGain();
                const filter = ctx.createBiquadFilter();
                
                osc.type = 'sawtooth';
                osc2.type = 'sawtooth';
                osc.frequency.value = safeFreq;
                osc2.frequency.value = safeFreq * 1.005; // Slight detune
                
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(3000 + safeDynamics * 2000, safeTime);
                filter.frequency.exponentialRampToValueAtTime(500, safeTime + 0.4);
                filter.Q.value = 3;
                
                gain.gain.setValueAtTime(0, safeTime);
                gain.gain.linearRampToValueAtTime(0.1 * safeDynamics, safeTime + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, safeTime + 0.4);
                
                const mixer = ctx.createGain();
                mixer.gain.value = 0.5;
                osc.connect(mixer);
                osc2.connect(mixer);
                mixer.connect(filter);
                filter.connect(gain);
                gain.connect(panner);
                panner.connect(masterFilter);
                panner.connect(delaySend);
                
                osc.start(safeTime);
                osc2.start(safeTime);
                osc.stop(safeTime + 0.5);
                osc2.stop(safeTime + 0.5);
                break;
            }
            
            case 'Lead': {
                // Cutting lead with portamento feel
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                const filter = ctx.createBiquadFilter();
                const lfo = ctx.createOscillator();
                const lfoGain = ctx.createGain();
                
                osc.type = 'square';
                osc.frequency.setValueAtTime(safeFreq * 0.98, safeTime);
                osc.frequency.linearRampToValueAtTime(safeFreq, safeTime + 0.03);
                
                lfo.frequency.value = 5 + safeDynamics * 3;
                lfoGain.gain.value = 8;
                lfo.connect(lfoGain);
                lfoGain.connect(osc.frequency);
                
                filter.type = 'lowpass';
                filter.frequency.value = 2000 + safeDynamics * 2000;
                filter.Q.value = 4;
                
                gain.gain.setValueAtTime(0, safeTime);
                gain.gain.linearRampToValueAtTime(0.12 * safeDynamics, safeTime + 0.015);
                gain.gain.exponentialRampToValueAtTime(0.001, safeTime + 0.35);
                
                osc.connect(filter);
                filter.connect(gain);
                gain.connect(panner);
                panner.connect(masterFilter);
                panner.connect(delaySend);
                
                lfo.start(safeTime);
                osc.start(safeTime);
                lfo.stop(safeTime + 0.4);
                osc.stop(safeTime + 0.4);
                break;
            }
            
            case 'Acid': {
                // TB-303 style
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                const filter = ctx.createBiquadFilter();
                
                osc.type = 'sawtooth';
                osc.frequency.value = safeFreq;
                
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(200 + safeDynamics * 3000, safeTime);
                filter.frequency.exponentialRampToValueAtTime(150, safeTime + 0.2);
                filter.Q.value = 18; // Very resonant!
                
                gain.gain.setValueAtTime(0, safeTime);
                gain.gain.linearRampToValueAtTime(0.18 * safeDynamics, safeTime + 0.005);
                gain.gain.exponentialRampToValueAtTime(0.001, safeTime + 0.25);
                
                osc.connect(filter);
                filter.connect(gain);
                gain.connect(panner);
                panner.connect(masterFilter);
                
                osc.start(safeTime);
                osc.stop(safeTime + 0.3);
                break;
            }
            
            case 'Pad': {
                // Soft evolving pad
                const osc = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gain = ctx.createGain();
                const filter = ctx.createBiquadFilter();
                
                osc.type = 'sine';
                osc2.type = 'triangle';
                osc.frequency.value = safeFreq;
                osc2.frequency.value = safeFreq * 2.01;
                
                filter.type = 'lowpass';
                filter.frequency.value = 1500;
                
                gain.gain.setValueAtTime(0, safeTime);
                gain.gain.linearRampToValueAtTime(0.08 * safeDynamics, safeTime + 0.15);
                gain.gain.exponentialRampToValueAtTime(0.001, safeTime + 1.0);
                
                const mixer = ctx.createGain();
                mixer.gain.value = 0.6;
                osc.connect(mixer);
                osc2.connect(gain);
                mixer.connect(filter);
                filter.connect(gain);
                gain.connect(panner);
                panner.connect(masterFilter);
                panner.connect(reverbSend);
                
                osc.start(safeTime);
                osc2.start(safeTime);
                osc.stop(safeTime + 1.1);
                osc2.stop(safeTime + 1.1);
                break;
            }
            
            case 'Glass':
            default: {
                // Crystal clear sine
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc.type = 'sine';
                osc.frequency.value = safeFreq;
                
                gain.gain.setValueAtTime(0, safeTime);
                gain.gain.linearRampToValueAtTime(0.1 * safeDynamics, safeTime + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, safeTime + 0.7);
                
                osc.connect(gain);
                gain.connect(panner);
                panner.connect(masterFilter);
                panner.connect(reverbSend);
                
                osc.start(safeTime);
                osc.stop(safeTime + 0.8);
                break;
            }
        }
    };

    // PAD - Long evolving texture (with validation)
    const triggerPad = (time: number, rootFreq: number, type: InstrumentType) => {
        if (!Number.isFinite(time) || !Number.isFinite(rootFreq) || rootFreq <= 0) return;
        const safeTime = Math.max(ctx.currentTime, time);
        const safeFreq = Math.max(30, Math.min(1000, rootFreq));
        
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 2000;
        
        // Create multiple detuned oscillators
        const oscs: OscillatorNode[] = [];
        const detuneAmounts = [-7, -3, 0, 3, 7];
        
        detuneAmounts.forEach(detune => {
            const osc = ctx.createOscillator();
            osc.type = type === 'Pad' ? 'triangle' : (type === 'Drone' ? 'sine' : 'sawtooth');
            osc.frequency.value = safeFreq;
            osc.detune.value = detune;
            osc.connect(filter);
            oscs.push(osc);
        });
        
        filter.connect(gain);
        gain.connect(masterFilter);
        gain.connect(reverbSend);
        
        gain.gain.setValueAtTime(0, safeTime);
        gain.gain.linearRampToValueAtTime(0.04, safeTime + 0.5);
        gain.gain.setValueAtTime(0.04, safeTime + 2.0);
        gain.gain.exponentialRampToValueAtTime(0.001, safeTime + 4.0);
        
        oscs.forEach(osc => {
            osc.start(safeTime);
            osc.stop(safeTime + 4.5);
        });
    };

    // GRAIN - Single grain for granular textures (with validation)
    const triggerGrain = (time: number, freq: number, duration: number, pan: number) => {
        if (!Number.isFinite(time) || !Number.isFinite(freq) || !Number.isFinite(duration)) return;
        if (freq <= 0 || duration <= 0) return;
        
        const safeTime = Math.max(ctx.currentTime, time);
        const safeFreq = Math.max(50, Math.min(10000, freq));
        const safeDuration = Math.max(0.01, Math.min(2, duration));
        const safePan = Math.max(-1, Math.min(1, pan || 0));
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();
        
        osc.type = 'sine';
        osc.frequency.value = safeFreq;
        panner.pan.value = safePan;
        
        gain.gain.setValueAtTime(0, safeTime);
        gain.gain.linearRampToValueAtTime(0.03, safeTime + safeDuration * 0.1);
        gain.gain.linearRampToValueAtTime(0.03, safeTime + safeDuration * 0.5);
        gain.gain.exponentialRampToValueAtTime(0.001, safeTime + safeDuration);
        
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(masterFilter);
        panner.connect(reverbSend);
        
        osc.start(safeTime);
        osc.stop(safeTime + safeDuration + 0.01);
    };

    // CLICK - UI feedback (with validation)
    const triggerClick = (time: number, intensity: number, rootFreq: number, velocityFactor: number) => {
        if (!Number.isFinite(time)) return;
        const safeTime = Math.max(ctx.currentTime, time);
        const safeVelocity = Math.max(0, Math.min(1, velocityFactor || 0));
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, safeTime);
        osc.frequency.exponentialRampToValueAtTime(400, safeTime + 0.05); 

        const vol = Math.min(0.1, 0.03 + (safeVelocity * 0.05)); 
        gain.gain.setValueAtTime(0, safeTime);
        gain.gain.linearRampToValueAtTime(vol, safeTime + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.001, safeTime + 0.04); 

        osc.connect(gain);
        gain.connect(masterFilter);
        gain.connect(reverbSend); 

        osc.start(safeTime);
        osc.stop(safeTime + 0.08);
    };

    // PINCH THEREMIN - Instrument-adaptive
    let pinchOsc: OscillatorNode | null = null;
    let pinchGain: GainNode | null = null;
    let pinchFilter: BiquadFilterNode | null = null;

    const updatePinchSound = (isPinching: boolean, now: number, handY: number, instrument: InstrumentType) => {
        if (isPinching) {
            const targetPitch = 100 + ((1.0 - handY) * 600);
            if (!pinchOsc) {
                pinchOsc = ctx.createOscillator();
                pinchGain = ctx.createGain();
                pinchFilter = ctx.createBiquadFilter();
                
                // Instrument-specific theremin
                switch (instrument) {
                    case 'Acid':
                    case 'Lead':
                        pinchOsc.type = 'sawtooth';
                        pinchFilter.type = 'lowpass';
                        pinchFilter.frequency.value = 1500;
                        pinchFilter.Q.value = 8;
                        break;
                    case 'FM':
                    case 'Additive':
                        pinchOsc.type = 'triangle';
                        pinchFilter.type = 'lowpass';
                        pinchFilter.frequency.value = 3000;
                        break;
                    case 'Noise':
                    case 'Granular':
                        pinchOsc.type = 'square';
                        pinchFilter.type = 'bandpass';
                        pinchFilter.frequency.value = 2000;
                        pinchFilter.Q.value = 5;
                        break;
                    default:
                        pinchOsc.type = 'sine';
                        pinchFilter.type = 'lowpass';
                        pinchFilter.frequency.value = 4000;
                }
                
                pinchOsc.frequency.value = targetPitch;
                pinchGain.gain.value = 0;
                
                pinchOsc.connect(pinchFilter);
                pinchFilter.connect(pinchGain);
                pinchGain.connect(masterFilter);
                pinchGain.connect(reverbSend);
                pinchOsc.start();
            }
            
            pinchOsc.frequency.linearRampToValueAtTime(safeFreq(targetPitch), now + 0.05);
            pinchGain!.gain.linearRampToValueAtTime(0.08, now + 0.1);
            
            // Filter follows hand position
            const filterFreq = 500 + (1 - handY) * 3000;
            pinchFilter!.frequency.linearRampToValueAtTime(safeFreq(filterFreq), now + 0.05);
        } else {
            if (pinchGain) {
                pinchGain.gain.linearRampToValueAtTime(0, now + 0.2);
            }
            if (pinchOsc) {
                setTimeout(() => {
                    pinchOsc?.stop();
                    pinchOsc = null;
                    pinchGain = null;
                    pinchFilter = null;
                }, 300);
            }
        }
    };

    // ========== SEQUENCER STATE ==========
    const tempoRange = RHYTHM_TEMPOS[params.rhythmStyle] || [80, 120];
    const initialTempo = (tempoRange[0] + tempoRange[1]) / 2;
    
    const audioManager: AudioManager = {
        ctx, masterGain, masterFilter, swooshGain, swooshFilter,
        delayNode, delayFeedback, reverbSend, noiseBuffer,
        sequencer: {
            nextNoteTime: ctx.currentTime,
            current16th: 0,
            measure: 0,
            chordIndex: 0,
            activeSet: CHORD_SETS[RHYTHM_CHORDS[params.rhythmStyle]?.[0] || 'GENERATIVE'],
            currentPattern: PATTERNS[RHYTHM_PATTERNS[params.rhythmStyle]?.[0] || 'GEN_A'],
            currentRhythm: params.rhythmStyle,
            globalTension: 0.5,
            energy: 0.5,
            density: 0.5,
            resonance: 0.5,
            alignment: 0.5,
            interactionStress: 0,
            arpIndex: 0,
            arpDirection: 1,
            phraseLength: 16,
            phrasePosition: 0,
            mutationChance: 0.1,
        },
        cursorInteractionTime: 0,
        pinchOsc: null, pinchGain: null, pinchFilter: null,
        grainPool: [],
        triggerKick, triggerSnare, triggerBass, triggerHat, triggerArp, triggerPad, triggerGrain, triggerClick, updatePinchSound,

        update: (avgSpeed, density, resonance, alignment, collisionCount, isPinching, reactionOpacity, instrument, rhythmStyle, handVelocity, handY) => {
            const seq = audioManager.sequencer;
            const now = ctx.currentTime;
            
            // Update dynamics from simulation
            seq.energy = avgSpeed;
            seq.density = density;
            seq.resonance = resonance;
            seq.alignment = alignment;
            
            // Tempo varies with energy (generative feel)
            const tempoRange = RHYTHM_TEMPOS[rhythmStyle] || [80, 120];
            const tempo = tempoRange[0] + (seq.energy * (tempoRange[1] - tempoRange[0]));
            const secondsPer16th = 60 / tempo / 4;
            
            // Sync delay to tempo
            delayNode.delayTime.linearRampToValueAtTime(secondsPer16th * 3, now + 0.1);
            
            // Interaction affects tension
            if (isPinching) {
                seq.interactionStress = Math.min(1, seq.interactionStress + 0.05);
                audioManager.cursorInteractionTime = now;
            } else {
                seq.interactionStress *= 0.98;
            }
            
            // Swoosh DISABLED - no white noise
            // swooshGain stays at 0
            
            // Master filter controlled by density
            masterFilter.frequency.linearRampToValueAtTime(safeFreq(3000 + density * 8000), now + 0.1);
            
            // Update pinch theremin
            audioManager.updatePinchSound(isPinching, now, handY, instrument);
            
            // ========== GENERATIVE SEQUENCER ==========
            while (seq.nextNoteTime < now + 0.1) {
                const step = seq.current16th;
                const pattern = seq.currentPattern;
                const chord = seq.activeSet[seq.chordIndex];
                
                // Skip if chord is invalid
                if (!chord || !chord.rootFreq || !Number.isFinite(chord.rootFreq)) {
                    seq.nextNoteTime += secondsPer16th;
                    continue;
                }
                
                // Humanize timing - ensure time is never in the past
                const swing = (step % 2 === 1) ? secondsPer16th * 0.08 : 0;
                const humanize = (Math.random() - 0.5) * 0.01;
                const noteTime = Math.max(now, seq.nextNoteTime + swing + humanize);
                
                // === DRUMS ===
                const kickVel = pattern.kick[step];
                if (kickVel > 0) {
                    // Probabilistic triggering based on energy
                    if (Math.random() < 0.7 + seq.energy * 0.3) {
                        triggerKick(noteTime, Math.max(0, Math.min(1, seq.energy)) * (kickVel / 3), rhythmStyle);
                    }
                }
                
                const snareVel = pattern.snare[step];
                if (snareVel > 0) {
                    if (Math.random() < 0.6 + seq.density * 0.4) {
                        triggerSnare(noteTime, snareVel < 2, rhythmStyle);
                    }
                }
                
                const hatVel = pattern.hat[step];
                if (hatVel > 0) {
                    triggerHat(noteTime, Math.max(0, Math.min(1, seq.density)), hatVel, rhythmStyle);
                }
                
                const bassVel = pattern.bass[step];
                if (bassVel > 0 && chord.rootFreq > 0) {
                    const bassFreq = Math.max(30, Math.min(500, chord.rootFreq * (bassVel > 1 ? 1.5 : 1)));
                    triggerBass(noteTime, bassFreq, seq.globalTension, bassVel < 2, rhythmStyle);
                }
                
                // === MELODIC (probabilistic based on density/energy) ===
                const melodyChance = rhythmStyle === 'Generative' || rhythmStyle === 'Microsound' 
                    ? 0.15 + seq.density * 0.2  // Sparse
                    : 0.3 + seq.energy * 0.4;    // More active
                
                if (Math.random() < melodyChance && chord.scale && chord.scale.length > 0) {
                    const scale = chord.scale;
                    const scaleIdx = Math.abs((seq.arpIndex + Math.floor(Math.random() * 3))) % scale.length;
                    const octave = Math.floor(Math.random() * 2) + 1;
                    const interval = scale[scaleIdx] || 0;
                    const freq = Math.max(100, Math.min(4000, chord.rootFreq * Math.pow(2, interval / 12 + octave)));
                    const dynamics = Math.max(0.1, Math.min(1, 0.5 + seq.energy * 0.5));
                    
                    const arpTime = Math.max(now, noteTime + Math.random() * 0.02);
                    if (Number.isFinite(freq) && Number.isFinite(dynamics)) {
                        triggerArp(arpTime, freq, instrument, dynamics);
                    }
                    
                    // Arp direction based on alignment
                    if (alignment > 0.6) {
                        seq.arpIndex += seq.arpDirection;
                        if (seq.arpIndex >= scale.length - 1 || seq.arpIndex <= 0) {
                            seq.arpDirection *= -1;
                        }
                    } else {
                        seq.arpIndex = Math.floor(Math.random() * scale.length);
                    }
                }
                
                // === GRANULAR TEXTURE for Generative/Microsound ===
                if ((rhythmStyle === 'Generative' || rhythmStyle === 'Microsound') && Math.random() < 0.2) {
                    const grainFreq = Math.max(100, Math.min(8000, chord.rootFreq * Math.pow(2, Math.random() * 3)));
                    const grainDur = 0.02 + Math.random() * 0.1;
                    const grainPan = (Math.random() - 0.5) * 1.6;
                    const grainTime = Math.max(now, noteTime + Math.random() * secondsPer16th);
                    if (Number.isFinite(grainFreq)) {
                        triggerGrain(grainTime, grainFreq, grainDur, grainPan);
                    }
                }
                
                // === PAD on phrase boundaries ===
                if (step === 0 && seq.measure % 4 === 0) {
                    if (rhythmStyle !== 'Glitch' && rhythmStyle !== 'IDM') {
                        const padFreq = Math.max(50, Math.min(500, chord.rootFreq / 2));
                        if (Number.isFinite(padFreq)) {
                            triggerPad(noteTime, padFreq, instrument);
                        }
                    }
                }
                
                // Advance sequencer
                seq.current16th = (step + 1) % 16;
                if (seq.current16th === 0) {
                    seq.measure++;
                    
                    // Chord progression
                    if (seq.measure % 4 === 0) {
                        seq.chordIndex = (seq.chordIndex + 1) % seq.activeSet.length;
                    }
                    
                    // === GENERATIVE PATTERN MUTATION ===
                    if (rhythmStyle === 'Generative' || rhythmStyle === 'Glitch') {
                        if (Math.random() < seq.mutationChance) {
                            // Mutate one element of the pattern
                            const part = ['kick', 'snare', 'hat', 'bass'][Math.floor(Math.random() * 4)] as keyof PatternType;
                            const idx = Math.floor(Math.random() * 16);
                            const newVal = Math.floor(Math.random() * 4);
                            pattern[part][idx] = newVal;
                        }
                    }
                    
                    // Pattern change based on energy
                    if (seq.measure % 8 === 0) {
                        const patterns = RHYTHM_PATTERNS[rhythmStyle] || ['GEN_A'];
                        const chordSets = RHYTHM_CHORDS[rhythmStyle] || ['GENERATIVE'];
                        
                        // Energy-based selection
                        const patternIdx = seq.energy > 0.6 ? 1 : 0;
                        seq.currentPattern = { ...PATTERNS[patterns[patternIdx % patterns.length]] };
                        seq.activeSet = CHORD_SETS[chordSets[patternIdx % chordSets.length]];
                    }
                }
                
                seq.phrasePosition = (seq.phrasePosition + 1) % seq.phraseLength;
                seq.nextNoteTime += secondsPer16th;
            }
            
            // Update tension over time
            seq.globalTension = 0.3 + seq.energy * 0.3 + seq.interactionStress * 0.4;
        },
        
        cleanup: () => {
            try {
                noiseSource.stop();
            } catch (e) { /* ignore */ }
            try {
                if (ctx.state !== 'closed') {
                    ctx.close();
                }
            } catch (e) { /* ignore */ }
        }
    };

    audioManagerRef.current = audioManager;
    
    return () => { 
        try {
            audioManager.cleanup(); 
        } catch (e) { /* ignore cleanup errors */ }
    };
  }, [audioEnabled, isPlaying, params.rhythmStyle]);

  // ========== BOID INITIALIZATION ==========
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    resizeCanvas();

    const initBoids = () => {
      const w = canvas.width;
      const h = canvas.height;
      const numGroups = PALETTES[paramsRef.current.palette]?.length || 5;
      boidsRef.current = Array.from({ length: paramsRef.current.population }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3,
        group: Math.floor(Math.random() * numGroups),
        phase: Math.random() * Math.PI * 2,
        energy: 0.5 + Math.random() * 0.5,
      }));
    };
    
    initBoids();
    
    // Expose rescatter function
    (window as any).lifeswarmRescatter = initBoids;
    
    // Resize handler
    const handleResize = () => {
      resizeCanvas();
    };
    window.addEventListener('resize', handleResize);
    
    // Keydown listener for 'R' to rescatter
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
          initBoids();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      delete (window as any).lifeswarmRescatter;
    };
  }, []);

  // ========== MAIN ANIMATION LOOP ==========
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = () => {
        const now = performance.now();
        timeRef.current += 0.016;
        const time = timeRef.current;
        
        const width = canvas.width;
        const height = canvas.height;
        
        const currentParams = paramsRef.current;
        const palette = PALETTES[currentParams.palette] || PALETTES['Firefly'];
        const turbulence = currentParams.turbulence;
        const numGroups = palette.length;
        
        // Limit population for performance (max 10000)
        const targetPop = Math.min(currentParams.population, 10000);
        
        // Expand boids array gradually (max 500 per frame for smoothness)
        const toAdd = Math.min(500, targetPop - boidsRef.current.length);
        for (let i = 0; i < toAdd; i++) {
            boidsRef.current.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 2,
                vy: (Math.random() - 0.5) * 2,
                group: Math.floor(Math.random() * numGroups),
                phase: Math.random() * Math.PI * 2,
                energy: 0.5 + Math.random() * 0.5,
            });
        }
        
        const boids = boidsRef.current.slice(0, targetPop);
        
        // === OBSTACLE PHYSICS ===
        const obs = obstacleRef.current;
        if (cameraEnabled && isWebcamActiveRef.current) {
            const tracking = handTrackingRef.current;
            // Adaptive lerp based on confidence
            const lerpFactor = 0.08 + tracking.confidenceAccum * 0.12;
            const target = targetPosRef.current;
            const current = currentPosRef.current;
            const prevX = obs.x;
            const prevY = obs.y;
            
            current.x += (target.x - current.x) * lerpFactor;
            current.y += (target.y - current.y) * lerpFactor;
            obs.x = current.x * width;
            obs.y = current.y * height;
            obs.vx = obs.x - prevX;
            obs.vy = obs.y - prevY;
            obs.mode = isPinchingStateRef.current ? 'attract' : 'repel';
        } else {
            // Mouse fallback
            canvas.onmousemove = (e: MouseEvent) => {
                obs.vx = e.clientX - obs.x;
                obs.vy = e.clientY - obs.y;
                obs.x = e.clientX;
                obs.y = e.clientY;
            };
            canvas.onmousedown = () => { obs.mode = 'attract'; };
            canvas.onmouseup = () => { obs.mode = 'repel'; };
        }

        const cursorSpeed = Math.hypot(obs.vx, obs.vy);

        // === CLEAR / TRAILS ===
        if (currentParams.showTrails) {
            ctx.fillStyle = 'rgba(5, 5, 5, 0.12)';
            ctx.fillRect(0, 0, width, height);
        } else {
            ctx.fillStyle = '#050505';
            ctx.fillRect(0, 0, width, height);
        }

        // === DRAW CURSOR ===
        const themeColors = CURSOR_THEMES[currentParams.cursorTheme];
        const cursorColor = obs.mode === 'repel' ? themeColors[0] : themeColors[1];
        ctx.globalAlpha = 0.8;
        ctx.strokeStyle = cursorColor;
        ctx.fillStyle = cursorColor;
        ctx.lineWidth = 2;
        const cSize = currentParams.cursorVisualSize;
        
        ctx.beginPath();
        switch (currentParams.cursorShape) {
            case 'ring':
                ctx.arc(obs.x, obs.y, cSize, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case 'fish':
                ctx.save();
                ctx.translate(obs.x, obs.y);
                ctx.rotate(Math.atan2(obs.vy, obs.vx));
                ctx.ellipse(0, 0, cSize * 1.2, cSize * 0.6, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(-cSize, 0);
                ctx.lineTo(-cSize * 1.8, cSize * 0.6);
                ctx.lineTo(-cSize * 1.8, -cSize * 0.6);
                ctx.fill();
                ctx.restore();
                break;
            case 'bird':
                ctx.save();
                ctx.translate(obs.x, obs.y);
                ctx.rotate(Math.atan2(obs.vy, obs.vx));
                ctx.moveTo(cSize, 0);
                ctx.lineTo(-cSize * 0.5, cSize);
                ctx.lineTo(-cSize * 0.2, 0);
                ctx.lineTo(-cSize * 0.5, -cSize);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
                break;
            case 'square':
                ctx.fillRect(obs.x - cSize, obs.y - cSize, cSize * 2, cSize * 2);
                break;
            case 'diamond':
                ctx.moveTo(obs.x, obs.y - cSize);
                ctx.lineTo(obs.x + cSize, obs.y);
                ctx.lineTo(obs.x, obs.y + cSize);
                ctx.lineTo(obs.x - cSize, obs.y);
                ctx.closePath();
                ctx.fill();
                break;
            case 'target':
                ctx.arc(obs.x, obs.y, cSize, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(obs.x, obs.y, cSize * 0.4, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'plus':
                ctx.moveTo(obs.x - cSize, obs.y);
                ctx.lineTo(obs.x + cSize, obs.y);
                ctx.moveTo(obs.x, obs.y - cSize);
                ctx.lineTo(obs.x, obs.y + cSize);
                ctx.stroke();
                break;
            case 'crosshair':
                ctx.arc(obs.x, obs.y, cSize * 0.8, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(obs.x - cSize * 1.5, obs.y);
                ctx.lineTo(obs.x - cSize * 0.5, obs.y);
                ctx.moveTo(obs.x + cSize * 0.5, obs.y);
                ctx.lineTo(obs.x + cSize * 1.5, obs.y);
                ctx.moveTo(obs.x, obs.y - cSize * 1.5);
                ctx.lineTo(obs.x, obs.y - cSize * 0.5);
                ctx.moveTo(obs.x, obs.y + cSize * 0.5);
                ctx.lineTo(obs.x, obs.y + cSize * 1.5);
                ctx.stroke();
                break;
            case 'star':
                ctx.save();
                ctx.translate(obs.x, obs.y);
                for (let i = 0; i < 5; i++) {
                    ctx.rotate(Math.PI * 2 / 5);
                    ctx.lineTo(0, -cSize);
                    ctx.rotate(Math.PI / 5);
                    ctx.lineTo(0, -cSize * 0.5);
                }
                ctx.closePath();
                ctx.fill();
                ctx.restore();
                break;
            default:
                ctx.arc(obs.x, obs.y, cSize * 0.3, 0, Math.PI * 2);
                ctx.fill();
        }

        // === BOID PHYSICS ===
        let totalSpeed = 0;
        let totalNeighbors = 0;
        let localCollisionCount = 0;
        let totalResonantPairs = 0;
        let totalAliX = 0, totalAliY = 0;

        // Build spatial hash for efficient neighbor lookup
        const cellSize = currentParams.visualRange;
        const gridCols = Math.ceil(width / cellSize);
        const gridRows = Math.ceil(height / cellSize);
        const grid: number[][] = new Array(gridCols * gridRows);
        for (let i = 0; i < grid.length; i++) grid[i] = [];
        
        for (let i = 0; i < boids.length; i++) {
            const b = boids[i];
            const col = Math.min(gridCols - 1, Math.max(0, Math.floor(b.x / cellSize)));
            const row = Math.min(gridRows - 1, Math.max(0, Math.floor(b.y / cellSize)));
            grid[row * gridCols + col].push(i);
        }

        for (let i = 0; i < boids.length; i++) {
            const boid = boids[i];
            const groupIdx = boid.group % palette.length;
            
            let sepX = 0, sepY = 0;
            let aliX = 0, aliY = 0;
            let cohX = 0, cohY = 0;
            let neighbors = 0;

            // Check neighboring cells
            const boidCol = Math.min(gridCols - 1, Math.max(0, Math.floor(boid.x / cellSize)));
            const boidRow = Math.min(gridRows - 1, Math.max(0, Math.floor(boid.y / cellSize)));
            
            for (let drow = -1; drow <= 1; drow++) {
                for (let dcol = -1; dcol <= 1; dcol++) {
                    const col = boidCol + dcol;
                    const row = boidRow + drow;
                    if (col < 0 || col >= gridCols || row < 0 || row >= gridRows) continue;
                    
                    const cell = grid[row * gridCols + col];
                    for (const j of cell) {
                        if (i === j) continue;
                        const other = boids[j];
                        const dx = boid.x - other.x;
                        const dy = boid.y - other.y;
                        const distSq = dx * dx + dy * dy;
                        const range = currentParams.visualRange;

                        if (distSq < range * range && distSq > 0.1) {
                            const dist = Math.sqrt(distSq);
                            
                            // === GROUP-BASED FLOCKING - CREATES COLOR ISLANDS ===
                            if (boid.group !== other.group) {
                                // STRONG repulsion from different groups - exponential falloff
                                // Closer = MUCH stronger push, creates clear boundaries
                                const normalizedDist = dist / range;
                                const repelStrength = Math.pow(1 - normalizedDist, 2) * 25;
                                sepX += (dx / dist) * repelStrength;
                                sepY += (dy / dist) * repelStrength;
                            } else {
                                // Same group: cohesion + alignment (tight clusters)
                                neighbors++;
                                
                                // Very mild separation only when overlapping
                                if (dist < currentParams.size * 2.5) {
                                    const overlapForce = (1 - dist / (currentParams.size * 2.5)) * 1.5;
                                    sepX += (dx / dist) * overlapForce;
                                    sepY += (dy / dist) * overlapForce;
                                }
                                
                                // ALIGNMENT - match velocity with same-group neighbors
                                aliX += other.vx;
                                aliY += other.vy;

                                // COHESION - move toward same-group neighbors (strong pull)
                                cohX += other.x;
                                cohY += other.y;

                                // Resonance detection
                                if (dist < range * 0.3) {
                                    totalResonantPairs++;
                                }
                            }
                        }
                    }
                }
            }

            if (neighbors > 0) {
                aliX /= neighbors;
                aliY /= neighbors;
                cohX = cohX / neighbors - boid.x;
                cohY = cohY / neighbors - boid.y;
            }

            totalNeighbors += neighbors;
            totalAliX += aliX;
            totalAliY += aliY;

            // === APPLY BOID FORCES ===
            const force = currentParams.force;
            
            // Separation (includes inter-group repulsion)
            boid.vx += sepX * currentParams.separation * force * 0.006;
            boid.vy += sepY * currentParams.separation * force * 0.006;
            
            // Alignment - steer to match same-group velocity (smooth)
            boid.vx += (aliX - boid.vx) * currentParams.alignment * force * 0.015;
            boid.vy += (aliY - boid.vy) * currentParams.alignment * force * 0.015;
            
            // Cohesion - move toward same-group center (VERY STRONG for tight clusters like v0.9)
            boid.vx += cohX * currentParams.cohesion * force * 0.008;
            boid.vy += cohY * currentParams.cohesion * force * 0.008;

            // === TURBULENCE - ORGANIC MOVEMENT (Very Gentle) ===
            if (turbulence > 0 && boid.phase !== undefined) {
                const phase = boid.phase;
                // Slow, flowing movement
                const turbX = Math.sin(time * 0.2 + phase) * Math.cos(time * 0.15 + boid.x * 0.003)
                            + Math.sin(time * 0.5 + phase * 2) * 0.15;
                const turbY = Math.cos(time * 0.18 + phase) * Math.sin(time * 0.16 + boid.y * 0.003)
                            + Math.cos(time * 0.45 + phase * 2) * 0.15;
                boid.vx += turbX * turbulence * 0.12;
                boid.vy += turbY * turbulence * 0.12;
                
                // Subtle spiral tendency (organic feel)
                const spiralForce = Math.sin(time * 0.15 + phase) * turbulence * 0.08;
                boid.vx += -boid.vy * spiralForce * 0.015;
                boid.vy += boid.vx * spiralForce * 0.015;
            }

            // === CURSOR INTERACTION (Gentle) ===
            const cursorDx = obs.x - boid.x;
            const cursorDy = obs.y - boid.y;
            const cursorDist = Math.hypot(cursorDx, cursorDy);
            const cursorRadius = currentParams.cursorRadius;

            if (cursorDist < cursorRadius && cursorDist > 1) {
                // Smooth falloff - gentler interaction
                const normalizedDist = cursorDist / cursorRadius;
                const cursorStrength = Math.pow(1 - normalizedDist, 1.5) * 0.8;  // Reduced and smoothed
                const dirX = cursorDx / cursorDist;
                const dirY = cursorDy / cursorDist;
                
                if (obs.mode === 'repel') {
                    boid.vx -= dirX * cursorStrength * 1.8;  // Reduced from 3.5
                    boid.vy -= dirY * cursorStrength * 1.8;
                } else {
                    boid.vx += dirX * cursorStrength * 1.2;  // Reduced from 2.5
                    boid.vy += dirY * cursorStrength * 1.2;
                    // Gentle swirl for attract mode
                    boid.vx += dirY * cursorStrength * 0.3;
                    boid.vy -= dirX * cursorStrength * 0.3;
                }
                
                // Collision feedback
                if (cursorDist < cursorRadius * 0.3) {
                    boid.lastCollision = now;
                    localCollisionCount++;
                }
            }

            // === APPLY FRICTION & UPDATE POSITION ===
            boid.vx *= currentParams.friction;
            boid.vy *= currentParams.friction;
            boid.x += boid.vx;
            boid.y += boid.vy;

            // === BOUNDARY HANDLING ===
            if (currentParams.boundaryMode === 'bounce') {
                 if (boid.x < 0 || boid.x > width) boid.vx *= -1;
                 if (boid.y < 0 || boid.y > height) boid.vy *= -1;
                 boid.x = Math.max(0, Math.min(width, boid.x));
                 boid.y = Math.max(0, Math.min(height, boid.y));
            } else {
                if (boid.x < 0) boid.x = width; if (boid.x > width) boid.x = 0;
                if (boid.y < 0) boid.y = height; if (boid.y > height) boid.y = 0;
            }

            totalSpeed += Math.abs(boid.vx) + Math.abs(boid.vy);

            // === DRAW BOID ===
            const isHit = (now - (boid.lastCollision || 0)) < 150;
            ctx.globalAlpha = isHit ? currentParams.cursorReactionOpacity : currentParams.opacity;
            ctx.fillStyle = palette[groupIdx];
            const size = isHit ? currentParams.size * 1.6 : currentParams.size;
            
            // For non-directional shapes (circle, ring, square), don't use transform
            if (currentParams.shape === 'circle' || currentParams.shape === 'ring' || currentParams.shape === 'square' || currentParams.shape === 'cross' || currentParams.shape === 'pentagon') {
                ctx.beginPath();
                if (currentParams.shape === 'circle') {
                    ctx.arc(boid.x, boid.y, size, 0, Math.PI * 2);
                    ctx.fill();
                } else if (currentParams.shape === 'ring') {
                    ctx.lineWidth = Math.max(1.5, size * 0.3);
                    ctx.strokeStyle = palette[groupIdx];
                    ctx.arc(boid.x, boid.y, size * 0.8, 0, Math.PI * 2);
                    ctx.stroke();
                } else if (currentParams.shape === 'square') {
                    ctx.fillRect(boid.x - size * 0.5, boid.y - size * 0.5, size, size);
                } else if (currentParams.shape === 'cross') {
                    ctx.fillRect(boid.x - size * 0.15, boid.y - size * 0.6, size * 0.3, size * 1.2);
                    ctx.fillRect(boid.x - size * 0.6, boid.y - size * 0.15, size * 1.2, size * 0.3);
                } else if (currentParams.shape === 'pentagon') {
                    for (let p = 0; p < 5; p++) {
                        const pa = (p * Math.PI * 2) / 5 - Math.PI / 2;
                        ctx.lineTo(boid.x + Math.cos(pa) * size * 0.6, boid.y + Math.sin(pa) * size * 0.6);
                    }
                    ctx.closePath();
                    ctx.fill();
                }
            } else {
                // Directional shapes use rotation
                ctx.save();
                ctx.translate(boid.x, boid.y);
                const angle = Math.atan2(boid.vy, boid.vx);
                ctx.rotate(angle);
            
                ctx.beginPath();
                switch (currentParams.shape) {
                    case 'triangle':
                        ctx.moveTo(size, 0);
                        ctx.lineTo(-size * 0.6, size * 0.5);
                        ctx.lineTo(-size * 0.6, -size * 0.5);
                        ctx.closePath();
                        ctx.fill();
                        break;
                    case 'chevron':
                        ctx.moveTo(size, 0);
                        ctx.lineTo(-size * 0.5, size * 0.6);
                        ctx.lineTo(-size * 0.2, 0);
                        ctx.lineTo(-size * 0.5, -size * 0.6);
                        ctx.closePath();
                        ctx.fill();
                        break;
                    case 'bird':
                        ctx.moveTo(size, 0);
                        ctx.quadraticCurveTo(0, size * 0.3, -size * 0.8, size * 0.8);
                        ctx.lineTo(-size * 0.3, 0);
                        ctx.lineTo(-size * 0.8, -size * 0.8);
                        ctx.quadraticCurveTo(0, -size * 0.3, size, 0);
                        ctx.closePath();
                        ctx.fill();
                        break;
                    case 'fish':
                        ctx.ellipse(0, 0, size, size * 0.4, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.beginPath();
                        ctx.moveTo(-size * 0.8, 0);
                        ctx.lineTo(-size * 1.4, size * 0.5);
                        ctx.lineTo(-size * 1.4, -size * 0.5);
                        ctx.closePath();
                        ctx.fill();
                        break;
                    case 'arrow':
                        ctx.moveTo(size, 0);
                        ctx.lineTo(-size * 0.3, size * 0.4);
                        ctx.lineTo(0, 0);
                        ctx.lineTo(-size * 0.3, -size * 0.4);
                        ctx.closePath();
                        ctx.fill();
                        break;
                    case 'diamond':
                        ctx.moveTo(size, 0);
                        ctx.lineTo(0, size * 0.5);
                        ctx.lineTo(-size, 0);
                        ctx.lineTo(0, -size * 0.5);
                        ctx.closePath();
                        ctx.fill();
                        break;
                    case 'star':
                        for (let s = 0; s < 5; s++) {
                            const sa = (s * Math.PI * 2) / 5 - Math.PI / 2;
                            ctx.lineTo(Math.cos(sa) * size, Math.sin(sa) * size);
                            const ia = sa + Math.PI / 5;
                            ctx.lineTo(Math.cos(ia) * size * 0.4, Math.sin(ia) * size * 0.4);
                        }
                        ctx.closePath();
                        ctx.fill();
                        break;
                    case 'insect':
                        ctx.ellipse(0, 0, size * 0.3, size * 0.2, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.beginPath();
                        ctx.ellipse(size * 0.4, 0, size * 0.2, size * 0.15, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.beginPath();
                        ctx.lineWidth = 1;
                        ctx.strokeStyle = palette[groupIdx];
                        ctx.moveTo(-size * 0.2, 0);
                        ctx.lineTo(-size * 0.6, size * 0.4);
                        ctx.moveTo(-size * 0.2, 0);
                        ctx.lineTo(-size * 0.6, -size * 0.4);
                        ctx.stroke();
                        break;
                    case 'spiral':
                        ctx.lineWidth = 1.5;
                        ctx.strokeStyle = palette[groupIdx];
                        for (let sp = 0; sp < 20; sp++) {
                            const t = sp / 20;
                            const r = size * t;
                            const spAngle = t * Math.PI * 4;
                            ctx.lineTo(Math.cos(spAngle) * r, Math.sin(spAngle) * r);
                        }
                        ctx.stroke();
                        break;
                    default: // fallback
                        ctx.arc(0, 0, size, 0, Math.PI * 2);
                        ctx.fill();
                }
                ctx.restore();
            }
        }  // End of boids loop

        // === UPDATE AUDIO ===
        if (audioManagerRef.current) {
            const avgSpeed = totalSpeed / Math.max(1, boids.length) / 10;
            const avgDensity = totalNeighbors / Math.max(1, boids.length) / 10;
            const avgResonance = totalResonantPairs / Math.max(1, boids.length) / 50;
            const avgAlignment = (Math.abs(totalAliX) + Math.abs(totalAliY)) / Math.max(1, boids.length) / 5;
            const handVelocity = Math.hypot(handTrackingRef.current.velocity.x, handTrackingRef.current.velocity.y);
            
            audioManagerRef.current.update(
                avgSpeed,
                avgDensity,
                avgResonance,
                avgAlignment,
                localCollisionCount,
                isPinchingStateRef.current,
                currentParams.cursorReactionOpacity,
                currentParams.instrument,
                currentParams.rhythmStyle,
                handVelocity,
                targetPosRef.current.y
            );
        }

        if (isPlaying) {
            requestRef.current = requestAnimationFrame(animate);
        }
    };

    if (isPlaying) {
        requestRef.current = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [cameraEnabled, isPlaying]);

  // === RENDER ===
  return (
    <div className="fixed inset-0 bg-black overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full" />
      {showWebcamFeedback && (
        <div className={`absolute bottom-4 left-6 z-10 border bg-black/80 rounded shadow-lg p-1 animate-in fade-in duration-1000 ${isPinchingStateRef.current ? 'border-green-500 shadow-green-500/50' : 'border-teal-500/50'}`} style={{ width: '18rem' }}>
          <canvas id="hand-feedback" width={288} height={216} className="rounded" />
          <div className="absolute top-2 left-2 text-[9px] text-white/60 font-mono">
            {isPinchingStateRef.current ? '✨ PINCH ACTIVE' : '👆 TRACKING'}
          </div>
          <div className="absolute top-2 right-2 text-[9px] text-white/40 font-mono">
            {Math.round(handTrackingRef.current.confidenceAccum * 100)}%
          </div>
        </div>
      )}
    </div>
  );
};

export default Simulation;