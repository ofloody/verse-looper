import React from "react";

function formatTime(seconds) {
  if (!seconds || !isFinite(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function TransportBar({ isPlaying, currentTime, duration, onPlayPause, onSeek }) {
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleProgressClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    onSeek(ratio * duration);
  };

  return (
    <div className="transport-bar">
      <button className="play-btn" onClick={onPlayPause}>
        {isPlaying ? "⏸" : "▶"}
      </button>
      <span className="time">{formatTime(currentTime)}</span>
      <div className="progress-bar" onClick={handleProgressClick}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <span className="time">{formatTime(duration)}</span>
    </div>
  );
}
