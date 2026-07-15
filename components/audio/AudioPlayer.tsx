"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

interface AudioPlayerProps {
  src: string;
  size?: "lg" | "sm";
  showSpeed?: boolean;
  speeds?: number[];
  onFirstPlay?: () => void;
  onReplay?: () => void;
  onEnded?: () => void;
}

function fmt(sec: number): string {
  if (!isFinite(sec)) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function AudioPlayer({
  src,
  size = "lg",
  showSpeed = false,
  speeds = [0.75, 1],
  onFirstPlay,
  onReplay,
  onEnded,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playedOnceRef = useRef(false);
  const endedOnceRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrent(audio.currentTime);
    const onMeta = () => setDuration(audio.duration);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnd = () => {
      setPlaying(false);
      if (!endedOnceRef.current) {
        endedOnceRef.current = true;
        onEnded?.();
      }
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnd);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnd);
    };
  }, [onEnded]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
    } else {
      if (!playedOnceRef.current) {
        playedOnceRef.current = true;
        onFirstPlay?.();
      }
      void audio.play();
    }
  };

  const replay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    onReplay?.();
    void audio.play();
  };

  const seek = (v: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = v;
    setCurrent(v);
  };

  const changeSpeed = (v: number) => {
    setSpeed(v);
    if (audioRef.current) audioRef.current.playbackRate = v;
  };

  const btn = size === "lg" ? "h-16 w-16" : "h-10 w-10";
  const icon = size === "lg" ? 28 : 18;

  return (
    <div className="w-full">
      <audio ref={audioRef} src={src} preload="metadata" />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Jeda" : "Putar"}
          className={`${btn} flex shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-blue-800`}
        >
          {playing ? <Pause size={icon} /> : <Play size={icon} className="ml-0.5" />}
        </button>
        <div className="min-w-0 flex-1">
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={current}
            onChange={(e) => seek(Number(e.target.value))}
            className="w-full accent-blue-700"
            aria-label="Posisi audio"
          />
          <div className="mt-1 flex justify-between text-xs text-slate-500">
            <span>{fmt(current)}</span>
            <span>{fmt(duration)}</span>
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={replay}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-primary hover:bg-primary-50"
        >
          <RotateCcw size={16} /> Putar ulang
        </button>
        {showSpeed &&
          speeds.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => changeSpeed(v)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                speed === v
                  ? "bg-primary text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {v}x
            </button>
          ))}
      </div>
    </div>
  );
}
