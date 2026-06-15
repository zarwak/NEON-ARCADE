/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Volume1, 
  RotateCcw, Gamepad2, Music, Cpu, Trophy, Zap, Sparkles, Clock, Sliders, Info, Shuffle, Repeat 
} from 'lucide-react';

// Web Audio frequency synthesizer for reliable, zero-latency 8-bit arcade gameplay sound effects
class WebSoundSynth {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;
  public volume: number = 0.20;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  public playEat() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = "sine";
    // Dual rising chord arpeggio: C5 -> G5 -> C6
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.06); // G5
    osc.frequency.exponentialRampToValueAtTime(1046.50, now + 0.12); // C6
    
    gain.gain.setValueAtTime(this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playGameOver() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(220, now); // A3
    osc.frequency.linearRampToValueAtTime(55, now + 0.45); // heavy drop down pitch
    
    gain.gain.setValueAtTime(this.volume * 1.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.55);
  }

  public playStart() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = "triangle";
    // Uplifting power-up arpeggio sweep
    osc.frequency.setValueAtTime(261.63, now); // C4
    osc.frequency.setValueAtTime(329.63, now + 0.08); // E4
    osc.frequency.setValueAtTime(392.00, now + 0.16); // G4
    osc.frequency.setValueAtTime(523.25, now + 0.24); // C5
    
    gain.gain.setValueAtTime(this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.42);
  }
}

// 3 High-quality durable online background music tracks
interface SynthTrack {
  id: number;
  title: string;
  artist: string;
  genre: string;
  url: string;
  duration: string;
  accentColor: string;
  glowClass: string;
  badgeColor: string;
}

const synthPlaylist: SynthTrack[] = [
  {
    id: 1,
    title: "Retro Future Grid",
    artist: "Synth Rider",
    genre: "Synthwave / Outrun",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    duration: "6:12",
    accentColor: "#ff007f", // Neon Fuchsia
    glowClass: "shadow-[0_0_15px_rgba(255,0,127,0.3)] border-fuchsia-500",
    badgeColor: "bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/30",
  },
  {
    id: 2,
    title: "Cyberpunk Protocol",
    artist: "Vector Hacker",
    genre: "Industrial / Electro",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    duration: "5:44",
    accentColor: "#00f0ff", // Neon Cyan
    glowClass: "shadow-[0_0_15px_rgba(0,240,255,0.3)] border-cyan-500",
    badgeColor: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
  },
  {
    id: 3,
    title: "Vaporwave Neon Cruise",
    artist: "Prism Memory",
    genre: "Chillwave / Ambient",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
    duration: "5:18",
    accentColor: "#39ff14", // Neon Green
    glowClass: "shadow-[0_0_15px_rgba(57,255,20,0.3)] border-emerald-500",
    badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  }
];

const GRID_SIZE = 20;

