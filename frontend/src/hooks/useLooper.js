import { useState, useEffect, useRef } from "react";

export default function useLooper(currentTime, duration, seek) {
  const [isLooping, setIsLooping] = useState(false);
  const [loopStart, setLoopStart] = useState(0);
  const [loopEnd, setLoopEnd] = useState(0);
  const seekingRef = useRef(false);

  useEffect(() => {
    if (!isLooping || !duration || loopEnd <= loopStart) return;
    if (seekingRef.current) return;

    if (currentTime >= loopEnd) {
      seekingRef.current = true;
      seek(loopStart);
      // Small delay to prevent rapid re-triggering
      setTimeout(() => {
        seekingRef.current = false;
      }, 50);
    }
  }, [currentTime, isLooping, loopStart, loopEnd, duration, seek]);

  const setLoopRegion = (start, end) => {
    setLoopStart(start);
    setLoopEnd(end);
  };

  const setLoopStartFromPlayhead = () => {
    setLoopStart(currentTime);
    if (loopEnd <= currentTime) {
      setLoopEnd(duration);
    }
  };

  const setLoopEndFromPlayhead = () => {
    setLoopEnd(currentTime);
    if (loopStart >= currentTime) {
      setLoopStart(0);
    }
  };

  return {
    isLooping,
    setIsLooping,
    loopStart,
    loopEnd,
    setLoopRegion,
    setLoopStartFromPlayhead,
    setLoopEndFromPlayhead,
  };
}
