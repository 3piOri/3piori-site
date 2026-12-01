'use client';
import { useEffect, useRef, useState } from 'react';
import { usePlayer } from './PlayerProvider';

function clock(n: number) {
  if (!Number.isFinite(n)) return '00:00';
  return `${Math.floor(n / 60).toString().padStart(2, '0')}:${Math.floor(n % 60).toString().padStart(2, '0')}`;
}

function parsePlaylist(playlist: string) {
  return playlist.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const match = line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+)$/);
    if (!match) return { text: line, timestamp: null };
    const parts = match[1].split(':').map(Number);
    const seconds = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
    return { text: match[2].replace(/^[—–-]\s*/, ''), timestamp: seconds };
  });
}

export default function PlayerBar() {
  const p = usePlayer();
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  useEffect(() => setPlaylistOpen(false), [p.current?.id]);
  useEffect(() => {
    const player = playerRef.current;
    const footer = document.querySelector('main > footer');
    if (!player || !footer) return;

    let frame = 0;
    const updatePosition = () => {
      frame = 0;
      const footerTop = footer.getBoundingClientRect().top;
      player.style.bottom = `${Math.max(0, window.innerHeight - footerTop)}px`;
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updatePosition);
    };

    scheduleUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [p.current]);
  if (!p.current) return null;
  const playlist = parsePlaylist(p.current.playlist || '');
  const currentEntry = playlist.reduce((last, entry, index) =>
    entry.timestamp !== null && entry.timestamp <= p.progress ? index : last, -1);

  return <div className="player-bar" ref={playerRef}>
    {playlist.length > 0 && <button className="player-playlist-toggle" type="button" aria-expanded={playlistOpen} onClick={() => setPlaylistOpen(!playlistOpen)}>
      {playlistOpen ? 'CERRAR PLAYLIST' : `PLAYLIST · ${playlist.length}`}
    </button>}
    {playlistOpen && playlist.length > 0 && <section className="player-playlist" aria-label={`Playlist de ${p.current.title}`}>
      <div className="player-playlist-heading"><span>PLAYLIST</span><strong>{p.current.title}</strong></div>
      <ol>{playlist.map((entry, index) => <li className={index === currentEntry ? 'is-current' : ''} key={`${index}-${entry.text}`}>
        {entry.timestamp !== null && <button type="button" onClick={() => entry.timestamp !== null && p.seek(entry.timestamp)} aria-label={`Ir a ${clock(entry.timestamp)}: ${entry.text}`}>{clock(entry.timestamp)}</button>}
        <span>{entry.text}</span>
      </li>)}</ol>
    </section>}
    <div className="player-track">
      <div className="player-cover"><img src={p.current.cover_url} alt="" /></div>
      <div className="player-track-copy"><strong>{p.current.title}</strong><span>3π Ori · {p.current.genre}</span></div>
    </div>
    <div className="player-controls">
      <button onClick={p.toggle} className="player-toggle" disabled={!p.current.audio_url} aria-label={p.playing ? 'Pausar sesión' : 'Reproducir sesión'}>{p.playing ? 'Ⅱ' : '▶'}</button>
      <div className="timeline">
        <span>{clock(p.progress)}</span>
        <input aria-label="Posición de reproducción" type="range" min="0" max={p.duration || 0} value={Math.min(p.progress, p.duration || 0)} onChange={e => p.seek(Number(e.target.value))} />
        <span>{clock(p.duration)}</span>
      </div>
      <button className="player-toggle player-close" type="button" onClick={p.close} aria-label="Cerrar reproductor" title="Cerrar reproductor">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
    <div className="player-note">NOW PLAYING <i /></div>
  </div>;
}
