import React, { useState, useCallback } from "react";
import "./App.css";
import UrlInput from "./components/UrlInput";
import TransportBar from "./components/TransportBar";
import StemControls from "./components/StemControls";
import LoopControls from "./components/LoopControls";
import Waveform from "./components/Waveform";
import useAudioEngine from "./hooks/useAudioEngine";
import useLooper from "./hooks/useLooper";

function App() {
  const [loading, setLoading] = useState(false);
  const engine = useAudioEngine();
  const looper = useLooper(engine.currentTime, engine.duration, engine.seek);

  const handleProcessed = useCallback(
    async (jobId, stemNames) => {
      setLoading(true);
      try {
        await engine.loadStems(jobId, stemNames);
        looper.setLoopRegion(0, 0);
      } finally {
        setLoading(false);
      }
    },
    [engine, looper]
  );

  const handlePlayPause = useCallback(() => {
    if (engine.isPlaying) {
      engine.pause();
    } else {
      engine.play();
    }
  }, [engine]);

  // Get the backing track buffer for waveform display
  const waveformBuffer = engine.getBuffer("no_vocals") || engine.getBuffer("vocals");

  return (
    <div className="app">
      <h1 className="title">Verse Looper</h1>
      <p className="subtitle">Isolate backing tracks from YouTube videos</p>

      <UrlInput onProcessed={handleProcessed} />

      {loading && <p className="loading">Loading stems into audio engine...</p>}

      {engine.isLoaded && !loading && (
        <div className="player">
          <Waveform
            audioBuffer={waveformBuffer}
            currentTime={engine.currentTime}
            duration={engine.duration}
            loopStart={looper.loopStart}
            loopEnd={looper.loopEnd}
            isLooping={looper.isLooping}
            onLoopRegionChange={looper.setLoopRegion}
            onSeek={engine.seek}
          />

          <TransportBar
            isPlaying={engine.isPlaying}
            currentTime={engine.currentTime}
            duration={engine.duration}
            onPlayPause={handlePlayPause}
            onSeek={engine.seek}
          />

          <StemControls
            stems={engine.stems}
            stemGains={engine.stemGains}
            onToggle={engine.setGain}
          />

          <LoopControls
            isLooping={looper.isLooping}
            loopStart={looper.loopStart}
            loopEnd={looper.loopEnd}
            onToggleLoop={() => looper.setIsLooping(!looper.isLooping)}
            onSetStart={looper.setLoopStartFromPlayhead}
            onSetEnd={looper.setLoopEndFromPlayhead}
          />
        </div>
      )}
    </div>
  );
}

export default App;
