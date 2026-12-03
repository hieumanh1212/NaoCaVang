import { useState } from 'react';
import { GAME, TOTAL_QUESTIONS, type Mode, type RoomView } from '../../../shared/protocol';
import { inviteLink } from '../lib/config';
import { MODE_INFO } from '../lib/quips';

interface Props {
  room: RoomView;
  you: string | null;
  onStart: () => void;
  onMode: (mode: Mode) => void;
}

function InviteBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(code);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      prompt('Sao chép link này gửi cho bạn bè:', link);
    }
  };
  return (
    <div className="invite">
      <div className="invite-title">📨 Rủ đối thủ vào đấu</div>
      <div className="invite-row">
        <input readOnly value={link} onFocus={(e) => e.target.select()} />
        <button className="btn primary" onClick={copy}>{copied ? '✔ Đã chép' : '📋 Chép link'}</button>
      </div>
      <div className="muted small">hoặc đọc mã phòng: <b className="code">{code}</b></div>
    </div>
  );
}

function VersusRules() {
  return (
    <>
      <li>Cả hai trả lời <b>cùng lúc</b>. Bấm là chốt, không đổi được đâu nha!</li>
      <li>✅ Trả lời đúng: <b>bạn +1 điểm</b>. ❌ Trả lời sai hoặc hết giờ: <b>đối thủ +1 điểm</b>.</li>
      <li>⚡ Bằng điểm thì ai trả lời <b>nhanh hơn</b> (tổng thời gian ít hơn) thắng.</li>
      <li>🎰 Mỗi người có <b>1 lần Tất tay x2</b>: đúng thì +2, sai thì đối thủ +2. Liều không?</li>
      <li>Ném emoji 😂🤡💀 vào màn hình đối thủ để… gây áp lực tâm lý.</li>
    </>
  );
}

function CoopRules() {
  return (
    <>
      <li>Hai bạn <b>cùng một đội</b>, thấy được đồng đội đang chọn đáp án nào và đổi ý thoải mái.</li>
      <li>🤝 Khi cả hai <b>chọn trùng nhau</b> là đội chốt đáp án luôn.</li>
      <li>🪙 Hết giờ mà vẫn chọn khác nhau thì <b>tung đồng xu</b> chọn giúp. Hãy thống nhất với nhau nhé!</li>
      <li>Đúng được 100 / 200 / 300 điểm tùy độ khó, chốt càng nhanh càng được thưởng thêm (tới +50%).</li>
    </>
  );
}

function Rules({ mode }: { mode: Mode }) {
  const sec = GAME.questionTime / 1000;
  return (
    <ul className="rules">
      <li><b>{TOTAL_QUESTIONS} câu</b>, mỗi câu <b>{sec} giây</b>, độ khó tăng dần: 🍼 Dễ ợt → 🤔 Hơi căng → 🔥 Siêu khó.</li>
      {mode === 'coop' ? <CoopRules /> : <VersusRules />}
    </ul>
  );
}

function ModePicker({ mode, editable, onMode }: { mode: Mode; editable: boolean; onMode: (m: Mode) => void }) {
  const modes: Mode[] = ['versus', 'coop'];
  return (
    <div className="mode-picker" role="radiogroup" aria-label="Chế độ chơi">
      {modes.map((m) => (
        <button
          key={m}
          role="radio"
          aria-checked={mode === m}
          className={`mode-card mode-${m} ${mode === m ? 'active' : ''}`}
          disabled={!editable && mode !== m}
          onClick={() => editable && onMode(m)}
        >
          <span className="mode-emoji">{MODE_INFO[m].emoji}</span>
          <b>{MODE_INFO[m].label}</b>
          <small>{MODE_INFO[m].desc}</small>
        </button>
      ))}
    </div>
  );
}

export function Lobby({ room, you, onStart, onMode }: Props) {
  const isHost = you === room.hostId;
  const ready = room.players.length === 2 && room.players.every((p) => p.connected);
  const host = room.players.find((p) => p.id === room.hostId);
  return (
    <section className="panel lobby">
      <h2>🎪 Phòng chờ</h2>
      {!ready && <InviteBox code={room.code} />}
      <ModePicker mode={room.mode} editable={isHost} onMode={onMode} />
      <Rules mode={room.mode} />
      {isHost ? (
        <button className="btn primary big" disabled={!ready} onClick={onStart}>
          {ready ? '🚀 Bắt đầu!' : 'Chờ đủ 2 người…'}
        </button>
      ) : (
        <p className="muted center">Chờ {host?.name ?? 'chủ phòng'} bấm bắt đầu… 🥁</p>
      )}
    </section>
  );
}