export default function App() {
  // --- UTC Cockpit HUD Clock ---
  const [utcTime, setUtcTime] = useState("");
  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      const hrs = String(d.getUTCHours()).padStart(2, '0');
      const mins = String(d.getUTCMinutes()).padStart(2, '0');
      const secs = String(d.getUTCSeconds()).padStart(2, '0');
      setUtcTime(`${hrs}:${mins}:${secs} UTC`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // --- Snake Game Core State ---
  const [snake, setSnake] = useState<{ x: number, y: number }[]>([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 },
  ]);
  const [direction, setDirection] = useState<'UP' | 'DOWN' | 'LEFT' | 'RIGHT'>('UP');
  const [food, setFood] = useState<{ x: number, y: number }>({ x: 5, y: 5 });
  const [goldenFood, setGoldenFood] = useState<{ x: number, y: number } | null>(null);
  
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('neon_snake_high_score');
    return saved ? parseInt(saved, 10) : 0;
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  
  const [difficulty, setDifficulty] = useState<'CHILL' | 'STANDARD' | 'CYBER'>('STANDARD');
  const [speed, setSpeed] = useState(110); // tick interval in ms
  const [wrapAround, setWrapAround] = useState(true); // Wall warps or classic wall crash
  const [shakeBoard, setShakeBoard] = useState(false);

  // direction ref to bypass closure limitations and prevent Rapid double tapping self-crash
  const nextDirectionRef = useRef<'UP' | 'DOWN' | 'LEFT' | 'RIGHT'>('UP');

  // --- Sound Effects Synthesizer State ---
  const soundSystemRef = useRef(new WebSoundSynth());
  const [sfxVolume, setSfxVolume] = useState(0.20);
  const [sfxMuted, setSfxMuted] = useState(false);

  useEffect(() => {
    soundSystemRef.current.volume = sfxVolume;
    soundSystemRef.current.enabled = !sfxMuted;
  }, [sfxVolume, sfxMuted]);

  // --- Background Audio State ---
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [musicDuration, setMusicDuration] = useState(0);
  const [musicVolume, setMusicVolume] = useState(0.4);
  const [musicMuted, setMusicMuted] = useState(false);
  const [repeatMode, setRepeatMode] = useState(false);
  const [shuffleMode, setShuffleMode] = useState(false);

  // Sound spectral dynamic equalizer height simulator
  const [equalizerBars, setEqualizerBars] = useState<number[]>(new Array(16).fill(12));
  const [visualizerBump, setVisualizerBump] = useState(false);

  const activeTrack = synthPlaylist[currentTrackIndex];

  // Sync background audio element source and parameters
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = activeTrack.url;
      audioRef.current.load();
      audioRef.current.volume = musicMuted ? 0 : musicVolume;
      
      if (musicPlaying) {
        audioRef.current.play().catch(err => {
          console.log("Audio autoplay protected by browser policy. Awaiting user interaction.", err);
          setMusicPlaying(false);
        });
      }
    }
  }, [currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      if (musicPlaying) {
        audioRef.current.play().catch(err => {
          console.log("Audio play failed on toggle:", err);
          setMusicPlaying(false);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [musicPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = musicMuted ? 0 : musicVolume;
    }
  }, [musicVolume, musicMuted]);

  // --- dynamic spectrum visualizer calculation effect ---
  useEffect(() => {
    let intervalId: any = null;
    
    if (musicPlaying) {
      let tick = 0;
      intervalId = setInterval(() => {
        tick++;
        setEqualizerBars((prev) => {
          return prev.map((val, idx) => {
            if (visualizerBump) {
              // Food ingestion explosion waves
              return Math.min(100, Math.floor(Math.random() * 45 + 55));
            }
            // Rhythm simulator mixing sine curves with subtle procedural noise
            const phase = (tick * 0.3) + (idx * 0.65);
            const base = (Math.sin(phase) + 1.25) * 32; // base offset
            const noise = Math.random() * 22;
            return Math.max(10, Math.min(95, Math.floor(base + noise)));
          });
        });
      }, 70);
    } else {
      // Smooth decay animation towards baseline on pause
      intervalId = setInterval(() => {
        setEqualizerBars((prev) => prev.map((val) => Math.max(6, val - 7)));
      }, 80);
    }
    
    return () => clearInterval(intervalId);
  }, [musicPlaying, visualizerBump]);

  // --- Snake Food & Grid Generators ---
  const gridCells = useMemo(() => {
    const list = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        list.push({ x, y });
      }
    }
    return list;
  }, []);

  const getRandomCoordinate = () => Math.floor(Math.random() * GRID_SIZE);

  // Spawn food avoiding overlap with snake body or other coordinates
  const spawnFood = useCallback((currentSnake: { x: number, y: number }[], type: 'normal' | 'golden') => {
    let attempts = 0;
    while (attempts < 120) {
      const rx = getRandomCoordinate();
      const ry = getRandomCoordinate();
      const isOccupied = currentSnake.some((seg) => seg.x === rx && seg.y === ry) ||
                         (type === 'normal' && goldenFood && goldenFood.x === rx && goldenFood.y === ry) ||
                         (type === 'golden' && food.x === rx && food.y === ry);
      if (!isOccupied) {
        if (type === 'normal') {
          setFood({ x: rx, y: ry });
        } else {
          setGoldenFood({ x: rx, y: ry });
        }
        return;
      }
      attempts++;
    }
  }, [food, goldenFood]);

  // --- Play/Resume/Reset Handler ---
  const handleGameStart = () => {
    // Standard initialization coordinates running downwards in grid
    const initSnake = [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 },
    ];
    setSnake(initSnake);
    setDirection('UP');
    nextDirectionRef.current = 'UP';
    setScore(0);
    setIsGameOver(false);
    setIsPaused(false);
    setIsPlaying(true);
    soundSystemRef.current.playStart();
    
    // Spawn fresh target food
    let attempts = 0;
    while (attempts < 50) {
      const rx = getRandomCoordinate();
      const ry = getRandomCoordinate();
      if (!initSnake.some(s => s.x === rx && s.y === ry)) {
        setFood({ x: rx, y: ry });
        break;
      }
      attempts++;
    }
    setGoldenFood(null);
  };

  // Move individual step (game loop tick)
  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused || !isPlaying) return;

    setSnake((prevSnake) => {
      const head = prevSnake[0];
      const nextHead = { ...head };

      switch (direction) {
        case 'UP':
          nextHead.y = head.y - 1;
          break;
        case 'DOWN':
          nextHead.y = head.y + 1;
          break;
        case 'LEFT':
          nextHead.x = head.x - 1;
          break;
        case 'RIGHT':
          nextHead.x = head.x + 1;
          break;
      }

      // Check boundary conditions depending on warp wrap-around preference
      if (wrapAround) {
        if (nextHead.x < 0) nextHead.x = GRID_SIZE - 1;
        if (nextHead.x >= GRID_SIZE) nextHead.x = 0;
        if (nextHead.y < 0) nextHead.y = GRID_SIZE - 1;
        if (nextHead.y >= GRID_SIZE) nextHead.y = 0;
      } else {
        if (
          nextHead.x < 0 ||
          nextHead.x >= GRID_SIZE ||
          nextHead.y < 0 ||
          nextHead.y >= GRID_SIZE
        ) {
          soundSystemRef.current.playGameOver();
          setIsGameOver(true);
          setShakeBoard(true);
          setTimeout(() => setShakeBoard(false), 500);
          return prevSnake;
        }
      }

      // Self collision checking (excluding tail piece if not growing)
      const eatsNormal = nextHead.x === food.x && nextHead.y === food.y;
      const eatsGolden = goldenFood !== null && nextHead.x === goldenFood.x && nextHead.y === goldenFood.y;
      const willGrow = eatsNormal || eatsGolden;

      const collisionZone = willGrow ? prevSnake : prevSnake.slice(0, -1);
      const selfCrashed = collisionZone.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y);

      if (selfCrashed) {
        soundSystemRef.current.playGameOver();
        setIsGameOver(true);
        setShakeBoard(true);
        setTimeout(() => setShakeBoard(false), 500);
        return prevSnake;
      }

      // Grow body logic
      const newSnake = [nextHead, ...prevSnake];

      if (eatsNormal) {
        // Ate normal food
        soundSystemRef.current.playEat();
        setScore((prev) => {
          const nextScore = prev + 10;
          if (nextScore > highScore) {
            setHighScore(nextScore);
            localStorage.setItem('neon_snake_high_score', String(nextScore));
          }
          return nextScore;
        });

        // Trigger dynamic equalizer spectrum explosion
        setVisualizerBump(true);
        setTimeout(() => setVisualizerBump(false), 250);

        spawnFood(newSnake, 'normal');

        // Spawning golden food with a 20% possibility
        if (Math.random() < 0.20 && !goldenFood) {
          spawnFood(newSnake, 'golden');
        } else if (goldenFood && Math.random() < 0.35) {
          // expire golden food dynamically
          setGoldenFood(null);
        }
      } else if (eatsGolden) {
        // Ate juicy cyber golden food!
        soundSystemRef.current.playEat();
        setScore((prev) => {
          const nextScore = prev + 35; // 35 point bonus payloads
          if (nextScore > highScore) {
            setHighScore(nextScore);
            localStorage.setItem('neon_snake_high_score', String(nextScore));
          }
          return nextScore;
        });

        setGoldenFood(null);

        // Explode visualizer
        setVisualizerBump(true);
        setTimeout(() => setVisualizerBump(false), 300);

        // Power payload benefit: reduce snake size by 2 segments to save breathing room!
        if (newSnake.length > 3) {
          newSnake.pop();
          newSnake.pop();
        }
      } else {
        // Just standard step forward
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, goldenFood, wrapAround, isGameOver, isPaused, isPlaying, highScore, spawnFood]);

  // --- Keyboard input listeners setup ---
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Stop default navigation keys scrolling browser
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(e.code)) {
      e.preventDefault();
    }

    if (isGameOver) {
      if (e.code === 'Enter' || e.code === 'Space') {
        handleGameStart();
      }
      return;
    }

    if (!isPlaying) {
      if (e.code === 'Enter' || e.code === 'Space') {
        handleGameStart();
      }
      return;
    }

    if (e.code === 'Space') {
      setIsPaused((p) => !p);
      return;
    }

    let nextDir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | null = null;
    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        nextDir = 'UP';
        break;
      case 'ArrowDown':
      case 'KeyS':
        nextDir = 'DOWN';
        break;
      case 'ArrowLeft':
      case 'KeyA':
        nextDir = 'LEFT';
        break;
      case 'ArrowRight':
      case 'KeyD':
        nextDir = 'RIGHT';
        break;
    }

    if (nextDir) {
      const opposites = {
        'UP': 'DOWN',
        'DOWN': 'UP',
        'LEFT': 'RIGHT',
        'RIGHT': 'LEFT',
      };
      // Prevent quick self collapse in opposite vector
      if (opposites[nextDir] !== direction) {
        nextDirectionRef.current = nextDir;
      }
    }
  }, [direction, isGameOver, isPlaying]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Game tick trigger interval
  useEffect(() => {
    if (isGameOver || isPaused || !isPlaying) return;

    const interval = setInterval(() => {
      // Evaluate actual next direction step
      setDirection((current) => {
        if (nextDirectionRef.current && nextDirectionRef.current !== current) {
          const opposites = {
            'UP': 'DOWN',
            'DOWN': 'UP',
            'LEFT': 'RIGHT',
            'RIGHT': 'LEFT',
          };
          if (opposites[nextDirectionRef.current] !== current) {
            return nextDirectionRef.current;
          }
        }
        return current;
      });

      moveSnake();
    }, speed);

    return () => clearInterval(interval);
  }, [moveSnake, speed, isGameOver, isPaused, isPlaying]);

  // --- Difficulty setting adjustments ---
  const applyDifficulty = (level: 'CHILL' | 'STANDARD' | 'CYBER') => {
    setDifficulty(level);
    if (level === 'CHILL') setSpeed(165);
    if (level === 'STANDARD') setSpeed(105);
    if (level === 'CYBER') setSpeed(65);
  };

  // --- Audio controller triggers ---
  const handleNextTrack = () => {
    if (shuffleMode) {
      const rng = Math.floor(Math.random() * synthPlaylist.length);
      setCurrentTrackIndex(rng);
    } else {
      setCurrentTrackIndex((prev) => (prev + 1) % synthPlaylist.length);
    }
    setMusicPlaying(true);
  };

  const handlePrevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + synthPlaylist.length) % synthPlaylist.length);
    setMusicPlaying(true);
  };

  const handleAudioEnded = () => {
    if (repeatMode) {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(console.error);
      }
    } else {
      handleNextTrack();
    }
  };

  const handleSeekPercentage = (percent: number) => {
    if (audioRef.current && musicDuration) {
      const seekTarget = percent * musicDuration;
      audioRef.current.currentTime = seekTarget;
      setCurrentTime(seekTarget);
    }
  };

  const formattedTime = (secs: number) => {
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const progressPercent = musicDuration ? (currentTime / musicDuration) * 100 : 0;

  // Render eye positioning indicators dynamically inside head
  const getEyePlacements = () => {
    switch (direction) {
      case 'UP':
        return (
          <>
            <span className="absolute top-[2px] left-[3px] w-[2px] h-[2px] bg-slate-950 rounded-full" />
            <span className="absolute top-[2px] right-[3px] w-[2px] h-[2px] bg-slate-950 rounded-full" />
          </>
        );
      case 'DOWN':
        return (
          <>
            <span className="absolute bottom-[2px] left-[3px] w-[2px] h-[2px] bg-slate-950 rounded-full" />
            <span className="absolute bottom-[2px] right-[3px] w-[2px] h-[2px] bg-slate-950 rounded-full" />
          </>
        );
      case 'LEFT':
        return (
          <>
            <span className="absolute top-[3px] left-[2px] w-[2px] h-[2px] bg-slate-950 rounded-full" />
            <span className="absolute bottom-[3px] left-[2px] w-[2px] h-[2px] bg-slate-950 rounded-full" />
          </>
        );
      case 'RIGHT':
        return (
          <>
            <span className="absolute top-[3px] right-[2px] w-[2px] h-[2px] bg-slate-950 rounded-full" />
            <span className="absolute bottom-[3px] right-[2px] w-[2px] h-[2px] bg-slate-950 rounded-full" />
          </>
        );
    }
  };

  return (
    <div className="bg-[#040509] text-slate-100 min-h-screen relative overflow-hidden font-sans select-none flex flex-col justify-between">
      {/* Background Holographic Glow Grid Design */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(31,23,54,0.45),_rgba(8,9,14,1)_85%)] z-0 pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] z-0 pointer-events-none" />
      
      {/* Invisible HTML5 Core Audio Node */}
      <audio 
        ref={audioRef}
        onTimeUpdate={() => audioRef.current && setCurrentTime(audioRef.current.currentTime)}
        onLoadedMetadata={() => audioRef.current && setMusicDuration(audioRef.current.duration)}
        onEnded={handleAudioEnded}
      />

      {/* 1. Header Navigation Component */}
      <header id="main-app-header" className="relative z-10 border-b border-slate-800/60 bg-[#080a10]/50 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-fuchsia-600 to-cyan-500 p-[1.5px] shadow-[0_0_15px_rgba(217,70,239,0.25)]">
            <div className="w-full h-full bg-[#090b11] rounded-[7px] flex items-center justify-center">
              <Gamepad2 className="w-5 h-5 text-cyan-400" />
            </div>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-emerald-400">
              NEON ARCADE
            </h1>
            <p className="text-[10px] font-mono tracking-wider text-slate-500">
              DESKTOP DRIVER // VER 2.06
            </p>
          </div>
        </div>

        {/* Diagnostic Cockpit HUD Panel */}
        <div id="main-diagnostic-hud" className="hidden md:flex items-center gap-6 font-mono text-xs">
          <div className="flex flex-col items-end border-r border-slate-800/80 pr-6">
            <span className="text-[10px] text-slate-500 tracking-wider">SYSTEM AUDIO</span>
            <span className="text-emerald-400 font-medium flex items-center gap-1.5 animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              ONLINE [LIVE]
            </span>
          </div>
          <div className="flex flex-col items-end border-r border-slate-800/80 pr-6">
            <span className="text-[10px] text-slate-500 tracking-wider">WAVE GENERATION</span>
            <span className="text-cyan-400 font-medium font-mono">
              8-BIT SYNTH CORE
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-500 tracking-wider">CHRONOMETER</span>
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-fuchsia-400" />
              {utcTime || "00:00:00 UTC"}
            </span>
          </div>
        </div>
      </header>

      {/* Main Interactive Screen layout */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-4 py-6 md:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start my-auto">
        
        {/* LEFT COLUMN: THE SNAKE ARCADE CABINET */}
        <section id="game-cabinet-card" className="lg:col-span-7 xl:col-span-8 bg-[#090b11]/80 border border-slate-800 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
          
          {/* Cabinet Header Console */}
          <div id="cabinet-hud-stats" className="border-b border-slate-800/60 bg-gradient-to-r from-[#0b0e17] to-[#0d1222] px-6 py-4 flex flex-wrap gap-4 items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex flex-col">
                <span className="text-[10px] font-mono text-slate-500 tracking-wider">LIVE SCORE</span>
                <span className="text-2xl font-mono font-bold text-fuchsia-500 drop-shadow-[0_0_10px_rgba(240,46,170,0.4)]">
                  {score.toString().padStart(4, '0')}
                </span>
              </div>
              <div className="w-px h-8 bg-slate-800" />
              <div className="flex flex-col">
                <span className="text-[10px] font-mono text-slate-500 tracking-wider">PRESET HIGH</span>
                <span className="text-2xl font-mono font-bold text-cyan-400 flex items-center gap-1.5 drop-shadow-[0_0_10px_rgba(6,182,212,0.4)]">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  {highScore.toString().padStart(4, '0')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className={`text-xs px-2.5 py-1 rounded bg-slate-900 border font-mono tracking-wide ${wrapAround ? 'border-emerald-500/30 text-emerald-400' : 'border-slate-800 text-slate-400'}`}>
                {wrapAround ? 'WARP ON' : 'WALLS DEATH'}
              </span>
              <span className={`text-xs px-2.5 py-1 rounded bg-[#0b0e17] border font-mono tracking-wide ${difficulty === 'CYBER' ? 'border-fuchsia-500/40 text-fuchsia-400' : 'border-slate-800 text-cyan-400'}`}>
                {difficulty} SPEED
              </span>
            </div>
          </div>

          {/* Core Gameboard Screen Cabinet */}
          <div className="p-4 sm:p-6 bg-[#04060b] flex flex-col items-center justify-center relative">
            
            {/* Horizontal scanline retro monitors styling */}
            <div className="absolute inset-0 bg-transparent bg-[linear-gradient(to_bottom,rgba(255,255,255,0.015)_50%,rgba(0,0,0,0.05)_50%)] bg-[size:100%_4px] pointer-events-none z-10" />

            {/* Glowing outer game frame wrapper */}
            <div 
              id="game-canvas-grid"
              className={`relative w-full max-w-[430px] shadow-2xl rounded-xl border p-[5px] bg-slate-950/80 transition-all duration-300 ${shakeBoard ? 'animate-bounce border-red-500' : 'border-slate-800'}`}
              style={{
                boxShadow: isGameOver 
                  ? '0 0 25px rgba(239, 68, 68, 0.25)' 
                  : isPaused 
                  ? '0 0 25px rgba(234, 179, 8, 0.12)' 
                  : '0 0 20px rgba(6, 182, 212, 0.15)'
              }}
            >
              <div 
                className="grid gap-[1px] bg-slate-950/90 aspect-square rounded-lg overflow-hidden relative"
                style={{
                  gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))`
                }}
              >
                {/* Individual coordinate render cell engines */}
                {gridCells.map((cell) => {
                  const isFood = food.x === cell.x && food.y === cell.y;
                  const isGolden = goldenFood !== null && goldenFood.x === cell.x && goldenFood.y === cell.y;
                  const bodyIndex = snake.findIndex((s) => s.x === cell.x && s.y === cell.y);
                  const isSnake = bodyIndex !== -1;
                  const isHead = bodyIndex === 0;

                  return (
                    <div
                      key={`cell-${cell.x}-${cell.y}`}
                      className={`relative w-full h-full rounded-[2px] transition-all duration-75 ${
                        isHead
                          ? 'bg-gradient-to-br from-cyan-400 to-cyan-600 shadow-[0_0_8px_rgba(6,182,212,0.8)] z-10'
                          : isSnake
                          ? 'bg-cyan-500/60 shadow-[0_0_4px_rgba(6,182,212,0.3)] z-5'
                          : isFood
                          ? 'bg-fuchsia-500 shadow-[0_0_12px_#d946ef] animate-[pulse_1s_infinite_alternate] scale-90 rounded-full'
                          : isGolden
                          ? 'bg-yellow-400 shadow-[0_0_15px_#facc15] animate-bounce scale-95 rounded-full border border-yellow-200'
                          : 'bg-[#080d16]/30 border-[0.5px] border-slate-950/20'
                      }`}
                    >
                      {/* Detailed head coordinates features */}
                      {isHead && getEyePlacements()}
                    </div>
                  );
                })}

                {/* GAME READY SPLASH OVERLAY PANEL */}
                <AnimatePresence>
                  {!isPlaying && (
                    <motion.div 
                      id="game-ready-overlay"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-[#05060b]/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20 pointer-events-auto"
                    >
                      <motion.div
                        initial={{ scale: 0.9, y: 15 }}
                        animate={{ scale: 1, y: 0 }}
                        transition={{ type: "spring", stiffness: 100 }}
                        className="space-y-6"
                      >
                        <div className="w-16 h-16 rounded-full bg-cyan-500/10 border border-cyan-500/30 mx-auto flex items-center justify-center text-cyan-400 animate-pulse">
                          <Gamepad2 className="w-8 h-8" />
                        </div>
                        
                        <div className="space-y-2">
                          <h2 className="text-3xl font-bold tracking-widest text-slate-100 uppercase">
                            INSERT COIN
                          </h2>
                          <p className="text-xs text-slate-400 tracking-wider font-mono max-w-xs mx-auto">
                            Feed the cyber snake of the infinite neon grids without crashing!
                          </p>
                        </div>

                        <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-left max-w-xs mx-auto font-mono text-[10px] text-slate-400 leading-relaxed space-y-1.5">
                          <div className="flex justify-between border-b border-slate-900 pb-1 text-slate-300">
                            <span>ACTION BINDINGS</span>
                            <span>INTERFACE</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Move Up / Left</span>
                            <span className="text-cyan-400">W, A or Arrows</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Move Down / Right</span>
                            <span className="text-cyan-400">S, D or Arrows</span>
                          </div>
                          <div className="flex justify-between text-yellow-400">
                            <span>Golden Payload</span>
                            <span>Ate shrinks snake! (+35)</span>
                          </div>
                          <div className="flex justify-between text-fuchsia-400 font-bold">
                            <span>Pause / Resume</span>
                            <span>SPACE BAR</span>
                          </div>
                        </div>

                        <motion.button
                          onClick={handleGameStart}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="w-full max-w-[200px] py-3 bg-gradient-to-r from-cyan-500 to-fuchsia-600 rounded-lg font-bold text-xs tracking-widest text-slate-50 shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                        >
                          START MISSION
                        </motion.button>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* GAME CRASH OVERLAY PANEL */}
                <AnimatePresence>
                  {isGameOver && (
                    <motion.div 
                      id="game-over-overlay"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-red-950/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20"
                    >
                      <motion.div
                        initial={{ scale: 0.9, y: 15 }}
                        animate={{ scale: 1, y: 0 }}
                        className="space-y-6"
                      >
                        <div className="w-16 h-16 rounded-full bg-red-500/15 border border-red-500/40 mx-auto flex items-center justify-center text-red-500 animate-bounce">
                          <Zap className="w-8 h-8" />
                        </div>
                        
                        <div className="space-y-2">
                          <h2 className="text-3xl font-extrabold tracking-widest text-[#ef4444] uppercase drop-shadow-[0_0_12px_rgba(239,68,68,0.4)]">
                            HARD DISK CRASH
                          </h2>
                          <p className="text-xs text-slate-400 tracking-wider font-mono">
                            The micro-controller collapsed. Re-initialization required.
                          </p>
                        </div>

                        <div className="bg-slate-950/80 border border-slate-900 rounded-xl px-5 py-3.5 inline-flex flex-col gap-2 font-mono text-sm">
                          <div className="flex justify-between gap-12 text-slate-400">
                            <span>CRASH SCORE:</span>
                            <span className="text-fuchsia-400 font-bold">{score} PTS</span>
                          </div>
                          <div className="flex justify-between gap-12 text-slate-400">
                            <span>ARCADE MAX:</span>
                            <span className="text-cyan-400 font-bold">{highScore} PTS</span>
                          </div>
                        </div>

                        <div>
                          <motion.button
                            onClick={handleGameStart}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="px-8 py-3 bg-[#ef4444] hover:bg-red-600 rounded-lg font-bold text-xs tracking-widest text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] transition-all"
                          >
                            INSERT CREDIT / RETRY
                          </motion.button>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* GAME PAUSED SPLASH PANEL */}
                <AnimatePresence>
                  {isPaused && isPlaying && !isGameOver && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20"
                    >
                      <div className="space-y-4">
                        <div className="w-14 h-14 rounded-full bg-yellow-500/10 border border-yellow-500/30 mx-auto flex items-center justify-center text-yellow-400 animate-pulse">
                          <Pause className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-2xl font-bold tracking-widest text-yellow-400 uppercase">
                            SYSTEM HOLD
                          </h3>
                          <p className="text-xs text-slate-400 font-mono">
                            Press Space or click Resume below to deploy.
                          </p>
                        </div>
                        <motion.button
                          onClick={() => setIsPaused(false)}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="px-6 py-2 bg-yellow-500 hover:bg-yellow-600 text-slate-950 rounded font-bold text-[11px] tracking-widest font-mono"
                        >
                          RESUME SEQUENCE
                        </motion.button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Core Controls Dashboard Bar */}
          <div className="px-6 py-5 border-t border-slate-800/60 bg-[#07090e] space-y-5">
            
            {/* Speed difficulties configuration tabs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 flex flex-col justify-center">
                <label className="text-[10px] font-mono text-slate-500 tracking-wider flex items-center gap-1.5 uppercase">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  ARCADE ENGINE DIFFICULTIES
                </label>
                <div id="difficulty-selection-pills" className="flex bg-slate-950 p-1 border border-slate-900 rounded-lg">
                  {(['CHILL', 'STANDARD', 'CYBER'] as const).map((level) => (
                    <button
                      key={level}
                      onClick={() => applyDifficulty(level)}
                      className={`flex-1 py-1.5 text-[10px] font-mono font-bold rounded-md tracking-wider transition-all duration-300 ${
                        difficulty === level
                          ? 'bg-slate-900 text-cyan-400 border border-slate-800 shadow-inner'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Classic Walls vs Neon Quantum Mode Switches */}
              <div className="space-y-2 flex flex-col justify-end">
                <span className="text-[10px] font-mono text-slate-500 tracking-wider flex items-center gap-1.5 uppercase">
                  <Cpu className="w-3.5 h-3.5 text-fuchsia-400" />
                  Cabinet Quantum Boundaries
                </span>
                <div className="flex gap-2">
                  <button
                    id="game-warp-toggle"
                    onClick={() => setWrapAround(true)}
                    className={`flex-1 py-1.5 rounded text-[10px] border font-mono font-bold tracking-wider transition-all ${
                      wrapAround 
                        ? 'bg-slate-950 text-emerald-400 border-emerald-500/30' 
                        : 'bg-slate-950/20 text-slate-600 border-slate-950'
                    }`}
                  >
                    CYBER-WARP (WARP ON)
                  </button>
                  <button
                    onClick={() => setWrapAround(false)}
                    className={`flex-1 py-1.5 rounded text-[10px] border font-mono font-bold tracking-wider transition-all ${
                      !wrapAround
                        ? 'bg-slate-950 text-[#ef4444] border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.05)]' 
                        : 'bg-slate-950/20 text-slate-600 border-slate-950'
                    }`}
                  >
                    BOUND COLLIDE (WALLS)
                  </button>
                </div>
              </div>
            </div>

            {/* D-Pad Buttons overlay for Touch-enabled screen displays */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/40 pt-4">
              <div className="flex items-center gap-4">
                {isPlaying && !isGameOver && (
                  <>
                    <button
                      id="btn-cabinet-resume"
                      onClick={() => setIsPaused((p) => !p)}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded font-mono text-xs tracking-wider flex items-center gap-1.5 transition-all"
                    >
                      {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-yellow-400" />}
                      {isPaused ? 'RESUME PLAY' : 'HOLD GAME'}
                    </button>
                    <button
                      id="btn-cabinet-restart"
                      onClick={handleGameStart}
                      className="px-4 py-2 bg-slate-950/60 hover:bg-slate-900 border border-slate-900/60 text-slate-400 rounded font-mono text-xs tracking-wider flex items-center gap-1.5 hover:text-slate-200 transition-all"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      RELOAD
                    </button>
                  </>
                )}
                {!isPlaying && (
                  <button 
                    onClick={handleGameStart}
                    className="px-5 py-2 bg-gradient-to-r from-cyan-500/20 via-cyan-500/10 to-fuchsia-500/20 hover:from-cyan-500/30 hover:to-fuchsia-500/30 border border-cyan-500/30 text-cyan-400 rounded-lg font-mono text-xs tracking-wider flex items-center gap-1.5 font-bold shadow-[0_0_15px_rgba(6,182,212,0.1)] animate-pulse"
                  >
                    <Gamepad2 className="w-4 h-4" />
                    BOOT CAMPAIGN
                  </button>
                )}
              </div>

              {/* SFX synthesizer sound controls panel */}
              <div className="flex items-center gap-3">
                <button
                  id="btn-audio-sfx-toggle"
                  onClick={() => setSfxMuted(!sfxMuted)}
                  className={`p-2 rounded border border-slate-800 hover:bg-slate-900 transition-colors ${sfxMuted ? 'text-slate-600 bg-slate-950' : 'text-cyan-400 bg-slate-900/40'}`}
                  title={sfxMuted ? 'Unmute game SFX' : 'Mute game SFX'}
                >
                  {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume1 className="w-4 h-4" />}
                </button>
                
                <div className="flex flex-col">
                  <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase">SYNTH LEVEL</span>
                  <input
                    type="range"
                    min="0"
                    max="0.4"
                    step="0.05"
                    value={sfxVolume}
                    disabled={sfxMuted}
                    onChange={(e) => setSfxVolume(parseFloat(e.target.value))}
                    className="w-20 h-1 accent-cyan-400 bg-slate-800 rounded-lg appearance-auto disabled:opacity-30"
                  />
                </div>
              </div>
            </div>

            {/* Tactical D-PAD module panel display exclusively on responsiveness settings */}
            <div id="touch-dpad-controller" className="flex flex-col items-center justify-center py-2 md:hidden border-t border-slate-800/20">
              <span className="text-[9px] font-mono text-slate-500 tracking-wider mb-2.5">CYBERSPACE DIRECTIVE CONTROLLER</span>
              <div className="grid grid-cols-3 gap-1.5 w-full max-w-[170px]">
                <div />
                <button
                  onTouchStart={() => { if (direction !== 'DOWN') nextDirectionRef.current = 'UP'; }}
                  onClick={() => { if (direction !== 'DOWN') nextDirectionRef.current = 'UP'; }}
                  className="h-10 rounded bg-slate-900/90 active:bg-cyan-500 border border-slate-800 active:text-slate-950 text-slate-300 flex items-center justify-center font-bold font-mono shadow-sm"
                >
                  ▲
                </button>
                <div />
                <button
                  onTouchStart={() => { if (direction !== 'RIGHT') nextDirectionRef.current = 'LEFT'; }}
                  onClick={() => { if (direction !== 'RIGHT') nextDirectionRef.current = 'LEFT'; }}
                  className="h-10 rounded bg-slate-900/90 active:bg-cyan-500 border border-slate-800 active:text-slate-950 text-slate-300 flex items-center justify-center font-bold font-mono shadow-sm"
                >
                  ◀
                </button>
                <div className="h-10 bg-slate-950 flex items-center justify-center rounded border border-slate-900 text-slate-600 font-mono text-[10px]">
                  PAD
                </div>
                <button
                  onTouchStart={() => { if (direction !== 'LEFT') nextDirectionRef.current = 'RIGHT'; }}
                  onClick={() => { if (direction !== 'LEFT') nextDirectionRef.current = 'RIGHT'; }}
                  className="h-10 rounded bg-slate-900/90 active:bg-cyan-500 border border-slate-800 active:text-slate-950 text-slate-300 flex items-center justify-center font-bold font-mono shadow-sm"
                >
                  ▶
                </button>
                <div />
                <button
                  onTouchStart={() => { if (direction !== 'UP') nextDirectionRef.current = 'DOWN'; }}
                  onClick={() => { if (direction !== 'UP') nextDirectionRef.current = 'DOWN'; }}
                  className="h-10 rounded bg-slate-900/90 active:bg-cyan-500 border border-slate-800 active:text-slate-950 text-slate-300 flex items-center justify-center font-bold font-mono shadow-sm"
                >
                  ▼
                </button>
                <div />
              </div>
            </div>

          </div>
        </section>

        {/* RIGHT COLUMN: THE VAPORWAVE MEDIA STATION */}
        <section id="media-deck-card" className="lg:col-span-5 xl:col-span-4 bg-[#090b11]/80 border border-slate-800 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
          
          <div className="border-b border-slate-800/60 bg-gradient-to-r from-[#0d1222] to-[#0b0e17] px-6 py-4 flex items-center gap-2">
            <Music className="w-4 h-4 text-fuchsia-400" />
            <h2 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase">
              MEDIA SYSTEMS CORE
            </h2>
          </div>

          <div className="p-6 space-y-6 flex flex-col items-center">
            
            {/* Spinning interactive media vinyl record disc */}
            <div 
              id="spinning-record-disc"
              className="relative cursor-pointer group"
              onClick={() => setMusicPlaying(!musicPlaying)}
              title={musicPlaying ? "Tap disc to Pause music" : "Tap disc to Play music"}
            >
              {/* Spinning glow ring */}
              <div 
                className="absolute -inset-2 rounded-full opacity-60 filter blur-md transition-all duration-1000"
                style={{
                  background: `radial-gradient(circle, ${activeTrack.accentColor}33, transparent)`,
                  boxShadow: musicPlaying ? `0 0 25px ${activeTrack.accentColor}33` : 'none'
                }}
              />
              
              {/* Real high quality vinyl styled spinning container disc */}
              <div 
                className={`w-36 h-36 rounded-full border-4 border-slate-900 bg-gradient-to-b from-slate-950 via-slate-900 to-black flex items-center justify-center shadow-2xl relative outline outline-1 outline-slate-800/80 ${
                  musicPlaying ? 'animate-[spin_4s_linear_infinite]' : ''
                }`}
              >
                {/* Vinyl grooves pattern display lines */}
                <div className="absolute inset-2.5 rounded-full border border-slate-950/80" />
                <div className="absolute inset-5.5 rounded-full border border-slate-950/70" />
                <div className="absolute inset-8.5 rounded-full border border-slate-950/60" />
                <div className="absolute inset-12 rounded-full border border-slate-950/40" />

                {/* Disc center branding label matching soundtrack accent */}
                <div 
                  className="w-12 h-12 rounded-full flex items-center justify-center transition-all duration-700 select-none relative"
                  style={{ 
                    backgroundColor: activeTrack.accentColor,
                    boxShadow: `0 0 15px ${activeTrack.accentColor}`
                  }}
                >
                  <div className="w-3.5 h-3.5 rounded-full bg-slate-950 flex items-center justify-center">
                    <div className="w-1 h-1 rounded-full bg-white/20" />
                  </div>
                </div>
              </div>

              {/* Tape slider/hover icons indicator */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 rounded-full pointer-events-none">
                {musicPlaying ? (
                  <Pause className="w-8 h-8 text-white drop-shadow-md" />
                ) : (
                  <Play className="w-8 h-8 text-white drop-shadow-md animate-ping" />
                )}
              </div>
            </div>

            {/* Active meta details display */}
            <div id="media-active-meta" className="text-center space-y-1.5 w-full">
              <span className={`inline-block text-[9px] font-mono font-bold uppercase border px-2.5 py-0.5 rounded-full transition-all duration-500 ${activeTrack.badgeColor}`}>
                {activeTrack.genre}
              </span>
              <h3 className="text-lg font-bold tracking-tight text-slate-100 line-clamp-1 block px-2">
                {activeTrack.title}
              </h3>
              <p className="text-xs font-mono text-slate-400 font-medium tracking-wide">
                by {activeTrack.artist}
              </p>
            </div>

            {/* Custom high precision seek scrubber bar */}
            <div className="w-full space-y-1.5">
              <div 
                id="soundwave-seek-bar"
                className="relative w-full h-1.5 bg-slate-800/80 rounded-full cursor-pointer group select-none"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const clickX = e.clientX - rect.left;
                  const ratio = clickX / rect.width;
                  handleSeekPercentage(ratio);
                }}
              >
                {/* Spent timeline progress color fills */}
                <div 
                  className="h-full rounded-full transition-all duration-100"
                  style={{ 
                    width: `${progressPercent}%`,
                    backgroundColor: activeTrack.accentColor,
                    boxShadow: `0 0 8px ${activeTrack.accentColor}`
                  }} 
                />
                
                {/* Glowing seek thumb lever */}
                <div 
                  className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-slate-50 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                  style={{ 
                    left: `calc(${progressPercent}% - 6px)`,
                    backgroundColor: activeTrack.accentColor
                  }}
                />
              </div>

              {/* Time displays indicators label */}
              <div className="flex justify-between font-mono text-[9px] text-slate-500 tracking-wider">
                <span>{formattedTime(currentTime)}</span>
                <span>{musicDuration ? formattedTime(musicDuration) : activeTrack.duration}</span>
              </div>
            </div>

            {/* Multi play core control deck mechanics */}
            <div id="media-core-buttons" className="flex items-center gap-5">
              <button
                id="btn-playback-shuffle"
                onClick={() => setShuffleMode(!shuffleMode)}
                className={`p-1.5 rounded transition-all ${shuffleMode ? 'text-cyan-400' : 'text-slate-500 hover:text-slate-300'}`}
                title="Shuffle playlist"
              >
                <Shuffle className="w-4 h-4" />
              </button>

              <button
                id="btn-playback-prev"
                onClick={handlePrevTrack}
                className="p-2 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white transition-all shadow-sm"
                title="Previous track"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                id="btn-playback-toggle"
                onClick={() => setMusicPlaying(!musicPlaying)}
                className="p-3.5 rounded-full border transition-all text-slate-950 cursor-pointer"
                style={{
                  backgroundColor: activeTrack.accentColor,
                  borderColor: activeTrack.accentColor,
                  boxShadow: `0 0 15px ${activeTrack.accentColor}60`
                }}
                title={musicPlaying ? "Pause soundtrack" : "Play soundtrack"}
              >
                {musicPlaying ? <Pause className="w-5 h-5 fill-slate-950" /> : <Play className="w-5 h-5 fill-slate-950 translate-x-[1px]" />}
              </button>

              <button
                id="btn-playback-next"
                onClick={handleNextTrack}
                className="p-2 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white transition-all shadow-sm"
                title="Next track"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              <button
                id="btn-playback-loop"
                onClick={() => setRepeatMode(!repeatMode)}
                className={`p-1.5 rounded transition-all ${repeatMode ? 'text-fuchsia-400' : 'text-slate-500 hover:text-slate-300'}`}
                title="Repeat mode"
              >
                <Repeat className="w-4 h-4" />
              </button>
            </div>

            {/* Sliders adjusting soundtracks volumes */}
            <div className="w-full flex items-center gap-3 border-t border-slate-800/40 pt-4 px-1.5">
              <button
                onClick={() => setMusicMuted(!musicMuted)}
                className="text-slate-400 hover:text-slate-200 transition-colors"
                title={musicMuted ? "Unmute track" : "Mute track"}
              >
                {musicMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : musicVolume > 0.3 ? <Volume2 className="w-4 h-4" /> : <Volume1 className="w-4 h-4" />}
              </button>
              <input
                id="master-volume-control"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={musicVolume}
                disabled={musicMuted}
                onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                className="flex-1 h-1 bg-slate-800 rounded-lg appearance-auto accent-slate-400 disabled:opacity-30"
              />
              <span className="font-mono text-[9px] text-slate-500 w-6 text-right">
                {musicMuted ? "MUT" : `${Math.round(musicVolume * 100)}%`}
              </span>
            </div>

            {/* High-fidelity interactive dynamic 16-band Equalizer spectrum bars */}
            <div className="w-full space-y-2 border-t border-slate-800/40 pt-4 px-1.5 text-center">
              <span className="text-[9px] font-mono text-slate-500 tracking-wider block uppercase">DYNAMIC EQUALIZER SPECTRUM</span>
              <div 
                id="cyber-equalizer-bars" 
                className="h-10 flex items-end justify-between gap-[3px] select-none"
              >
                {equalizerBars.map((height, idx) => (
                  <div
                    key={`bar-${idx}`}
                    className="flex-1 transition-all duration-75 rounded-t"
                    style={{
                      height: `${height}%`,
                      background: `linear-gradient(to top, rgba(13,18,34,0.4) 10%, ${activeTrack.accentColor} 100%)`,
                      boxShadow: musicPlaying ? `0 0 4px ${activeTrack.accentColor}40` : 'none'
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Static background demo tracks list */}
            <div id="demo-playlist-list" className="w-full space-y-2 border-t border-slate-800/40 pt-4 text-left">
              <span className="text-[9px] font-mono text-slate-500 tracking-wider block mb-2 uppercase">TRACK LISTING</span>
              <div className="space-y-1.5">
                {synthPlaylist.map((track, idx) => {
                  const isActive = idx === currentTrackIndex;
                  return (
                    <div
                      id={`playlist-track-${track.id}`}
                      key={`track-${track.id}`}
                      onClick={() => {
                        setCurrentTrackIndex(idx);
                        setMusicPlaying(true);
                      }}
                      className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all border ${
                        isActive 
                          ? `${track.glowClass} bg-slate-900/50`
                          : 'border-slate-900/40 hover:border-slate-800 hover:bg-slate-900/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'animate-ping' : 'opacity-40'}`} style={{ backgroundColor: track.accentColor }} />
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-slate-200">{track.title}</span>
                          <span className="text-[10px] font-mono text-slate-500">{track.artist}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[10px] text-slate-500">
                        <span>{track.genre.split(' / ')[0]}</span>
                        <span>•</span>
                        <span>{track.duration}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </section>

      </main>

      {/* 4. Footer System Bar */}
      <footer className="relative z-10 border-t border-slate-900 bg-[#04050a]/90 py-3.5 px-6 flex items-center justify-between gap-4 flex-wrap mt-auto">
        <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-500 tracking-wider">
          <Info className="w-3.5 h-3.5 text-slate-600" />
          <span>CYBERNETIC ARTIFACT PROJECT // DEVELOPED IN THE SANDBOX CONTAINER</span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[9px] text-slate-500">
          <span>PORT 3000 COMPLIANT</span>
          <span>•</span>
          <span>NO KEYBOARD LAG</span>
        </div>
      </footer>
    </div>
  );
}
