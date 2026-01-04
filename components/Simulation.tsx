import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Boid, SimulationParams, PaletteName, InstrumentType } from '../types';
import { PALETTES, CURSOR_THEMES, SCALES, CHORD_SETS } from '../constants';

// Declare globals for MediaPipe since we are loading via CDN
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

// --- CONSTANTS ---
const PINCH_ENTER_THRESH = 0.065; 
const PINCH_EXIT_THRESH = 0.11;   

const safeFreq = (f: number) => Math.max(20, Math.min(20000, f));

// Musical Utilities
const mtof = (note: number) => 440 * Math.pow(2, (note - 69) / 12);

interface AudioManager {
  ctx: AudioContext;
  masterGain: GainNode;
  masterFilter: BiquadFilterNode; 
  
  // Sequencing
  sequencer: {
    nextNoteTime: number;
    current16th: number; 
    measure: number;
    chordIndex: number;
    activeSet: typeof CHORD_SETS.ETHEREAL;
    
    // Evolution
    globalTension: number; 
    energy: number; 
    density: number; 
    resonance: number;
    interactionStress: number; 
    
    // Arpeggiator State
    arpIndex: number;
    bassPattern: number[]; 
    kickPattern: number[];
  };

  // Interaction State
  cursorInteractionTime: number;
  pinchOsc: OscillatorNode | null;
  pinchGain: GainNode | null;

  // Methods
  update: (avgSpeed: number, density: number, resonance: number, pan: number, collisionCount: number, isPinching: boolean, reactionOpacity: number, instrument: InstrumentType) => void;
  cleanup: () => void;
  
  // Triggers
  triggerKick: (time: number, energy: number) => void;
  triggerBass: (time: number, freq: number, tension: number, durationType: number) => void;
  triggerHat: (time: number, open: boolean) => void;
  triggerArp: (time: number, freq: number, type: InstrumentType, dynamics: number) => void;
  triggerClick: (time: number, intensity: number, rootFreq: number) => void;
  updatePinchSound: (isPinching: boolean, now: number) => void;
}

