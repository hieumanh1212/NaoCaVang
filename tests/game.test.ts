import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../server/src/game';
import { QUESTIONS } from '../server/src/questions';
import { speedPoints, teamChoice, versusGains } from '../server/src/scoring';
import { GAME, LIMITS, TOTAL_QUESTIONS, type Mode, type RoomView, type ServerMsg } from '../shared/protocol';

// rng = 0: Fisher–Yates biến [0,1,2,3] thành [1,2,3,0] → đáp án đúng (gốc ở vị trí 0) luôn nằm ở vị trí 3
const RIGHT = 3;
const WRONG = 0;
const OTHER_WRONG = 1;

function setup() {
  const inbox = new Map<string, ServerMsg[]>();
  const game = new Game('ABCD', {
    send: (id, msg) => {
      if (!inbox.has(id)) inbox.set(id, []);
      inbox.get(id)!.push(msg);
    },
  }, QUESTIONS, () => 0);
  const msgs = (id: string) => inbox.get(id) ?? [];
  const last = <T extends ServerMsg['t']>(id: string, t: T) =>
    [...msgs(id)].reverse().find((m) => m.t === t) as Extract<ServerMsg, { t: T }> | undefined;
  const room = (id = 'a'): RoomView => last(id, 'room')!.room;
  const player = (id: string) => room().players.find((p) => p.id === id)!;
  return { game, msgs, last, room, player };
}

/** 2 người a (chủ phòng), b — đã qua màn đếm ngược, đang ở câu 1 */
function playing(mode: Mode = 'versus') {
  const s = setup();
  s.game.join('a', 'An', '🐱', true);
  s.game.join('b', 'Bình', '🐶', false);
  s.game.handle('a', { t: 'mode', mode });
  s.game.handle('a', { t: 'start' });
  vi.advanceTimersByTime(GAME.introTime);
  const answer = (id: string, choice: number, double = false) => s.game.handle(id, { t: 'answer', choice, double });
  return { ...s, answer };
}

const nextQuestion = () => vi.advanceTimersByTime(GAME.revealTime);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('ngân hàng câu hỏi', () => {
  it('đủ câu cho mỗi cấp độ, mỗi câu 4 đáp án khác nhau', () => {
    for (const level of [1, 2, 3]) {
      expect(QUESTIONS.filter((q) => q.level === level).length).toBeGreaterThanOrEqual(GAME.perLevel * 3);
    }
    for (const q of QUESTIONS) expect(new Set(q.options).size, q.text).toBe(4);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    expect(new Set(QUESTIONS.map((q) => q.text)).size).toBe(QUESTIONS.length);
  });
});

describe('vào phòng & bắt đầu', () => {
  it('tối đa 2 người, cần đủ 2 người, chỉ chủ phòng bắt đầu / đổi chế độ', () => {
    const { game, room, last } = setup();
    game.join('a', 'An', '🐱', true);
    game.handle('a', { t: 'start' });
    expect(room().phase).toBe('lobby');
    game.join('b', 'Bình', '🐶', false);
    expect(game.join('c', 'Cường', '🐸', false)).toBe(false);
    expect(last('c', 'error')?.code).toBe('full');
    expect(room().mode).toBe('versus');
    game.handle('b', { t: 'mode', mode: 'coop' });
    expect(room().mode).toBe('versus');
    game.handle('a', { t: 'mode', mode: 'coop' });
    expect(room().mode).toBe('coop');
    game.handle('a', { t: 'mode', mode: 'hack' as Mode });
    expect(room().mode).toBe('coop');
    game.handle('b', { t: 'start' });
    expect(room().phase).toBe('lobby');
    game.handle('a', { t: 'start' });
    expect(room().phase).toBe('intro');
    vi.advanceTimersByTime(GAME.introTime);
    expect(room().question).toMatchObject({ index: 0, level: 1 });
  });

  it('không lộ đáp án đúng trước khi lật; đáp án được xáo trộn', () => {
    const { room } = playing();
    expect(room().reveal).toBeNull();
    expect(Object.keys(room().question!).sort()).toEqual(['index', 'level', 'options', 'points', 'text']);
    const q = QUESTIONS.find((x) => x.text === room().question!.text)!;
    expect(room().question!.options[RIGHT]).toBe(q.options[0]);
  });

  it('15 câu, độ khó tăng dần 5 câu mỗi cấp, không lặp câu, rồi kết thúc', () => {
    const { room } = playing();
    const seen: { level: number; text: string }[] = [];
    for (let i = 0; i < TOTAL_QUESTIONS; i++) {
      expect(room().question?.index).toBe(i);
      seen.push({ level: room().question!.level, text: room().question!.text });
      vi.advanceTimersByTime(GAME.questionTime + GAME.revealTime);
    }
    expect(seen.map((s) => s.level)).toEqual([1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3]);
    expect(new Set(seen.map((s) => s.text)).size).toBe(TOTAL_QUESTIONS);
    expect(room().phase).toBe('gameOver');
  });
});

