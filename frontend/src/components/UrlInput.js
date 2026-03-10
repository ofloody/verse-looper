import React, { useState } from "react";

const YOUTUBE_REGEX = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)/;

export default function UrlInput({ onProcessed }) {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!YOUTUBE_REGEX.test(url)) {
      setError("Please enter a valid YouTube URL");
      return;
    }

    setError(null);
    setProcessing(true);
    setStatus("Starting...");

    try {
      const res = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || "Failed to start processing");
      }

      const { job_id } = await res.json();

      // Listen for status updates via SSE
      const eventSource = new EventSource(`/api/status/${job_id}`);

      eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);

        switch (data.status) {
          case "queued":
            setStatus("Queued...");
            break;
          case "downloading":
            setStatus("Downloading audio...");
            break;
          case "separating":
            setStatus("Separating stems (this takes a minute)...");
            break;
          case "done":
            setStatus(null);
            setProcessing(false);
            eventSource.close();
            onProcessed(job_id, data.stems);
            break;
          case "error":
            setError(data.message);
            setStatus(null);
            setProcessing(false);
            eventSource.close();
            break;
          default:
            break;
        }
      };

      eventSource.onerror = () => {
        setError("Lost connection to server");
        setStatus(null);
        setProcessing(false);
        eventSource.close();
      };
    } catch (err) {
      setError(err.message);
      setStatus(null);
      setProcessing(false);
    }
  };

  return (
    <div className="url-input">
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a YouTube URL..."
          disabled={processing}
        />
        <button type="submit" disabled={processing || !url.trim()}>
          {processing ? "Processing..." : "Process"}
        </button>
      </form>
      {status && <p className="status">{status}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
