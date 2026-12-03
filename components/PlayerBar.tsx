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
  const currentId = p.current?.id;
  const [playlistState, setPlaylistState] = useState({ currentId, open: false });
  if (playlistState.currentId !== currentId) {
    setPlaylistState({ currentId, open: false });
  }
  const playlistOpen = playlistState.open;
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  const dragOffset = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const keepInViewport = () => {
      const { width, height } = player.getBoundingClientRect();
      setPosition((current) => current && ({
        x: Math.max(8, Math.min(current.x, window.innerWidth - width - 8)),
        y: Math.max(8, Math.min(current.y, window.innerHeight - height - 8)),
      }));
    };
    window.addEventListener('resize', keepInViewport);
    return () => {
      window.removeEventListener('resize', keepInViewport);
    };
  }, [currentId]);
  const current = p.current;
  if (!current) return null;
  const playlist = parsePlaylist(current.playlist || '');
  const currentEntry = playlist.reduce((last, entry, index) =>
    entry.timestamp !== null && entry.timestamp <= p.progress ? index : last, -1);
  const positionStyle = position ? { left: position.x, top: position.y, right: 'auto', bottom: 'auto' } : undefined;

  const moveTo = (x: number, y: number, width: number, height: number) => setPosition({
    x: Math.max(8, Math.min(x, window.innerWidth - width - 8)),
    y: Math.max(8, Math.min(y, window.innerHeight - height - 8)),
  });
  const startDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || !playerRef.current) return;
    const rect = playerRef.current.getBoundingClientRect();
    dragOffset.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const drag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const offset = dragOffset.current;
    const rect = playerRef.current?.getBoundingClientRect();
    if (offset && rect) moveTo(event.clientX - offset.x, event.clientY - offset.y, rect.width, rect.height);
  };
  const stopDrag = () => { dragOffset.current = null; setDragging(false); };
  const nudge = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const offsets: Record<string, [number, number]> = {
      ArrowUp: [0, -20],
      ArrowDown: [0, 20],
      ArrowLeft: [-20, 0],
      ArrowRight: [20, 0],
    };
    if (event.key === 'Home') {
      event.preventDefault();
      setPosition(null);
      return;
    }
    const offset = offsets[event.key];
    const rect = playerRef.current?.getBoundingClientRect();
    if (!offset || !rect) return;
    event.preventDefault();
    moveTo(rect.left + offset[0], rect.top + offset[1], rect.width, rect.height);
  };

  return <div className={`player-bar player-widget${dragging ? ' is-dragging' : ''}`} ref={playerRef} style={positionStyle}>
    {playlistOpen && playlist.length > 0 && <section className="player-playlist" aria-label={`Playlist de ${current.title}`}>
      <div className="player-playlist-heading"><span>PLAYLIST</span><strong>{current.title}</strong></div>
      <ol>{playlist.map((entry, index) => <li className={index === currentEntry ? 'is-current' : ''} key={`${index}-${entry.text}`}>
        {entry.timestamp !== null && <button type="button" onClick={() => entry.timestamp !== null && p.seek(entry.timestamp)} aria-label={`Ir a ${clock(entry.timestamp)}: ${entry.text}`}>{clock(entry.timestamp)}</button>}
        <span>{entry.text}</span>
      </li>)}</ol>
    </section>}
    <div className="player-surface">
      <img className="player-artwork" src={current.cover_url} alt="" />
      <div className="player-content">
        <div className="player-header">
          <div className="player-track-copy">
            <span className="player-kicker">3π ORI · CONTINUOUS MIX</span>
            <strong title={current.title}>{current.title}</strong>
            <span>{current.genre}</span>
          </div>
          <button
            className="player-drag-handle"
            type="button"
            aria-label="Arrastrar reproductor. Usa las flechas para moverlo y Inicio para devolverlo a su posición."
            title="Arrastrar reproductor"
            onPointerDown={startDrag}
            onPointerMove={drag}
            onPointerUp={stopDrag}
            onPointerCancel={stopDrag}
            onKeyDown={nudge}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false">
              <circle cx="8" cy="5" r="1.5" /><circle cx="16" cy="5" r="1.5" />
              <circle cx="8" cy="12" r="1.5" /><circle cx="16" cy="12" r="1.5" />
              <circle cx="8" cy="19" r="1.5" /><circle cx="16" cy="19" r="1.5" />
            </svg>
          </button>
        </div>
        <div className="player-bottom">
          <div className="timeline">
            <span>{clock(p.progress)}</span>
            <input aria-label="Posición de reproducción" type="range" min="0" max={p.duration || 0} value={Math.min(p.progress, p.duration || 0)} onChange={e => p.seek(Number(e.target.value))} />
            <span>{clock(p.duration)}</span>
          </div>
          <div className="player-controls">
            <button onClick={() => p.skip(-10)} className="player-toggle player-skip" disabled={!current.audio_url || !p.duration} aria-label="Retroceder 10 segundos" title="Retroceder 10 segundos">↶10</button>
            <button onClick={p.toggle} className="player-toggle player-play" disabled={!current.audio_url} aria-label={p.playing ? 'Pausar sesión' : 'Reproducir sesión'}>{p.playing ? 'Ⅱ' : '▶'}</button>
            <button onClick={() => p.skip(10)} className="player-toggle player-skip" disabled={!current.audio_url || !p.duration} aria-label="Avanzar 10 segundos" title="Avanzar 10 segundos">10↷</button>
            <span className="player-controls-spacer" />
            {playlist.length > 0 && <button className="player-toggle player-action" type="button" aria-expanded={playlistOpen} onClick={() => setPlaylistState({ currentId: current.id, open: !playlistOpen })} aria-label={playlistOpen ? 'Cerrar playlist' : `Abrir playlist, ${playlist.length} pistas`} title={playlistOpen ? 'Cerrar playlist' : 'Abrir playlist'}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
                <path d="M4 6h16M4 12h16M4 18h10" />
              </svg>
            </button>}
            <button className="player-toggle player-action" type="button" onClick={p.close} aria-label="Cerrar reproductor" title="Cerrar reproductor">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className="player-note">NOW PLAYING <i /></div>
        </div>
      </div>
    </div>
  </div>;
}
