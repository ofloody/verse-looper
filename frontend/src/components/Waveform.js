import React, { useRef, useEffect, useCallback } from "react";

export default function Waveform({
  audioBuffer,
  currentTime,
  duration,
  loopStart,
  loopEnd,
  isLooping,
  onLoopRegionChange,
  onSeek,
}) {
  const canvasRef = useRef(null);
  const waveformDataRef = useRef(null);
  const draggingRef = useRef(null); // "start" | "end" | null

  // Downsample audio buffer to drawable waveform data
  const computeWaveform = useCallback((buffer) => {
    if (!buffer) return null;
    const rawData = buffer.getChannelData(0);
    const samples = Math.min(rawData.length, 1000);
    const blockSize = Math.floor(rawData.length / samples);
    const data = new Float32Array(samples);

    for (let i = 0; i < samples; i++) {
      let sum = 0;
      const start = i * blockSize;
      for (let j = 0; j < blockSize; j++) {
        sum += Math.abs(rawData[start + j]);
      }
      data[i] = sum / blockSize;
    }

    // Normalize
    const max = Math.max(...data) || 1;
    for (let i = 0; i < data.length; i++) {
      data[i] /= max;
    }

    return data;
  }, []);

  // Draw waveform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    // Clear
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, w, h);

    // Compute waveform data if needed
    if (audioBuffer && !waveformDataRef.current) {
      waveformDataRef.current = computeWaveform(audioBuffer);
    }

    const data = waveformDataRef.current;
    if (!data) return;

    const barWidth = w / data.length;

    // Draw loop region background
    if (isLooping && duration > 0 && loopEnd > loopStart) {
      const startX = (loopStart / duration) * w;
      const endX = (loopEnd / duration) * w;
      ctx.fillStyle = "rgba(99, 102, 241, 0.15)";
      ctx.fillRect(startX, 0, endX - startX, h);
    }

    // Draw waveform bars
    for (let i = 0; i < data.length; i++) {
      const x = i * barWidth;
      const barH = data[i] * h * 0.8;

      const timeAtBar = (i / data.length) * duration;
      const inLoop = isLooping && timeAtBar >= loopStart && timeAtBar <= loopEnd;

      ctx.fillStyle = inLoop ? "#818cf8" : "#4a4a6a";
      ctx.fillRect(x, (h - barH) / 2, Math.max(barWidth - 1, 1), barH);
    }

    // Draw loop boundaries
    if (isLooping && duration > 0) {
      ctx.strokeStyle = "#818cf8";
      ctx.lineWidth = 2;

      const startX = (loopStart / duration) * w;
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.lineTo(startX, h);
      ctx.stroke();

      const endX = (loopEnd / duration) * w;
      ctx.beginPath();
      ctx.moveTo(endX, 0);
      ctx.lineTo(endX, h);
      ctx.stroke();
    }

    // Draw playhead
    if (duration > 0) {
      const playheadX = (currentTime / duration) * w;
      ctx.strokeStyle = "#e0e0ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, h);
      ctx.stroke();
    }
  }, [audioBuffer, currentTime, duration, loopStart, loopEnd, isLooping, computeWaveform]);

  const getTimeFromX = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(duration, ratio * duration));
  };

  const handleMouseDown = (e) => {
    if (!duration) return;
    const time = getTimeFromX(e);

    if (isLooping) {
      // Check if near loop boundaries (within 2% of duration)
      const threshold = duration * 0.02;
      if (Math.abs(time - loopStart) < threshold) {
        draggingRef.current = "start";
        return;
      }
      if (Math.abs(time - loopEnd) < threshold) {
        draggingRef.current = "end";
        return;
      }
    }

    // Click to seek
    onSeek(time);
  };

  const handleMouseMove = (e) => {
    if (!draggingRef.current || !isLooping) return;
    const time = getTimeFromX(e);

    if (draggingRef.current === "start") {
      onLoopRegionChange(Math.min(time, loopEnd - 0.1), loopEnd);
    } else {
      onLoopRegionChange(loopStart, Math.max(time, loopStart + 0.1));
    }
  };

  const handleMouseUp = () => {
    draggingRef.current = null;
  };

  return (
    <canvas
      ref={canvasRef}
      className="waveform"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    />
  );
}
