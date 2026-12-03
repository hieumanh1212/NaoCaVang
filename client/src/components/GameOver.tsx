import type { PlayerView, RoomView } from '../../../shared/protocol';
import { teamTitleFor, titleFor } from '../lib/quips';

interface Props {
  room: RoomView;
  you: string | null;
  onRestart: () => void;
  onLobby: () => void;
}

/** Xếp hạng Solo: điểm cao hơn thắng; bằng điểm thì ai trả lời nhanh hơn (tổng thời gian ít hơn) thắng */
export function rankVersus(players: PlayerView[]): PlayerView[] {
  return [...players].sort((a, b) => b.score - a.score || a.timeMs - b.timeMs);
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

function versusHeadline(ranked: PlayerView[], you: string | null): string {
  const [first, second] = ranked;
  const tie = second && first.score === second.score;
  if (tie && first.timeMs === second.timeMs) return '🤝 Hòa tuyệt đối! Hai bộ não ngang cơ';
  const how = tie ? ' nhờ nhanh tay hơn ⚡' : '';
  return first.id === you ? `🏆 Bạn thắng${how}!` : `😭 ${first.name} thắng${how}`;
}

function PlayerResult({ p, rank, total, you }: { p: PlayerView; rank: number; total: number; you: string | null }) {
  const t = titleFor(p.correct, total);
  return (
    <div className={`result rank-${rank}`}>
      {rank === 1 && <span className="crown">👑</span>}
      <span className="result-avatar">{p.avatar}</span>
      <span className="result-name">{p.name}{p.id === you && <small> (bạn)</small>}</span>
      <span className="result-score">{p.score}</span>
      <span className="result-title">{t.emoji} {t.title}</span>
      <span className="muted small">Đúng {p.correct}/{total} · ⏱ {seconds(p.timeMs)} · chuỗi {p.bestStreak}</span>
    </div>
  );
}

function VersusResult({ room, you }: { room: RoomView; you: string | null }) {
  const ranked = rankVersus(room.players);
  return (
    <>
      <h2>{versusHeadline(ranked, you)}</h2>
      <div className="results">
        {ranked.map((p, i) => <PlayerResult key={p.id} p={p} rank={i + 1} total={room.total} you={you} />)}
      </div>
    </>
  );
}

function CoopResult({ room }: { room: RoomView }) {
  const team = room.team!;
  const t = teamTitleFor(team.correct, room.total);
  return (
    <>
      <h2>{t.emoji} {t.title}</h2>
      <div className="result rank-1 team-result">
        <span className="result-avatar">{room.players.map((p) => p.avatar).join(' 🤝 ')}</span>
        <span className="result-name">{room.players.map((p) => p.name).join(' & ')}</span>
        <span className="result-score">{team.score}</span>
        <span className="muted small">Đúng {team.correct}/{room.total} câu · chuỗi dài nhất {team.bestStreak}</span>
      </div>
    </>
  );
}

export function GameOver({ room, you, onRestart, onLobby }: Props) {
  const isHost = you === room.hostId;
  const ready = room.players.length === 2 && room.players.every((p) => p.connected);
  const again = room.mode === 'coop' ? '🔁 Chơi tiếp!' : '🔁 Phục thù!';
  return (
    <section className="panel gameover">
      <div className="confetti" aria-hidden>🎉🎊✨🎉🎊</div>
      {room.mode === 'coop' && room.team ? <CoopResult room={room} /> : <VersusResult room={room} you={you} />}
      {isHost ? (
        <div className="row-center">
          <button className="btn primary big" disabled={!ready} onClick={onRestart}>{again}</button>
          <button className="btn" onClick={onLobby}>Đổi chế độ</button>
        </div>
      ) : (
        <p className="muted center">Chờ chủ phòng mở ván mới… 😤</p>
      )}
    </section>
  );
}
