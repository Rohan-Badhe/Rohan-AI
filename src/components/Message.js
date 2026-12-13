"use client";

import { memo, useState, useEffect } from "react";
import { User, Copy, Check, RefreshCw, ThumbsUp, ThumbsDown, Volume2, VolumeX } from "lucide-react";
import Markdown from "./Markdown";
import { speak, stopSpeaking } from "@/lib/speech";

function Message({ message, isLast, streaming, onRegenerate, voiceName, voiceRate }) {
  const [copied, setCopied] = useState(false);
  const [vote, setVote] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const isUser = message.role === "user";

  useEffect(() => {
    return () => {
      if (speaking) stopSpeaking();
    };
  }, [speaking]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  function toggleSpeak() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(message.content, {
      voiceName,
      rate: voiceRate,
      onEnd: () => setSpeaking(false),
      onCancel: () => setSpeaking(false),
    });
  }

  return (
    <div className={`message-row ${message.role}`}>
      <div className={`message-avatar ${message.role} ${streaming ? "live" : ""} ${!isUser ? "has-img" : ""}`}>
        {isUser ? <User size={17} /> : <img src="/logo.png" alt="" />}
      </div>

      <div className="message-content">
        <div className="message-name">
          {isUser ? "You" : "Rohan AI"}
          {streaming && <span className="live-tag">typing…</span>}
        </div>

        {isUser ? (
          <div className="user-bubble">{message.content}</div>
        ) : message.content ? (
          <Markdown content={message.content} streaming={streaming} />
        ) : (
          <div className="typing">
            <span></span><span></span><span></span>
          </div>
        )}

        {!isUser && message.content && !streaming && (
          <div className="message-actions">
            <button onClick={copy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button className={speaking ? "voted speaking" : ""} onClick={toggleSpeak} title="Read aloud">
              {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
              {speaking ? "Stop" : "Listen"}
            </button>
            <button className={vote === "up" ? "voted" : ""} onClick={() => setVote(vote === "up" ? null : "up")} title="Good response">
              <ThumbsUp size={14} />
            </button>
            <button className={vote === "down" ? "voted" : ""} onClick={() => setVote(vote === "down" ? null : "down")} title="Bad response">
              <ThumbsDown size={14} />
            </button>
            {isLast && (
              <button onClick={onRegenerate}>
                <RefreshCw size={14} />
                Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(Message);