"use client";

import type { SharedCopy } from "@sovia/shared/i18n/copy";
import {
  Coffee,
  HelpCircle,
  Radio,
  RotateCcw,
  Thermometer,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Reading } from "./station";
import styles from "./winter-hearth.module.css";

export function WinterHearth({
  copy,
}: {
  copy: SharedCopy["pages"]["winterHearth"];
}) {
  const [surface, setSurface] = useState<HTMLCanvasElement | null>(null);
  const restore = useRef<(() => void) | undefined>(undefined);
  const ambient = useRef<HTMLAudioElement>(null),
    pour = useRef<HTMLAudioElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [reading, setReading] = useState<Reading>({
    temperature: 76,
    fill: 0,
    cups: 0,
    hint: "explore",
    pouring: false,
  });
  const [sound, setSound] = useState(false),
    [help, setHelp] = useState(false),
    [audioError, setAudioError] = useState(false);
  const [volume, setVolume] = useState(55);
  useEffect(() => {
    if (!surface) return;
    const controller = new AbortController();
    setStatus("loading");
    async function enter(target: HTMLCanvasElement) {
      try {
        const { openStation } = await import("./station");
        if (controller.signal.aborted) return;
        const reset = await openStation(target, controller.signal, setReading);
        if (!controller.signal.aborted) {
          restore.current = reset;
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }
    void enter(surface);
    surface.addEventListener(
      "webglcontextlost",
      (event) => {
        event.preventDefault();
        controller.abort();
        setStatus("error");
      },
      { signal: controller.signal },
    );
    return () => {
      controller.abort();
      restore.current = undefined;
    };
  }, [surface]);
  useEffect(() => {
    const room = ambient.current,
      effect = pour.current;
    const silence = () => {
      if (document.hidden) {
        room?.pause();
        effect?.pause();
      }
    };
    document.addEventListener("visibilitychange", silence);
    return () => {
      document.removeEventListener("visibilitychange", silence);
      room?.pause();
      effect?.pause();
    };
  }, []);
  useEffect(() => {
    if (ambient.current) ambient.current.volume = volume / 100;
    if (pour.current) pour.current.volume = volume / 100;
  }, [volume]);
  useEffect(() => {
    const effect = pour.current;
    if (!effect || !sound || !reading.pouring || status !== "ready") return;
    effect.currentTime = 0;
    void effect.play().catch(() => {});
    return () => effect.pause();
  }, [sound, reading.pouring, status]);
  function toggleSound() {
    const room = ambient.current;
    if (!room) return;
    setAudioError(false);
    if (!room.paused) room.pause();
    else void room.play().catch(() => setAudioError(true));
  }
  return (
    <section className={styles.room} aria-labelledby="station-title">
      <header className={styles.head}>
        <div>
          <span className={styles.station}>
            <Radio size={16} />
            {copy.season}
          </span>
          <h1 id="station-title">{copy.title}</h1>
        </div>
        <div className={styles.tools}>
          <button
            type="button"
            title={copy.sound}
            aria-label={copy.sound}
            aria-pressed={sound}
            onClick={toggleSound}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            type="button"
            title={copy.reset}
            aria-label={copy.reset}
            disabled={status !== "ready"}
            onClick={() => restore.current?.()}
          >
            <RotateCcw />
          </button>
          <button
            type="button"
            title={copy.controls}
            aria-label={copy.controls}
            aria-expanded={help}
            onClick={() => setHelp(!help)}
          >
            <HelpCircle />
          </button>
        </div>
      </header>
      {help && (
        <div className={styles.help}>
          <p id="station-keys">{copy.keys}</p>
          <label>
            {copy.volume}
            <input
              type="range"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
            />
          </label>
        </div>
      )}
      <div className={styles.stage}>
        <canvas
          key={attempt}
          ref={setSurface}
          tabIndex={0}
          aria-label={copy.title}
          aria-describedby={
            help ? "station-keys station-guide" : "station-guide"
          }
        />
        {status !== "ready" && (
          <div className={styles.cover}>
            <output>
              {status === "loading" ? copy.roomLoading : copy.roomError}
            </output>
            {status === "error" && (
              <button type="button" onClick={() => setAttempt((i) => i + 1)}>
                {copy.retry}
              </button>
            )}
          </div>
        )}
        {status === "ready" && (
          <output className={styles.hint}>{copy[reading.hint]}</output>
        )}
      </div>
      <div className={styles.rail}>
        <p id="station-guide">{copy.roomGuide}</p>
        <div className={styles.readings}>
          <span>
            <Thermometer />
            {copy.temperature}
            <b>{reading.temperature}°C</b>
          </span>
          <span>
            <Coffee />
            {copy.level}
            <b>{reading.fill}%</b>
          </span>
          <span>
            {copy.cups}
            <b>{reading.cups}</b>
          </span>
        </div>
      </div>
      {audioError && (
        <p role="alert" className={styles.help}>
          {copy.audioError}
        </p>
      )}
      {/* biome-ignore lint/a11y/useMediaCaption: Optional fire ambience contains no speech. */}
      <audio
        ref={ambient}
        src="/assets/winter-hearth/hearth.mp3"
        loop
        preload="none"
        onPlay={() => setSound(true)}
        onPause={() => setSound(false)}
      />
      {/* biome-ignore lint/a11y/useMediaCaption: The stream and fill level show the same nonverbal action. */}
      <audio
        ref={pour}
        src="/assets/winter-hearth/pour.mp3"
        loop
        preload="none"
      />
    </section>
  );
}
