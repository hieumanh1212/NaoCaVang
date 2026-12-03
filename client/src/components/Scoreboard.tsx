import type { PlayerView, RoomView } from '../../../shared/protocol';

interface Props {
  room: RoomView;
  you: string | null;
}

const LETTERS = ['A', 'B', 'C', 'D'];

function GainChip({ gained }: { gained: number }) {
  const good = gained > 0;
  const text = good ? `+${gained}` : '+0';
  return <span className={`chip ${good ? 'ok' : 'bad'} pop`}>{text}</span>;
}

/** Cùng phe: đồng đội đang chọn gì */
function VoteChip({ room, p }: { room: RoomView; p: PlayerView }) {
  const v = room.votes?.[p.id];
  if (v == null) return <span className="chip think">🤔 Đang nghĩ…</span>;
  return <span className="chip vote pop" key={v}>👉 Chọn {LETTERS[v]}</span>;
}

/** Trạng thái nhỏ dưới tên: đang nghĩ / đã chốt / điểm vừa được */
function Status({ room, p }: { room: RoomView; p: PlayerView }) {
  if (!p.connected) return <span className="chip off">📡 mất kết nối</span>;
  if (room.phase === 'question' && room.mode === 'coop') return <VoteChip room={room} p={p} />;
  if (room.phase === 'question') {
    return p.answered ? <span className="chip ok">🔒 Đã chốt</span> : <span className="chip think">🤔 Đang nghĩ…</span>;
  }
  const gained = room.reveal?.gains[p.id];
  return room.phase === 'reveal' && room.mode === 'versus' && gained !== undefined ? <GainChip gained={gained} /> : null;
}

function PlayerChip({ room, p, you, showScore }: { room: RoomView; p: PlayerView; you: string | null; showScore: boolean }) {
  const cls = ['pchip', p.id === you ? 'me' : '', p.connected ? '' : 'offline'].join(' ');
  return (
    <div className={cls}>
      <span className="pchip-avatar">{p.avatar}</span>
      <span className="pchip-info">
        <span className="pchip-name">
          {p.name}
          {p.id === you && <small> (bạn)</small>}
        </span>
        <Status room={room} p={p} />
      </span>
      {showScore && (
        <span className="pchip-score">
          {p.score}
          {p.streak >= 3 && <small className="streak" title="Chuỗi trả lời đúng">🔥{p.streak}</small>}
        </span>
      )}
    </div>
  );
}

function Empty() {
  return (
    <div className="pchip empty">
      <span className="pchip-avatar">❔</span>
      <span className="pchip-info">
        <span className="pchip-name">Chờ người chơi thứ hai…</span>
        <span className="muted small">gửi link mời đi nào!</span>
      </span>
    </div>
  );
}

/** Cùng phe: một thẻ đội chung, điểm đội ở giữa */
function TeamBoard({ room, you }: Props) {
  const [a, b] = room.players;
  const team = room.team!;
  const gained = room.phase === 'reveal' ? room.reveal?.team?.gained : undefined;
  return (
    <section className="scoreboard team">
      {a ? <PlayerChip room={room} p={a} you={you} showScore={false} /> : <Empty />}
      <div className="team-score">
        <small>🤝 ĐỘI</small>
        <b>{team.score}</b>
        {gained !== undefined && <GainChip gained={gained} />}
        {team.streak >= 3 && <small className="streak">🔥{team.streak}</small>}
      </div>
      {b ? <PlayerChip room={room} p={b} you={you} showScore={false} /> : <Empty />}
    </section>
  );
}

export function Scoreboard({ room, you }: Props) {
  if (room.mode === 'coop' && room.team) return <TeamBoard room={room} you={you} />;
  const [a, b] = room.players;
  return (
    <section className="scoreboard">
      {a ? <PlayerChip room={room} p={a} you={you} showScore /> : <Empty />}
      <span className="vs">VS</span>
      {b ? <PlayerChip room={room} p={b} you={you} showScore /> : <Empty />}
    </section>
  );
}
