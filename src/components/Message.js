"use client";

import { memo, useState, useEffect } from "react";
import { User, Copy, Check, RefreshCw, ThumbsUp, ThumbsDown, Volume2, VolumeX, Sparkles } from "lucide-react";
import Markdown from "./Markdown";
import ArtifactCard from "./ArtifactCard";
import AttachmentList from "./AttachmentList";
import GenerationStage from "./GenerationStage";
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
      await navigator.clipboard.writeText(message.content || "");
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

  const hasArtifacts = Array.isArray(message.artifacts) && message.artifacts.length > 0;
  const hasAttachments = Array.isArray(message.attachments) && message.attachments.length > 0;

  return (
    <div className={`message-row ${message.role}`}>
      <div className={`message-avatar ${message.role} ${streaming ? "live" : ""} ${!isUser ? "has-img" : ""}`}>
        {isUser ? <User size={17} /> : <img src="/logo.png" alt="" />}
      </div>

      <div className="message-content">
        <div className="message-name">
          {isUser ? "You" : "Rohan AI"}
          {streaming && <span className="live-tag">{message.status || "thinking…"}</span>}
        </div>

        {isUser ? (
          <div className="user-msg-stack">
            {hasAttachments && <AttachmentList attachments={message.attachments} variant="message" />}
            {message.content && <div className="user-bubble">{message.content}</div>}
          </div>
        ) : (
          <>
            {streaming && message.activeTask ? (
              <GenerationStage task={message.activeTask} />
            ) : streaming && message.status ? (
              <div className="tool-status-pill">
                <Sparkles size={14} className="spin-slow" />
                <span>{message.status}</span>
              </div>
            ) : null}

            {hasArtifacts && (
              <div className="artifact-stack">
                {message.artifacts.map((art, idx) => (
                  <ArtifactCard key={art.fileId || art.fileName + idx} artifact={art} />
                ))}
              </div>
            )}

            {message.content ? (
              <Markdown content={message.content} streaming={streaming} />
            ) : !hasArtifacts && !message.status && !message.activeTask ? (
              <div className="neural-thinking">
                <div className="neural-orb">
                  <i /><i /><i />
                </div>
                <span>Rohan AI is thinking…</span>
              </div>
            ) : null}
          </>
        )}

        {!isUser && (message.content || hasArtifacts) && !streaming && (
          <div className="message-actions">
            {message.content && (
              <>
                <button onClick={copy}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button className={speaking ? "voted speaking" : ""} onClick={toggleSpeak} title="Read aloud">
                  {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  {speaking ? "Stop" : "Listen"}
                </button>
              </>
            )}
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
