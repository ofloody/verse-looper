import React from "react";

function formatTime(seconds) {
  if (!seconds || !isFinite(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function LoopControls({
  isLooping,
  loopStart,
  loopEnd,
  onToggleLoop,
  onSetStart,
  onSetEnd,
}) {
  return (
    <div className="loop-controls">
      <button
        className={`loop-toggle ${isLooping ? "active" : ""}`}
        onClick={onToggleLoop}
      >
        {isLooping ? "Loop ON" : "Loop OFF"}
      </button>
      <button className="loop-set-btn" onClick={onSetStart}>
        Set Start [{formatTime(loopStart)}]
      </button>
      <button className="loop-set-btn" onClick={onSetEnd}>
        Set End [{formatTime(loopEnd)}]
      </button>
    </div>
  );
}
