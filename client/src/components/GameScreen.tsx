import { useEffect, useState } from 'react';
import type { RoomView } from '../../../shared/protocol';
import type { Profile } from '../lib/identity';
import { isMuted, setMuted } from '../lib/sfx';
import { useGame, type GameActions, type GameState } from '../lib/useGame';
import { GameOver } from './GameOver';
import { Intro } from './Intro';
import { Lobby } from './Lobby';
import { QuestionCard } from './QuestionCard';
import { Reactions } from './Reactions';
import { Scoreboard } from './Scoreboard';

interface Props {
  code: string;
  create: boolean;
  profile: Profile;
  onLeave: () => void;
}

function Message({ children, onLeave, label }: { children: React.ReactNode; onLeave: () => void; label: string }) {
  return (
    <div className="center-screen">
      <div className="card">
        {children}
        <button className="btn primary" onClick={onLeave}>{label}</button>
      </div>
    </div>
  );
}

function MuteButton() {
  const [muted, setMutedState] = useState(isMuted());
  const toggle = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };
  return (
    <button className="icon-btn" onClick={toggle} title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}>
      {muted ? '🔇' : '🔊'}
    </button>
  );
}

function Topbar({ room, onLeave }: { room: RoomView; onLeave: () => void }) {
  const q = room.question;
  return (
    <header className="topbar">
      <button className="logo" onClick={() => confirm('Rời khỏi phòng?') && onLeave()} title="Rời phòng">
        🐟 <span>Não Cá Vàng</span>
      </button>
      <div className="progress-dots" aria-label={q ? `Câu ${q.index + 1}/${room.total}` : undefined}>
        {q && Array.from({ length: room.total }, (_, i) => (
          <i key={i} className={i < q.index ? 'done' : i === q.index ? 'now' : ''} />
        ))}
      </div>
      <div className="room-code" title="Mã phòng">#{room.code}</div>
      <MuteButton />
    </header>
  );
}

/** Thông báo nhỏ (ai vào/ra phòng), tự ẩn */
function Toast({ notice }: { notice: GameState['notice'] }) {
  const [shown, setShown] = useState(notice);
  useEffect(() => {
    setShown(notice);
    const t = setTimeout(() => setShown(null), 3000);
    return () => clearTimeout(t);
  }, [notice]);
  return shown ? <div key={shown.id} className="toast">{shown.text}</div> : null;
}

function Stage({ state, actions }: { state: GameState; actions: GameActions }) {
  const room = state.room!;
  switch (room.phase) {
    case 'lobby':
      return <Lobby room={room} you={state.you} onStart={actions.start} onMode={actions.setMode} />;
    case 'intro':
      return <Intro endsAt={room.endsAt} offset={state.offset} />;
    case 'gameOver':
      return <GameOver room={room} you={state.you} onRestart={actions.start} onLobby={actions.toLobby} />;
    default:
      return <QuestionCard room={room} you={state.you} offset={state.offset} onAnswer={actions.answer} />;
  }
}

export function GameScreen({ code, create, profile, onLeave }: Props) {
  const { state, actions } = useGame(code, create, profile);
  const { room, status, error } = state;

  if (error) {
    return <Message onLeave={onLeave} label="Về trang chủ"><h2>😵 {error}</h2></Message>;
  }
  if (!room) {
    const text = status === 'reconnecting' ? 'Không kết nối được tới server, đang thử lại…' : 'Đang vào phòng…';
    return <Message onLeave={onLeave} label="Hủy"><div className="spinner" /><p>{text}</p></Message>;
  }

  return (
    <div className="game">
      <Topbar room={room} onLeave={onLeave} />
      {status !== 'open' && <div className="net-banner">Mất kết nối, đang kết nối lại…</div>}
      <Scoreboard room={room} you={state.you} />
      <main className="stage">
        <Stage state={state} actions={actions} />
      </main>
      <Reactions flying={state.flying} onReact={actions.react} onDone={actions.removeFlying} />
      <Toast notice={state.notice} />
    </div>
  );
}