const Simulation: React.FC<SimulationProps> = ({ params, audioEnabled, isPlaying, cameraEnabled }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const feedbackCanvasRef = useRef<HTMLCanvasElement>(null); 
  const requestRef = useRef<number>(0);
  const boidsRef = useRef<Boid[]>([]);
  const paramsRef = useRef<SimulationParams>(params);
  const audioManagerRef = useRef<AudioManager | null>(null);
  
  // Webcam & Interaction Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isWebcamActiveRef = useRef(false);
  const [showWebcamFeedback, setShowWebcamFeedback] = useState(false);
  const handsRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);
  
  const targetPosRef = useRef({ x: 0.5, y: 0.5 }); 
  const currentPosRef = useRef({ x: 0.5, y: 0.5 }); 
  
  const isPinchingStateRef = useRef(false);

  const obstacleRef = useRef({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    vx: 2.0, 
    vy: 1.5,
    angle: 0,
    mode: 'repel' as 'repel' | 'attract'
  });

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  // --- WEBCAM SETUP ---
  useEffect(() => {
    if (!cameraEnabled) {
        if (cameraRef.current) { cameraRef.current.stop(); cameraRef.current = null; }
        if (handsRef.current) { handsRef.current.close(); handsRef.current = null; }
        isWebcamActiveRef.current = false;
        setShowWebcamFeedback(false);
        return;
    }
    const setupMediaPipe = async () => {
        if (!window.Hands) { setTimeout(setupMediaPipe, 500); return; }
        const hands = new window.Hands({locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/${file}`});
        hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
        hands.onResults(onResults);
        handsRef.current = hands;
        try {
            let videoElement = videoRef.current;
            if (!videoElement) {
                videoElement = document.createElement('video');
                videoElement.style.display = 'none';
                videoRef.current = videoElement;
            }
            const camera = new window.Camera(videoElement, {
                onFrame: async () => { if (handsRef.current) await handsRef.current.send({image: videoElement}); },
                width: 320, height: 240
            });
            await camera.start();
            cameraRef.current = camera; 
            isWebcamActiveRef.current = true;
            setShowWebcamFeedback(true);
        } catch (e) { console.warn("Camera init failed:", e); }
    };
    setupMediaPipe();
    return () => {
        if (cameraRef.current) { cameraRef.current.stop(); cameraRef.current = null; }
        if (handsRef.current) { handsRef.current.close(); handsRef.current = null; }
        isWebcamActiveRef.current = false;
        setShowWebcamFeedback(false);
    };
  }, [cameraEnabled]);

  const onResults = (results: any) => {
      const themeColors = CURSOR_THEMES[paramsRef.current.cursorTheme];
      if (feedbackCanvasRef.current) {
          const ctx = feedbackCanvasRef.current.getContext('2d');
          if (ctx) {
              const width = feedbackCanvasRef.current.width;
              const height = feedbackCanvasRef.current.height;
              ctx.save();
              ctx.clearRect(0, 0, width, height);
              ctx.translate(width, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(results.image, 0, 0, width, height);
              if (results.multiHandLandmarks) {
                  for (const landmarks of results.multiHandLandmarks) {
                      window.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, {color: '#00FFCC', lineWidth: 1});
                      window.drawLandmarks(ctx, landmarks, {color: '#FF0055', lineWidth: 0.5, radius: 2});
                      const thumb = landmarks[4];
                      const index = landmarks[8];
                      const isPinching = isPinchingStateRef.current;
                      ctx.strokeStyle = isPinching ? themeColors[1] : 'rgba(255,255,255,0.3)';
                      ctx.lineWidth = isPinching ? 3 : 1;
                      ctx.beginPath();
                      ctx.moveTo(thumb.x * width, thumb.y * height);
                      ctx.lineTo(index.x * width, index.y * height);
                      ctx.stroke();
                  }
              }
              ctx.restore();
          }
      }
      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
          const landmarks = results.multiHandLandmarks[0];
          const indexFinger = landmarks[8];
          const thumb = landmarks[4];
          if (indexFinger && thumb) {
              const targetX = 1 - indexFinger.x; 
              const targetY = indexFinger.y;
              targetPosRef.current = { x: targetX, y: targetY };
              const distance = Math.hypot(indexFinger.x - thumb.x, indexFinger.y - thumb.y);
              if (isPinchingStateRef.current) {
                  if (distance > PINCH_EXIT_THRESH) isPinchingStateRef.current = false;
              } else {
                  if (distance < PINCH_ENTER_THRESH) isPinchingStateRef.current = true;
              }
          }
      } else {
          isPinchingStateRef.current = false;
      }
  };

  // --- AUDIO ENGINE REWRITE ---
  useEffect(() => {
    if (audioEnabled && !audioManagerRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.5; // Safety margin

      // Master Filter
      const masterFilter = ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.value = 20000;
      masterFilter.Q.value = 1;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -3;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.002;

      // FX Chain
      const delayNode = ctx.createDelay();
      delayNode.delayTime.value = 0.375; 
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.3; 
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1500; 
      
      delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      
      const delaySend = ctx.createGain();
      delaySend.gain.value = 0.2;
      
      const reverbNode = ctx.createConvolver();
      const rate = ctx.sampleRate;
      const length = rate * 3.0; 
      const impulse = ctx.createBuffer(2, length, rate);
      for (let i = 0; i < length; i++) {
          const decay = Math.pow(1 - i / length, 3.0);
          impulse.getChannelData(0)[i] = (Math.random() * 2 - 1) * decay;
          impulse.getChannelData(1)[i] = (Math.random() * 2 - 1) * decay;
      }
      reverbNode.buffer = impulse;
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.25;

      masterGain.connect(masterFilter);
      masterFilter.connect(limiter);
      limiter.connect(ctx.destination);
      
      masterFilter.connect(delaySend);
      delaySend.connect(delayNode);
      delayNode.connect(masterGain); 
      
      masterFilter.connect(reverbSend);
      reverbSend.connect(reverbNode);
      reverbNode.connect(masterGain); 

      // --- SYNTHESIS ---

      const triggerKick = (time: number, energy: number) => {
          // REMOVED LOW ENERGY CHECK - Kick always plays if triggered by pattern
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          
          osc.frequency.setValueAtTime(120, time);
          osc.frequency.exponentialRampToValueAtTime(40, time + 0.1);
          
          gain.gain.setValueAtTime(0.8, time); // Stronger kick
          gain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);
          
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 150; 

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(masterGain);
          osc.start(time);
          osc.stop(time + 0.35);
      };

      const triggerBass = (time: number, freq: number, tension: number, durationType: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          
          let f = freq;
          while (f > 70) f /= 2;
          if (f < 30) f *= 2;

          osc.type = 'sawtooth'; // SAW for more grit/presence
          osc.frequency.value = f;

          const duration = durationType === 2 ? 0.7 : 0.3; 

          filter.type = 'lowpass';
          filter.Q.value = 3; 
          filter.frequency.setValueAtTime(60, time);
          filter.frequency.linearRampToValueAtTime(200, time + 0.1); // Wah effect
          filter.frequency.exponentialRampToValueAtTime(60, time + duration);

          gain.gain.setValueAtTime(0, time);
          gain.gain.linearRampToValueAtTime(0.4, time + 0.05); // Louder Bass
          gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(masterGain);
          osc.start(time);
          osc.stop(time + duration + 0.2);
      };

      const triggerHat = (time: number, open: boolean) => {
          const bufferSize = ctx.sampleRate * 0.05; 
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
          
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          
          const filter = ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.value = 7000;
          
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.05, time); 
          gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
          
          src.connect(filter);
          filter.connect(gain);
          gain.connect(masterGain);
          src.start(time);
      };

      const triggerArp = (time: number, freq: number, type: InstrumentType, dynamics: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          const panner = ctx.createStereoPanner();
          
          panner.pan.value = Math.sin(time * 2) * 0.4; 

          if (type === 'Retro') {
              osc.type = 'square';
              filter.type = 'lowpass';
              filter.frequency.setValueAtTime(freq * 3, time);
              filter.Q.value = 5;
              gain.gain.setValueAtTime(0, time);
              gain.gain.linearRampToValueAtTime(0.1, time + 0.01);
              gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

          } else if (type === 'Pluck') {
              osc.type = 'triangle'; 
              filter.type = 'lowpass';
              filter.Q.value = 1;
              filter.frequency.setValueAtTime(freq * 4, time);
              filter.frequency.exponentialRampToValueAtTime(freq, time + 0.2);
              gain.gain.setValueAtTime(0, time);
              gain.gain.linearRampToValueAtTime(0.1, time + 0.005);
              gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

          } else if (type === 'Mallet') {
              osc.type = 'sine';
              gain.gain.setValueAtTime(0, time);
              gain.gain.linearRampToValueAtTime(0.15, time + 0.005);
              gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

          } else if (type === 'Synth') {
              osc.type = 'sawtooth';
              filter.type = 'lowpass';
              filter.frequency.setValueAtTime(freq, time);
              filter.frequency.linearRampToValueAtTime(freq * 3, time + 0.1);
              filter.Q.value = 2;
              gain.gain.setValueAtTime(0, time);
              gain.gain.linearRampToValueAtTime(0.1, time + 0.05);
              gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);

          } else {
              // Glass
              osc.type = 'sine';
              filter.type = 'bandpass';
              filter.Q.value = 4;
              filter.frequency.value = freq;
              gain.gain.setValueAtTime(0, time);
              gain.gain.linearRampToValueAtTime(0.1, time + 0.1); 
              gain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);
          }

          if (type !== 'Glass' && type !== 'Synth') {
              osc.frequency.value = freq;
              osc.connect(filter);
              filter.connect(gain);
          } else if (type === 'Glass') {
              osc.connect(filter);
              filter.connect(gain);
          } else {
             // Synth
             osc.frequency.value = freq;
             osc.connect(filter);
             filter.connect(gain);
          }

          gain.connect(panner);
          panner.connect(masterGain);
          panner.connect(delaySend);
          panner.connect(reverbSend);
          
          osc.start(time);
          osc.stop(time + 1.0);
      };

      // FIXED TRIGGER CLICK: RATE LIMITED & SOFTER
      const triggerClick = (time: number, intensity: number, rootFreq: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          
          // Use a lower pitch short sine - like a woodblock - less piercing
          osc.type = 'sine';
          const freq = 600; 
          osc.frequency.setValueAtTime(freq, time);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.5, time + 0.05); 

          const vol = 0.1; // Quieter fixed volume
          gain.gain.setValueAtTime(0, time);
          gain.gain.linearRampToValueAtTime(vol, time + 0.005);
          gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

          osc.connect(gain);
          gain.connect(masterGain);
          gain.connect(reverbSend); 

          osc.start(time);
          osc.stop(time + 0.06);
      };

      // PINCH SOUND LOGIC
      let pinchOsc: OscillatorNode | null = null;
      let pinchGain: GainNode | null = null;

      const updatePinchSound = (isPinching: boolean, now: number) => {
          if (isPinching) {
              if (!pinchOsc) {
                  pinchOsc = ctx.createOscillator();
                  pinchGain = ctx.createGain();
                  
                  pinchOsc.type = 'sawtooth';
                  pinchOsc.frequency.setValueAtTime(40, now);
                  pinchOsc.frequency.linearRampToValueAtTime(100, now + 1.5); // Slower rise

                  const filter = ctx.createBiquadFilter();
                  filter.type = 'lowpass';
                  filter.frequency.value = 250;
                  filter.Q.value = 2;

                  pinchGain.gain.setValueAtTime(0, now);
                  pinchGain.gain.linearRampToValueAtTime(0.1, now + 0.2);

                  pinchOsc.connect(filter);
                  filter.connect(pinchGain);
                  pinchGain.connect(masterGain);
                  pinchOsc.start(now);
              }
          } else {
              if (pinchOsc && pinchGain) {
                  pinchGain.gain.cancelScheduledValues(now);
                  pinchGain.gain.setValueAtTime(pinchGain.gain.value, now);
                  pinchGain.gain.linearRampToValueAtTime(0, now + 0.1);
                  pinchOsc.stop(now + 0.1);
                  pinchOsc = null;
                  pinchGain = null;
              }
          }
      };

      const generateKickPattern = (energy: number, density: number): number[] => {
          const p = new Array(16).fill(0);
          // Always play kick on 1 to establish groove
          p[0] = 1; 
          
          if (Math.random() > 0.5) p[10] = 1; // Sometimes on beat 3.5

          if (energy > 0.6) {
              p[8] = 1; // 4 on floor
          }
          return p;
      };

      const generateBassPattern = (energy: number, density: number): number[] => {
          const p = new Array(16).fill(0);
          
          p[0] = 2; // Always Root Bass on 1
          
          if (Math.random() > 0.4) {
             p[2] = 1; 
             p[3] = 1;
          }
          
          if (energy > 0.4) p[8] = 2; // Bass on 3

          return p;
      };

      const audioManager: AudioManager = {
        ctx, masterGain, masterFilter,
        sequencer: {
            nextNoteTime: ctx.currentTime + 0.1,
            current16th: 0,
            measure: 0,
            chordIndex: 0,
            activeSet: CHORD_SETS.AMBIENT,
            globalTension: 0,
            energy: 0,
            density: 0,
            resonance: 0,
            interactionStress: 0,
            arpIndex: 0,
            bassPattern: new Array(16).fill(0), 
            kickPattern: new Array(16).fill(0)
        },
        cursorInteractionTime: 0,
        pinchOsc: null,
        pinchGain: null,
        triggerKick, triggerBass, triggerHat, triggerArp, triggerClick, updatePinchSound,
        cleanup: () => { try { ctx.close(); } catch (e) {} },
        update: (avgSpeed, density, resonance, pan, collisionCount, isPinching, reactionOpacity, instrument) => {
            const now = ctx.currentTime;
            const seq = audioManager.sequencer;
            const lookahead = 0.1;

            audioManager.updatePinchSound(isPinching, now);

            if (isPinching) {
                audioManager.masterFilter.frequency.setTargetAtTime(800, now, 0.5); 
            } else {
                audioManager.masterFilter.frequency.setTargetAtTime(20000, now, 1.0); 
            }

            seq.interactionStress += collisionCount * 0.05; 
            seq.interactionStress = Math.min(1.0, seq.interactionStress * 0.9); 

            const currentChord = seq.activeSet[seq.chordIndex] || seq.activeSet[0];

            // CRITICAL FIX: Rate Limit the click sound to max once every 150ms
            if (collisionCount > 0 && (now - audioManager.cursorInteractionTime > 0.15)) {
                 triggerClick(now, collisionCount / 10, currentChord.rootFreq);
                 audioManager.cursorInteractionTime = now;
            }

            const targetEnergy = Math.min(1, avgSpeed / 6);
            seq.energy += (targetEnergy - seq.energy) * 0.05;
            const targetDensity = Math.min(1, density / 20);
            seq.density += (targetDensity - seq.density) * 0.05;
            seq.resonance = resonance;

            const tempo = 95 + (seq.energy * 25); 
            const secondsPer16th = 15 / tempo;
            delayNode.delayTime.setTargetAtTime(secondsPer16th * 3, now, 0.1);

            while (seq.nextNoteTime < now + lookahead) {
                const step = seq.current16th;
                
                if (step === 0 && seq.measure % 4 === 0) {
                     let nextSet = seq.activeSet;
                     if (isPinching) {
                         nextSet = CHORD_SETS.TENSION; 
                     } else if (Math.random() < 0.3) {
                         const keys = Object.keys(CHORD_SETS) as (keyof typeof CHORD_SETS)[];
                         const randomKey = keys[Math.floor(Math.random() * keys.length)];
                         nextSet = CHORD_SETS[randomKey];
                     } else {
                         if (seq.interactionStress > 0.6) nextSet = CHORD_SETS.MYSTICAL;
                         else if (seq.resonance > 0.75) nextSet = CHORD_SETS.RESONANCE;
                         else if (seq.density > 0.7) nextSet = CHORD_SETS.TENSION;
                         else if (seq.energy > 0.7) nextSet = CHORD_SETS.ENERGETIC;
                         else nextSet = CHORD_SETS.AMBIENT;
                     }
                     seq.activeSet = nextSet;
                     seq.chordIndex = (seq.chordIndex + 1) % seq.activeSet.length;
                     seq.bassPattern = generateBassPattern(seq.energy, seq.density);
                     seq.kickPattern = generateKickPattern(seq.energy, seq.density);
                }

                if (!seq.activeSet[seq.chordIndex]) seq.chordIndex = 0;
                const chordForStep = seq.activeSet[seq.chordIndex];

                if (seq.kickPattern[step]) triggerKick(seq.nextNoteTime, seq.energy);

                const bassVal = seq.bassPattern[step];
                if (bassVal > 0 && chordForStep) {
                    triggerBass(seq.nextNoteTime, chordForStep.rootFreq, seq.density, bassVal);
                }

                const isOffbeat = step % 4 === 2;
                if (isOffbeat && Math.random() > 0.4) triggerHat(seq.nextNoteTime, true); 

                const arpProb = 0.6; // High probability so user hears the synth
                if (Math.random() < arpProb && chordForStep) {
                     const scale = chordForStep.scale;
                     let noteIdx;
                     if (seq.density > 0.6) {
                        noteIdx = Math.floor(Math.random() * scale.length);
                     } else {
                        noteIdx = seq.arpIndex % scale.length;
                        seq.arpIndex++;
                     }
                     
                     const interval = scale[noteIdx];
                     const octaveOffset = Math.floor(Math.random() * 2); 
                     const freq = chordForStep.rootFreq * Math.pow(2, interval/12) * Math.pow(2, 1 + octaveOffset);
                     const dynamics = 0.5 + (seq.energy * 0.5);
                     triggerArp(seq.nextNoteTime, freq, instrument, dynamics);
                }

                seq.nextNoteTime += secondsPer16th;
                seq.current16th = (seq.current16th + 1) % 16;
                if (seq.current16th === 0) seq.measure++;
            }
        }
      };
      
      audioManagerRef.current = audioManager;
    }

    if (audioManagerRef.current) {
        if (audioEnabled) {
             if (audioManagerRef.current.ctx.state === 'suspended') audioManagerRef.current.ctx.resume();
        } else {
             audioManagerRef.current.ctx.suspend();
             audioManagerRef.current.updatePinchSound(false, 0);
        }
    }
  }, [audioEnabled]);

  const initBoids = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const currentParams = paramsRef.current;
    const currentPalette = PALETTES[currentParams.palette] || PALETTES['Firefly'];
    const numGroups = currentPalette.length;
    
    const newBoids: Boid[] = [];
    for (let i = 0; i < currentParams.population; i++) {
      const groupIndex = i % numGroups;
      newBoids.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        group: groupIndex,
        lastCollision: 0,
      });
    }
    boidsRef.current = newBoids;
  }, []);

  // Handle 'R' key for rescatter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        // Prevent triggering if user is typing in an input (e.g., chat)
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

        if (e.key.toLowerCase() === 'r') {
            initBoids();
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [initBoids]);

  // --- INITIALIZATION & RENDER ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => { 
        canvas.width = window.innerWidth; 
        canvas.height = window.innerHeight;
        // Re-init boids when resized if empty, or just ensure canvas size is correct
        if (boidsRef.current.length === 0) initBoids(); 
    };
    window.addEventListener('resize', resize);
    resize();
    initBoids(); // Initial spawn

    return () => {
        window.removeEventListener('resize', resize);
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [initBoids]); 

  // --- RENDER LOOP ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const animate = () => {
        const width = canvas.width;
        const height = canvas.height;
        const now = performance.now();
        if (width === 0 || height === 0) { requestRef.current = requestAnimationFrame(animate); return; }

        const currentParams = paramsRef.current;
        const boids = boidsRef.current.slice(0, currentParams.population);
        const palette = PALETTES[currentParams.palette] || PALETTES['Firefly'];
        
        // Obstacle Physics
        const obs = obstacleRef.current;
        if (cameraEnabled && isWebcamActiveRef.current) {
            const lerpFactor = 0.15;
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
            obs.x += obs.vx; obs.y += obs.vy; obs.mode = 'repel';
            if (obs.x < 0 || obs.x > width) obs.vx *= -1;
            if (obs.y < 0 || obs.y > height) obs.vy *= -1;
        }
        if (Math.abs(obs.vx) > 0.1 || Math.abs(obs.vy) > 0.1) obs.angle = Math.atan2(obs.vy, obs.vx);

        // Draw BG
        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, width, height);

        // Draw Cursor
        const themeColors = CURSOR_THEMES[currentParams.cursorTheme] || CURSOR_THEMES.Functional;
        const obsColorStart = (cameraEnabled && isWebcamActiveRef.current && obs.mode === 'attract') ? themeColors[1] : themeColors[0];
        const hexToRgba = (hex: string, alpha: number) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? `rgba(${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}, ${alpha})` : hex;
        };
        const effectRadius = currentParams.cursorRadius;
        const grad = ctx.createRadialGradient(obs.x, obs.y, 10, obs.x, obs.y, obs.mode === 'attract' ? effectRadius * 1.5 : effectRadius);
        grad.addColorStop(0, hexToRgba(obsColorStart, obs.mode === 'attract' ? 0.3 : 0.25));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.mode === 'attract' ? effectRadius * 1.5 : effectRadius, 0, Math.PI * 2);
        ctx.fill();
        
        // --- DRAW CURSOR (Fixed Logic) ---
        ctx.fillStyle = obsColorStart;
        ctx.strokeStyle = obsColorStart;
        ctx.save();
        ctx.translate(obs.x, obs.y);
        const cursorSize = currentParams.cursorVisualSize;
        
        // --- DIRECTIONAL ROTATION FOR CURSOR ---
        // Only apply rotation to shapes that have a "forward" direction
        const directionalCursors = ['fish', 'bird', 'star', 'square', 'diamond'];
        if (directionalCursors.includes(currentParams.cursorShape)) {
             ctx.rotate(obs.angle);
        }

        ctx.beginPath();
        switch (currentParams.cursorShape) {
            case 'circle':
                ctx.arc(0, 0, cursorSize, 0, Math.PI*2);
                ctx.fill();
                break;
            case 'ring':
                ctx.lineWidth = Math.max(2, cursorSize * 0.2);
                ctx.arc(0, 0, cursorSize, 0, Math.PI*2);
                ctx.stroke();
                break;
            case 'square':
                ctx.fillRect(-cursorSize, -cursorSize, cursorSize*2, cursorSize*2);
                break;
            case 'diamond':
                ctx.moveTo(0, -cursorSize * 1.3);
                ctx.lineTo(cursorSize * 1.3, 0);
                ctx.lineTo(0, cursorSize * 1.3);
                ctx.lineTo(-cursorSize * 1.3, 0);
                ctx.fill();
                break;
            case 'target':
                ctx.lineWidth = Math.max(1, cursorSize * 0.15);
                ctx.arc(0, 0, cursorSize, 0, Math.PI*2);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, 0, cursorSize * 0.3, 0, Math.PI*2);
                ctx.fill();
                break;
            case 'plus':
                ctx.fillRect(-cursorSize * 1.2, -cursorSize * 0.3, cursorSize * 2.4, cursorSize * 0.6);
                ctx.fillRect(-cursorSize * 0.3, -cursorSize * 1.2, cursorSize * 0.6, cursorSize * 2.4);
                break;
            case 'crosshair':
                ctx.lineWidth = Math.max(1, cursorSize * 0.1);
                ctx.arc(0, 0, cursorSize, 0, Math.PI*2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, -cursorSize * 1.3); ctx.lineTo(0, cursorSize * 1.3);
                ctx.moveTo(-cursorSize * 1.3, 0); ctx.lineTo(cursorSize * 1.3, 0);
                ctx.stroke();
                break;
            case 'star':
                 for (let j = 0; j < 5; j++) {
                    ctx.lineTo(Math.cos((18 + j * 72) * Math.PI / 180) * cursorSize * 1.2, Math.sin((18 + j * 72) * Math.PI / 180) * cursorSize * 1.2);
                    ctx.lineTo(Math.cos((54 + j * 72) * Math.PI / 180) * cursorSize * 0.5, Math.sin((54 + j * 72) * Math.PI / 180) * cursorSize * 0.5);
                }
                ctx.fill();
                break;
            case 'fish':
                if (obs.mode === 'attract') ctx.rotate(Math.PI); // Visual feedback
                ctx.ellipse(0, 0, cursorSize * 1.5, cursorSize * 0.8, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(-cursorSize * 1.2, 0);
                ctx.lineTo(-cursorSize * 2, cursorSize);
                ctx.lineTo(-cursorSize * 2, -cursorSize);
                ctx.fill();
                break;
            case 'bird':
                 if (obs.mode === 'attract') ctx.rotate(Math.PI);
                 ctx.moveTo(cursorSize * 1.5, 0);
                 ctx.lineTo(-cursorSize, cursorSize * 1.2);
                 ctx.lineTo(-cursorSize * 0.2, 0);
                 ctx.lineTo(-cursorSize, -cursorSize * 1.2);
                 ctx.fill();
                 break;
            default:
                ctx.arc(0, 0, cursorSize, 0, Math.PI * 2);
                ctx.fill();
        }
        ctx.restore();

        // Spatial Hash & Boid Loop
        const visualRangeSq = (currentParams.visualRange || 50) ** 2;
        const cellSize = currentParams.visualRange || 50;
        const cols = Math.ceil(width / cellSize);
        const rows = Math.ceil(height / cellSize);
        const grid: number[][] = Array.from({ length: cols * rows }, () => []);
        
        for (let i = 0; i < boids.length; i++) {
            const b = boids[i];
            const c = Math.max(0, Math.min(Math.floor(b.x / cellSize), cols - 1));
            const r = Math.max(0, Math.min(Math.floor(b.y / cellSize), rows - 1));
            grid[r * cols + c].push(i);
        }

        let totalSpeed = 0;
        let totalNeighbors = 0;
        let totalResonantPairs = 0;
        let localCollisionCount = 0;
        const interactRadSq = (obs.mode === 'attract' ? currentParams.cursorRadius * 1.5 : currentParams.cursorRadius) ** 2;
        
        // Use a smaller radius for resonance detection
        const resonanceRangeSq = (currentParams.visualRange * 0.25) ** 2;

        for (let i = 0; i < boids.length; i++) {
            const boid = boids[i];
            const groupIdx = boid.group % palette.length;
            let sepX=0, sepY=0, aliX=0, aliY=0, cohX=0, cohY=0, neighbors=0;
            
            const col = Math.floor(boid.x / cellSize);
            const row = Math.floor(boid.y / cellSize);

            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const r = row + dy; const c = col + dx;
                    if (r >= 0 && r < rows && c >= 0 && c < cols) {
                        const cell = grid[r * cols + c];
                        if (cell) {
                            for (const idx of cell) {
                                if (idx === i) continue;
                                const other = boids[idx];
                                const dx = boid.x - other.x;
                                const dy = boid.y - other.y;
                                const distSq = dx*dx + dy*dy;
                                if (distSq < visualRangeSq && distSq > 0.0001) {
                                    if (boid.group !== other.group) {
                                        const dist = Math.sqrt(distSq);
                                        sepX += (dx/dist)*15; sepY += (dy/dist)*15;
                                    } else {
                                        const dist = Math.sqrt(distSq);
                                        if (distSq < resonanceRangeSq) {
                                            totalResonantPairs++;
                                        }

                                        if (dist < currentParams.size * 3) {
                                            sepX += (dx/dist)*2; sepY += (dy/dist)*2;
                                        }
                                        aliX += other.vx; aliY += other.vy;
                                        cohX += other.x; cohY += other.y;
                                        neighbors++;
                                    }
                                }
                            }
                        }
                    }
                }
            }
            
            const forceMult = currentParams.force * 0.01;
            if (neighbors > 0) {
                aliX/=neighbors; aliY/=neighbors; cohX/=neighbors; cohY/=neighbors;
                boid.vx += (aliX - boid.vx) * currentParams.alignment * forceMult;
                boid.vy += (aliY - boid.vy) * currentParams.alignment * forceMult;
                boid.vx += (cohX - boid.x) * currentParams.cohesion * forceMult;
                boid.vy += (cohY - boid.y) * currentParams.cohesion * forceMult;
                totalNeighbors += neighbors;
            }
            boid.vx += sepX * currentParams.separation * forceMult * 2.0;
            boid.vy += sepY * currentParams.separation * forceMult * 2.0;
            
            // Interaction
            const dxC = boid.x - obs.x;
            const dyC = boid.y - obs.y;
            const dSqC = dxC*dxC + dyC*dyC;
            if (dSqC < interactRadSq) {
                localCollisionCount++;
                boid.lastCollision = now;
                const dC = Math.sqrt(dSqC);
                const nx = dxC/dC; const ny = dyC/dC;
                const steer = (1 - dC/Math.sqrt(interactRadSq)) * 2.0;
                if (obs.mode === 'attract') {
                    boid.vx -= nx * 0.5; boid.vy -= ny * 0.5;
                    boid.vx += ny * 1.5; boid.vy -= nx * 1.5; 
                } else {
                     boid.vx += nx * steer; boid.vy += ny * steer;
                }
            }

            boid.vx *= currentParams.friction;
            boid.vy *= currentParams.friction;
            boid.x += boid.vx;
            boid.y += boid.vy;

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

            // Draw
            const isHit = (now - (boid.lastCollision || 0)) < 150;
            ctx.globalAlpha = isHit ? currentParams.cursorReactionOpacity : currentParams.opacity;
            ctx.fillStyle = palette[groupIdx];
            const size = isHit ? currentParams.size * 1.5 : currentParams.size;
            
            // --- UPDATED DRAWING LOGIC ---
            
            // Use setTransform for efficient rotation without save/restore overhead
            // Translate to boid position
            ctx.translate(boid.x, boid.y);
            
            // Rotate directional shapes
            const isDirectional = ['triangle', 'chevron', 'bird', 'fish', 'insect', 'arrow', 'diamond', 'star'].includes(currentParams.shape);
            if (isDirectional) {
                const angle = Math.atan2(boid.vy, boid.vx);
                ctx.rotate(angle);
            }

            ctx.beginPath();
            switch (currentParams.shape) {
                case 'circle':
                    ctx.arc(0, 0, size, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                case 'ring':
                    ctx.lineWidth = Math.max(1, size * 0.4);
                    ctx.strokeStyle = ctx.fillStyle as string;
                    ctx.arc(0, 0, size * 0.8, 0, Math.PI * 2);
                    ctx.stroke();
                    break;
                case 'square':
                    ctx.fillRect(-size, -size, size * 2, size * 2);
                    break;
                case 'triangle':
                    ctx.moveTo(size * 1.2, 0);
                    ctx.lineTo(-size, size);
                    ctx.lineTo(-size, -size);
                    ctx.closePath();
                    ctx.fill();
                    break;
                case 'chevron':
                    ctx.moveTo(size * 1.2, 0);
                    ctx.lineTo(-size, size);
                    ctx.lineTo(-size * 0.3, 0);
                    ctx.lineTo(-size, -size);
                    ctx.closePath();
                    ctx.fill();
                    break;
                case 'diamond':
                    ctx.moveTo(size * 1.2, 0);
                    ctx.lineTo(0, size);
                    ctx.lineTo(-size * 1.2, 0);
                    ctx.lineTo(0, -size);
                    ctx.closePath();
                    ctx.fill();
                    break;
                case 'star':
                    for (let j = 0; j < 5; j++) {
                        ctx.lineTo(Math.cos((18 + j * 72) * Math.PI / 180) * size * 1.2, Math.sin((18 + j * 72) * Math.PI / 180) * size * 1.2);
                        ctx.lineTo(Math.cos((54 + j * 72) * Math.PI / 180) * size * 0.5, Math.sin((54 + j * 72) * Math.PI / 180) * size * 0.5);
                    }
                    ctx.closePath();
                    ctx.fill();
                    break;
                case 'cross':
                    const w = size * 0.4;
                    ctx.fillRect(-size, -w, size * 2, w * 2);
                    ctx.fillRect(-w, -size, w * 2, size * 2);
                    break;
                case 'pentagon':
                    for (let j = 0; j < 5; j++) {
                        ctx.lineTo(Math.cos(j * 72 * Math.PI / 180) * size, Math.sin(j * 72 * Math.PI / 180) * size);
                    }
                    ctx.closePath();
                    ctx.fill();
                    break;
                case 'bird':
                    ctx.moveTo(size, 0);
                    ctx.lineTo(-size * 0.5, size);
                    ctx.lineTo(-size * 0.2, 0);
                    ctx.lineTo(-size * 0.5, -size);
                    ctx.closePath();
                    ctx.fill();
                    break;
                case 'fish':
                    ctx.ellipse(0, 0, size * 1.2, size * 0.6, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.beginPath();
                    ctx.moveTo(-size, 0);
                    ctx.lineTo(-size * 1.8, size * 0.6);
                    ctx.lineTo(-size * 1.8, -size * 0.6);
                    ctx.fill();
                    break;
                case 'arrow':
                    ctx.moveTo(size * 1.2, 0);
                    ctx.lineTo(-size * 0.5, size * 0.8);
                    ctx.lineTo(-size * 0.5, size * 0.3);
                    ctx.lineTo(-size * 1.2, size * 0.3);
                    ctx.lineTo(-size * 1.2, -size * 0.3);
                    ctx.lineTo(-size * 0.5, -size * 0.3);
                    ctx.lineTo(-size * 0.5, -size * 0.8);
                    ctx.closePath();
                    ctx.fill();
                    break;
                case 'insect':
                    ctx.arc(0, 0, size * 0.5, 0, Math.PI*2);
                    ctx.fill();
                    ctx.beginPath(); // Wings
                    ctx.ellipse(0, -size*0.5, size, size*0.3, Math.PI/4, 0, Math.PI*2);
                    ctx.ellipse(0, size*0.5, size, size*0.3, -Math.PI/4, 0, Math.PI*2);
                    ctx.fill();
                    break;
                case 'spiral':
                    ctx.strokeStyle = ctx.fillStyle as string;
                    ctx.lineWidth = Math.max(1, size * 0.3);
                    ctx.beginPath();
                    // Draw a simple spiral approximation
                    const rotations = 2;
                    for(let j=0; j<=20; j++) {
                        const r = (j/20) * size;
                        const angle = (j/20) * Math.PI * 2 * rotations;
                        ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
                    }
                    ctx.stroke();
                    break;
                default:
                    ctx.arc(0, 0, size, 0, Math.PI * 2);
                    ctx.fill();
            }

            // Reset Transform
            ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
        ctx.globalAlpha = 1.0;

        if (audioEnabled && isPlaying && audioManagerRef.current) {
            // Recalculate resonance ratio safely
            const safeResonance = boids.length > 0 ? Math.min(1.0, totalResonantPairs / (boids.length * 2)) : 0;
            
            audioManagerRef.current.update(
                totalSpeed / (boids.length || 1), 
                totalNeighbors / (boids.length || 1), 
                safeResonance, 
                0, 
                localCollisionCount,
                isPinchingStateRef.current,
                currentParams.cursorReactionOpacity,
                currentParams.instrument
            );
        }

        requestRef.current = requestAnimationFrame(animate);
    };

    if (isPlaying) requestRef.current = requestAnimationFrame(animate);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [audioEnabled, isPlaying, cameraEnabled, initBoids]); 

  return (
      <>
        <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full block z-0" />
        {showWebcamFeedback && (
            <div className={`absolute bottom-4 left-6 z-10 border bg-black/80 rounded shadow-lg p-1 animate-in fade-in duration-1000 ${isPinchingStateRef.current ? 'border-green-500 shadow-green-500/50' : 'border-teal-500/50'}`} style={{ width: '18rem' }}>
                <canvas ref={feedbackCanvasRef} width={320} height={240} className="rounded opacity-90 block w-full h-auto" />
            </div>
        )}
      </>
  );
};

export default Simulation;