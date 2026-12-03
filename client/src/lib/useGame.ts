import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ClientMsg, Mode, RoomView, ServerMsg } from '../../../shared/protocol';
import { wsUrl } from './config';
import { Connection, type Status } from './connection';
import { getPlayerId, type Profile } from './identity';
import { buzz, isLite } from './perf';
import { sfx } from './sfx';

export interface FlyingEmoji {
  id: number;
  emoji: string;
  avatar: string;
  /** vị trí ngang (%) */
  x: number;
}

export interface Notice {
  id: number;
  text: string;
}

export interface GameState {
  status: Status;
  you: string | null;
  room: RoomView | null;
  error: string | null;
  notice: Notice | null;
  flying: FlyingEmoji[];
  /** chênh lệch đồng hồ: giờ server - giờ máy */
  offset: number;
}

const initial: GameState = {
  status: 'connecting', you: null, room: null, error: null, notice: null, flying: [], offset: 0,
};

let seq = 0;

/** Âm thanh theo thay đổi pha */
function playSounds(prev: RoomView | null, room: RoomView, you: string | null) {
  if (!prev || prev.phase === room.phase) return;
  if (room.phase === 'question') sfx.question();
  else if (room.phase === 'reveal') revealSound(room, you);
  else if (room.phase === 'gameOver') sfx.win();
}

/** Đúng hay sai theo góc nhìn của mình (Cùng phe: theo đáp án của đội) */
export function wasRight(room: RoomView, you: string | null): boolean {
  const r = room.reveal;
  if (!r) return false;
  if (r.team) return r.team.choice === r.correct;
  return !!(you && r.answers[you]?.right);
}

function revealSound(room: RoomView, you: string | null) {
  if (wasRight(room, you)) sfx.correct();
  else sfx.wrong();
}

function applyRoom(s: GameState, room: RoomView): GameState {
  playSounds(s.room, room, s.you);
  return { ...s, room, offset: room.now - Date.now() };
}

function addFlying(s: GameState, from: string, emoji: string): GameState {
  const avatar = s.room?.players.find((p) => p.id === from)?.avatar ?? '🙂';
  const item = { id: ++seq, emoji, avatar, x: 10 + Math.random() * 80 };
  return { ...s, flying: [...s.flying.slice(isLite() ? -4 : -12), item] };
}

function reduce(s: GameState, m: ServerMsg): GameState {
  switch (m.t) {
    case 'welcome':
      return { ...s, you: m.you, room: m.room, offset: m.room.now - Date.now(), error: null };
    case 'room':
      return applyRoom(s, m.room);
    case 'react':
      sfx.pop();
      return addFlying(s, m.from, m.emoji);
    case 'notice':
      return { ...s, notice: { id: ++seq, text: m.text } };
    case 'error':
      return { ...s, error: m.message };
    default:
      return s;
  }
}

export function useGame(code: string, create: boolean, profile: Profile) {
  const [state, setState] = useState<GameState>(initial);
  const connRef = useRef<Connection | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    setState(initial);
    const conn = new Connection(
      wsUrl(code),
      () => ({
        t: 'hello',
        playerId: getPlayerId(),
        name: profileRef.current.name,
        avatar: profileRef.current.avatar,
        create,
      }),
      (m) => setState((s) => reduce(s, m)),
      (status) => setState((s) => ({ ...s, status })),
    );
    connRef.current = conn;
    conn.connect();
    return () => {
      conn.close();
      connRef.current = null;
    };
  }, [code, create]);

  const send = useCallback((msg: ClientMsg) => connRef.current?.send(msg), []);

  const removeFlying = useCallback(
    (id: number) => setState((s) => ({ ...s, flying: s.flying.filter((f) => f.id !== id) })),
    [],
  );

  const actions = useMemo(
    () => ({
      setMode: (mode: Mode) => send({ t: 'mode', mode }),
      start: () => send({ t: 'start' }),
      toLobby: () => send({ t: 'lobby' }),
      answer: (choice: number, double: boolean) => {
        sfx.lock();
        buzz();
        send({ t: 'answer', choice, double });
      },
      react: (emoji: string) => send({ t: 'react', emoji }),
      removeFlying,
    }),
    [send, removeFlying],
  );

  return { state, actions };
}

export type GameActions = ReturnType<typeof useGame>['actions'];