describe('⚔️ Solo 1v1', () => {
  it('đúng thì mình +1, sai thì đối thủ +1', () => {
    const { answer, room, player } = playing();
    answer('a', RIGHT);
    answer('b', WRONG);
    expect(room().phase).toBe('reveal');
    expect(room().reveal?.gains).toEqual({ a: 2, b: 0 }); // a đúng +1, b sai → a thêm +1
    expect(player('a').score).toBe(2);
    expect(player('b').score).toBe(0);
  });

  it('cả hai cùng đúng / cùng sai thì mỗi người +1', () => {
    const { answer, player } = playing();
    answer('a', RIGHT);
    answer('b', RIGHT);
    expect([player('a').score, player('b').score]).toEqual([1, 1]);
    nextQuestion();
    answer('a', WRONG);
    answer('b', OTHER_WRONG);
    expect([player('a').score, player('b').score]).toEqual([2, 2]);
  });

  it('hết giờ không trả lời tính là sai → đối thủ +1', () => {
    const { answer, room, player } = playing();
    answer('a', WRONG);
    vi.advanceTimersByTime(GAME.questionTime);
    expect(room().reveal?.answers.b).toMatchObject({ choice: null, right: false });
    expect([player('a').score, player('b').score]).toEqual([1, 1]);
  });

  it('đã chốt thì không đổi được; không lộ đáp án của đối thủ khi chưa lật', () => {
    const { answer, room } = playing();
    answer('a', WRONG);
    answer('a', RIGHT);
    expect(room('a').myChoice).toBe(WRONG);
    expect(room('b').myChoice).toBeNull();
    expect(room('b').votes).toBeNull();
    expect(room('b').players.find((p) => p.id === 'a')?.answered).toBe(true);
  });

  it('Tất tay x2: đúng +2, sai thì đối thủ +2, chỉ 1 lần', () => {
    const { answer, room, player } = playing();
    answer('a', RIGHT, true);
    answer('b', WRONG, true);
    expect(room().reveal?.gains).toEqual({ a: 4, b: 0 });
    expect(player('a').doubleLeft).toBe(false);
    nextQuestion();
    answer('a', RIGHT, true); // hết lượt x2 → tính như thường
    expect(room('a').myDouble).toBe(false);
  });

  it('ghi lại thời gian trả lời để phân thắng thua khi bằng điểm', () => {
    const { answer, player } = playing();
    vi.advanceTimersByTime(2_000);
    answer('a', RIGHT);
    vi.advanceTimersByTime(3_000);
    answer('b', RIGHT);
    expect(player('a').timeMs).toBe(2_000);
    expect(player('b').timeMs).toBe(5_000);
  });
});

