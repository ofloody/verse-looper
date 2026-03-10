import { useState, useRef, useCallback, useEffect } from "react";

export default function useAudioEngine() {
  const audioContextRef = useRef(null);
  const stemBuffersRef = useRef({});
  const stemGainsRef = useRef({});
  const sourceNodesRef = useRef({});
  const startedAtRef = useRef(0);
  const offsetRef = useRef(0);
  const rafRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [stems, setStems] = useState([]);
  const [stemGains, setStemGains] = useState({});
  const [isLoaded, setIsLoaded] = useState(false);

  const getContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  const updateTime = useCallback(() => {
    const ctx = audioContextRef.current;
    if (ctx && sourceNodesRef.current && Object.keys(sourceNodesRef.current).length > 0) {
      const elapsed = ctx.currentTime - startedAtRef.current;
      setCurrentTime(offsetRef.current + elapsed);
    }
    rafRef.current = requestAnimationFrame(updateTime);
  }, []);

  const stopSources = useCallback(() => {
    Object.values(sourceNodesRef.current).forEach((node) => {
      try {
        node.stop();
      } catch (e) {
        // already stopped
      }
    });
    sourceNodesRef.current = {};
  }, []);

  const startSources = useCallback(
    (from) => {
      const ctx = getContext();
      stopSources();

      const offset = from ?? offsetRef.current;
      offsetRef.current = offset;

      Object.entries(stemBuffersRef.current).forEach(([name, buffer]) => {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(stemGainsRef.current[name]);
        source.start(0, offset);
        sourceNodesRef.current[name] = source;
      });

      startedAtRef.current = ctx.currentTime;
    },
    [getContext, stopSources]
  );

  const loadStems = useCallback(
    async (jobId, stemNames) => {
      const ctx = getContext();
      const buffers = {};
      const gains = {};
      const gainValues = {};

      for (const name of stemNames) {
        const response = await fetch(`/api/stems/${jobId}/${name}.wav`);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
        buffers[name] = audioBuffer;

        const gainNode = ctx.createGain();
        gainNode.connect(ctx.destination);
        gainNode.gain.value = name === "vocals" ? 0 : 1;
        gains[name] = gainNode;
        gainValues[name] = name === "vocals" ? 0 : 1;
      }

      stemBuffersRef.current = buffers;
      stemGainsRef.current = gains;

      const firstBuffer = Object.values(buffers)[0];
      setDuration(firstBuffer.duration);
      setStems(stemNames);
      setStemGains(gainValues);
      setIsLoaded(true);
      setCurrentTime(0);
      offsetRef.current = 0;
    },
    [getContext]
  );

  const play = useCallback(
    (from) => {
      const ctx = getContext();
      if (ctx.state === "suspended") ctx.resume();
      startSources(from);
      setIsPlaying(true);
      rafRef.current = requestAnimationFrame(updateTime);
    },
    [getContext, startSources, updateTime]
  );

  const pause = useCallback(() => {
    const ctx = audioContextRef.current;
    if (ctx) {
      const elapsed = ctx.currentTime - startedAtRef.current;
      offsetRef.current = offsetRef.current + elapsed;
    }
    stopSources();
    setIsPlaying(false);
    cancelAnimationFrame(rafRef.current);
    setCurrentTime(offsetRef.current);
  }, [stopSources]);

  const seek = useCallback(
    (time) => {
      offsetRef.current = time;
      setCurrentTime(time);
      if (isPlaying) {
        startSources(time);
        startedAtRef.current = getContext().currentTime;
      }
    },
    [isPlaying, startSources, getContext]
  );

  const setGain = useCallback((stem, value) => {
    if (stemGainsRef.current[stem]) {
      stemGainsRef.current[stem].gain.value = value;
      setStemGains((prev) => ({ ...prev, [stem]: value }));
    }
  }, []);

  const getBuffer = useCallback((stem) => {
    return stemBuffersRef.current[stem] || null;
  }, []);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      stopSources();
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [stopSources]);

  return {
    loadStems,
    play,
    pause,
    seek,
    setGain,
    getBuffer,
    isPlaying,
    currentTime,
    duration,
    stems,
    stemGains,
    isLoaded,
  };
}
