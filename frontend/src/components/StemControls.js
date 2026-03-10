import React from "react";

const STEM_LABELS = {
  vocals: "Vocals",
  no_vocals: "Backing Track",
  drums: "Drums",
  bass: "Bass",
  other: "Other",
};

export default function StemControls({ stems, stemGains, onToggle }) {
  return (
    <div className="stem-controls">
      {stems.map((stem) => {
        const isOn = stemGains[stem] > 0;
        return (
          <button
            key={stem}
            className={`stem-btn ${isOn ? "on" : "off"}`}
            onClick={() => onToggle(stem, isOn ? 0 : 1)}
          >
            {STEM_LABELS[stem] || stem}
            <span className="stem-indicator">{isOn ? "ON" : "OFF"}</span>
          </button>
        );
      })}
    </div>
  );
}
