import { useEffect, useMemo, useState } from 'react';
import { GAME, type PlayerView, type RoomView } from '../../../shared/protocol';
import { LEVEL_INFO, teamQuip, versusQuip } from '../lib/quips';
import { wasRight } from '../lib/useGame';
import { useSecondsLeft } from './Countdown';

interface Props {
  room: RoomView;
  you: string | null;
  offset: number;
  onAnswer: (choice: number, double: boolean) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

/**
 * Phần thanh chạy: trình duyệt tự chạy animation CSS (transform trên GPU),
 * React không phải vẽ lại liên tục. Thời điểm bắt đầu chỉ tính một lần lúc hiện ra.
 */
function DrainBar({ endsAt, offset }: { endsAt: number; offset: number }) {
  const [style] = useState(() => {
    const left = Math.max(0, endsAt - (Date.now() + offset));
    return { animationDuration: `${GAME.questionTime}ms`, animationDelay: `${left - GAME.questionTime}ms` };
  });
  return <i className="drain" style={style} />;
}

/** Thanh thời gian chạy dần + số giây, tích tắc 5 giây cuối */
function TimerBar({ endsAt, offset, active }: { endsAt: number; offset: number; active: boolean }) {
  const sec = useSecondsLeft(endsAt, offset, active);
  const urgent = active && sec <= 5 ? 'urgent' : '';
  return (
    <div className={`timer ${urgent}`}>
      <div className="timer-bar">{active && <DrainBar key={endsAt} endsAt={endsAt} offset={offset} />}</div>
      <span className="timer-num">{active ? sec : '⏰'}</span>
    </div>
  );
}

/** Ai đang chọn đáp án này: lúc lật đáp án (cả 2 chế độ) hoặc ngay khi chọn (Cùng phe) */
function pickersOf(room: RoomView, index: number): PlayerView[] {
  if (room.reveal) return room.players.filter((p) => room.reveal!.answers[p.id]?.choice === index);
  if (room.votes) return room.players.filter((p) => room.votes![p.id] === index);
  return [];
}

/** Solo: ai trả lời đúng nhanh nhất ở câu này */
function fastestRight(room: RoomView): string | null {
  if (room.mode !== 'versus' || !room.reveal) return null;
  const right = Object.entries(room.reveal.answers).filter(([, a]) => a.right && a.ms != null);
  right.sort((x, y) => x[1].ms! - y[1].ms!);
  return right[0]?.[0] ?? null;
}

function Pickers({ room, index }: { room: RoomView; index: number }) {
  const fastest = fastestRight(room);
  return (
    <span className="pickers">
      {pickersOf(room, index).map((p) => (
        <span key={p.id} title={p.name}>{p.avatar}{p.id === fastest && <i className="bolt" title="Nhanh nhất">⚡</i>}</span>
      ))}
    </span>
  );
}

function revealClass(room: RoomView, i: number): string[] {
  const r = room.reveal;
  if (!r) return [];
  if (r.correct === i) return ['right'];
  const teamWrong = r.team?.choice === i;
  return room.myChoice === i || teamWrong ? ['wrong'] : ['dim'];
}

function optionClass(room: RoomView, i: number): string {
  const cls = ['option', `opt-${i}`, ...revealClass(room, i)];
  if (room.myChoice === i && !room.reveal) cls.push('chosen');
  if (room.mode === 'coop' && room.reveal?.team?.choice === i) cls.push('team-pick');
  return cls.join(' ');
}

function DoubleToggle({ me, on, setOn }: { me: PlayerView | undefined; on: boolean; setOn: (v: boolean) => void }) {
  if (!me?.doubleLeft) return <span className="muted small">🎰 Đã dùng Tất tay</span>;
  return (
    <button className={`btn small double ${on ? 'on' : ''}`} onClick={() => setOn(!on)} title="Đúng: +2 · Sai: đối thủ +2">
      🎰 Tất tay x2 {on ? 'BẬT' : 'tắt'}
    </button>
  );
}

/** Lời bình sau khi lật đáp án */
function RevealNote({ room, you }: { room: RoomView; you: string | null }) {
  const right = wasRight(room, you);
  const team = room.reveal?.team;
  const mine = you ? room.reveal?.answers[you] : undefined;
  // Chỉ chọn câu bình một lần cho mỗi câu hỏi
  const text = useMemo(
    () => (team ? teamQuip(right, team.coin) : versusQuip({ right, answered: mine?.choice != null, double: !!mine?.double })),
    [room.question?.index],
  );
  return (
    <p className={`reveal-note ${right ? 'good' : 'bad'}`}>
      {team?.coin && <span className="coin">🪙</span>}
      {text}
    </p>
  );
}

/** Cùng phe: nhắc trạng thái thống nhất của đội */
function CoopHint({ room, you }: { room: RoomView; you: string | null }) {
  const mate = room.players.find((p) => p.id !== you);
  const mine = room.myChoice;
  const theirs = mate ? room.votes?.[mate.id] : null;
  if (mine == null) return <p className="footer-note">👆 Chọn một đáp án, {mate?.name ?? 'đồng đội'} sẽ thấy ngay</p>;
  if (theirs == null) return <p className="footer-note">⏳ Chờ {mate?.name ?? 'đồng đội'} chọn… (đổi ý thoải mái)</p>;
  return <p className="footer-note warn">⚠️ Hai bạn đang chọn khác nhau! Thống nhất đi, không thì 🪙 tung đồng xu đó</p>;
}

function VersusFooter({ room, you, double, setDouble }: { room: RoomView; you: string | null; double: boolean; setDouble: (v: boolean) => void }) {
  if (room.myChoice != null) {
    const opp = room.players.find((p) => p.id !== you);
    const waiting = opp && !opp.answered ? `Chờ ${opp.name} chốt…` : 'Lật đáp án nè…';
    return <p className="footer-note">🔒 Đã chốt{room.myDouble ? ' (Tất tay x2!)' : ''} · {waiting}</p>;
  }
  const me = room.players.find((p) => p.id === you);
  return <div className="footer-note"><DoubleToggle me={me} on={double} setOn={setDouble} /></div>;
}

function Footer(props: { room: RoomView; you: string | null; double: boolean; setDouble: (v: boolean) => void }) {
  if (props.room.phase === 'reveal') return <RevealNote room={props.room} you={props.you} />;
  if (props.room.mode === 'coop') return <CoopHint room={props.room} you={props.you} />;
  return <VersusFooter {...props} />;
}

function PointsBadge({ room }: { room: RoomView }) {
  const text = room.mode === 'coop' ? `${room.question!.points} điểm` : 'Đúng +1 · Sai: đối thủ +1';
  return <span className="badge pts">{text}</span>;
}

export function QuestionCard({ room, you, offset, onAnswer }: Props) {
  const q = room.question!;
  const [double, setDouble] = useState(false);
  // Solo: bấm là chốt. Cùng phe: đổi lựa chọn thoải mái cho tới khi lật đáp án
  const locked = room.phase !== 'question' || (room.mode === 'versus' && room.myChoice != null);
  const level = LEVEL_INFO[q.level];

  useEffect(() => setDouble(false), [q.index]);

  return (
    <section key={q.index} className={`qcard level-${q.level}`}>
      <div className="qcard-head">
        <span className="badge">Câu {q.index + 1}/{room.total}</span>
        <span className={`badge level lv${q.level}`}>{level.emoji} {level.label}</span>
        <PointsBadge room={room} />
      </div>
      <TimerBar endsAt={room.endsAt} offset={offset} active={room.phase === 'question'} />
      <h2 className="qtext">{q.text}</h2>
      <div className="options">
        {q.options.map((opt, i) => (
          <button key={i} className={optionClass(room, i)} disabled={locked} onClick={() => onAnswer(i, double)}>
            <span className="letter">{LETTERS[i]}</span>
            <span className="opt-text">{opt}</span>
            <Pickers room={room} index={i} />
          </button>
        ))}
      </div>
      <Footer room={room} you={you} double={double} setDouble={setDouble} />
    </section>
  );
}