describe('🤝 Cùng phe', () => {
  it('thấy đồng đội đang chọn gì và đổi ý được', () => {
    const { answer, room } = playing('coop');
    answer('a', WRONG);
    expect(room('b').votes).toEqual({ a: WRONG, b: null });
    answer('a', OTHER_WRONG);
    expect(room('b').votes).toEqual({ a: OTHER_WRONG, b: null });
    expect(room().phase).toBe('question');
  });

  it('chọn trùng nhau thì chốt ngay, đúng thì đội được điểm theo độ khó + tốc độ', () => {
    const { answer, room } = playing('coop');
    vi.advanceTimersByTime(6_000);
    answer('a', RIGHT);
    answer('b', WRONG);
    expect(room().phase).toBe('question'); // chưa thống nhất
    answer('b', RIGHT);
    const r = room();
    expect(r.phase).toBe('reveal');
    expect(r.reveal?.team).toEqual({ choice: RIGHT, coin: false, gained: speedPoints(100, 6_000) });
    expect(r.team).toMatchObject({ score: speedPoints(100, 6_000), correct: 1, streak: 1 });
  });

  it('hết giờ mà chọn khác nhau thì tung đồng xu', () => {
    const { answer, room } = playing('coop');
    answer('a', RIGHT);
    answer('b', WRONG);
    vi.advanceTimersByTime(GAME.questionTime);
    expect(room().reveal?.team?.coin).toBe(true);
  });

  it('chọn trùng nhưng sai thì đội không được điểm', () => {
    const { answer, room } = playing('coop');
    answer('a', WRONG);
    answer('b', WRONG);
    expect(room().reveal?.team).toEqual({ choice: WRONG, coin: false, gained: 0 });
    expect(room().team?.score).toBe(0);
  });

  it('đồng đội mất kết nối thì một người tự chốt được', () => {
    const { game, answer, room } = playing('coop');
    game.disconnect('b');
    answer('a', RIGHT);
    expect(room().phase).toBe('reveal');
  });
});

describe('tính điểm (hàm thuần)', () => {
  const e = (id: string, choice: number | null, double = false) => ({
    id, answer: choice === null ? null : { choice, double, ms: 1000 },
  });

  it('versusGains', () => {
    expect(versusGains([e('a', 1), e('b', 2)], 1)).toEqual({ a: 2, b: 0 });
    expect(versusGains([e('a', null), e('b', 1, true)], 1)).toEqual({ a: 0, b: 3 });
  });

  it('teamChoice', () => {
    expect(teamChoice([e('a', 2), e('b', 2)], () => 0)).toEqual({ choice: 2, coin: false });
    expect(teamChoice([e('a', 2), e('b', null)], () => 0)).toEqual({ choice: 2, coin: false });
    expect(teamChoice([e('a', null), e('b', null)], () => 0)).toEqual({ choice: null, coin: false });
    expect(teamChoice([e('a', 1), e('b', 3)], () => 0.9)).toEqual({ choice: 3, coin: true });
  });

  it('speedPoints', () => {
    expect(speedPoints(100, 0)).toBe(150);
    expect(speedPoints(100, GAME.questionTime)).toBe(100);
    expect(speedPoints(300, GAME.questionTime / 2)).toBe(380);
  });
});

describe('khác', () => {
  it('ném emoji tới cả phòng, có giới hạn tốc độ, chặn emoji lạ', () => {
    const { game, msgs } = playing();
    const count = () => msgs('b').filter((m) => m.t === 'react').length;
    game.handle('a', { t: 'react', emoji: '😂' });
    game.handle('a', { t: 'react', emoji: '😂' }); // quá nhanh
    game.handle('a', { t: 'react', emoji: '<script>' });
    expect(count()).toBe(1);
    vi.advanceTimersByTime(LIMITS.reactCooldown);
    game.handle('a', { t: 'react', emoji: '🔥' });
    expect(count()).toBe(2);
  });

  it('rời hẳn giữa ván thì về phòng chờ', () => {
    const { game, room } = playing();
    game.disconnect('b');
    vi.advanceTimersByTime(LIMITS.reconnectGrace);
    expect(room().phase).toBe('lobby');
    expect(room().players).toHaveLength(1);
  });

  it('chơi lại từ màn kết thúc, điểm về 0', () => {
    const { game, answer, room } = playing('coop');
    answer('a', RIGHT);
    answer('b', RIGHT);
    vi.advanceTimersByTime((GAME.questionTime + GAME.revealTime) * TOTAL_QUESTIONS);
    expect(room().phase).toBe('gameOver');
    game.handle('a', { t: 'start' });
    expect(room().phase).toBe('intro');
    expect(room().team?.score).toBe(0);
    expect(room().players.every((p) => p.score === 0 && p.doubleLeft)).toBe(true);
  });
});
