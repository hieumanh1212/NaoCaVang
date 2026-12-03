// Logic game Não Cá Vàng — thuần TypeScript, không phụ thuộc Cloudflare để dễ test.
import {
  GAME,
  LIMITS,
  REACTIONS,
  TOTAL_QUESTIONS,
  type AnswerView,
  type ClientMsg,
  type ErrorCode,
  type Level,
  type Mode,
  type Phase,
  type RevealView,
  type RoomView,
  type ServerMsg,
  type TeamView,
} from '../../shared/protocol';
import { QUESTIONS, type Question } from './questions';
import { hasConsensus, teamResult, toAnswerView, versusGains, type Answer, type Entry } from './scoring';

export { speedPoints } from './scoring';

export interface Transport {
  /** Gửi tin cho 1 người chơi (bỏ qua nếu đang mất kết nối) */
  send(playerId: string, msg: ServerMsg): void;
}

type Timer = ReturnType<typeof setTimeout>;

interface Player {
  id: string;
  name: string;
  avatar: string;
  score: number;
  connected: boolean;
  correct: number;
  streak: number;
  bestStreak: number;
  doubleLeft: boolean;
  timeMs: number;
  answer: Answer | null;
  leaveTimer: Timer | null;
  lastReact: number;
  msgWindowStart: number;
  msgCount: number;
}

/** Câu hỏi trong ván, đã xáo trộn đáp án */
interface Round {
  q: Question;
  options: string[];
  correct: number;
}

const MSG_PER_SECOND = 20;
const MODES: Mode[] = ['versus', 'coop'];

const cleanName = (raw: unknown) => String(raw ?? '').trim().slice(0, LIMITS.nameLength) || 'Người chơi';
const cleanAvatar = (raw: unknown) => Array.from(String(raw ?? '')).slice(0, 4).join('') || '🙂';
const newTeam = (): TeamView => ({ score: 0, correct: 0, streak: 0, bestStreak: 0 });

/** Cập nhật chuỗi đúng liên tiếp (dùng cho cả người chơi lẫn đội) */
function track(s: { correct: number; streak: number; bestStreak: number }, right: boolean) {
  if (!right) {
    s.streak = 0;
    return;
  }
  s.correct++;
  s.streak++;
  s.bestStreak = Math.max(s.bestStreak, s.streak);
}

export class Game {
  readonly code: string;
  private created = false;
  private hostId: string | null = null;
  private players = new Map<string, Player>();
  private mode: Mode = 'versus';
  private team: TeamView = newTeam();
  private phase: Phase = 'lobby';
  private deck: Round[] = [];
  private index = -1;
  private askedAt = 0;
  private endsAt = 0;
  private reveal: RevealView | null = null;
  private timer: Timer | null = null;
  /** Câu đã hỏi trong phòng — tránh lặp lại giữa các ván */
  private usedIds = new Set<number>();

  constructor(
    code: string,
    private transport: Transport,
    private bank: Question[] = QUESTIONS,
    private rng: () => number = Math.random,
  ) {
    this.code = code;
  }

  get isEmpty() {
    return this.players.size === 0;
  }

  // ───────────────────────── Kết nối ─────────────────────────

  /** Người chơi gửi 'hello'. Trả về false nếu bị từ chối. */
  join(id: string, rawName: string, rawAvatar: string, create: boolean): boolean {
    if (!this.admit(id, create)) return false;
    const name = cleanName(rawName);
    const avatar = cleanAvatar(rawAvatar);
    const existing = this.players.get(id);
    if (existing) this.reconnect(existing, name, avatar);
    else this.addPlayer(id, name, avatar);
    this.hostId ??= id;
    this.transport.send(id, { t: 'welcome', you: id, room: this.viewFor(id) });
    this.broadcastRoom();
    return true;
  }

  private admit(id: string, create: boolean): boolean {
    if (this.players.has(id)) return true;
    if (!this.created) {
      if (!create) return this.reject(id, 'not_found', 'Phòng không tồn tại hoặc đã đóng.');
      this.created = true;
    }
    if (this.players.size >= LIMITS.maxPlayers) return this.reject(id, 'full', 'Phòng đã đủ 2 người chơi.');
    return true;
  }

  private reject(id: string, code: ErrorCode, message: string): false {
    this.transport.send(id, { t: 'error', code, message });
    return false;
  }

  private reconnect(p: Player, name: string, avatar: string) {
    if (p.leaveTimer) clearTimeout(p.leaveTimer);
    p.leaveTimer = null;
    if (!p.connected) this.notifyOthers(p.id, `${name} đã quay lại 🙌`);
    p.connected = true;
    p.name = name;
    p.avatar = avatar;
  }

  private addPlayer(id: string, name: string, avatar: string) {
    this.players.set(id, {
      id, name, avatar, score: 0, connected: true, correct: 0, streak: 0, bestStreak: 0, doubleLeft: true,
      timeMs: 0, answer: null, leaveTimer: null, lastReact: 0, msgWindowStart: 0, msgCount: 0,
    });
    this.notifyOthers(id, `${name} đã vào phòng 👋`);
  }

  /** Socket đóng. Giữ chỗ một lúc để người chơi có thể kết nối lại. */
  disconnect(id: string) {
    const p = this.players.get(id);
    if (!p?.connected) return;
    p.connected = false;
    p.leaveTimer = setTimeout(() => this.remove(id), LIMITS.reconnectGrace);
    this.notifyOthers(id, `${p.name} mất kết nối…`);
    this.broadcastRoom();
    this.checkAllAnswered();
  }

  remove(id: string) {
    const p = this.players.get(id);
    if (!p) return;
    if (p.leaveTimer) clearTimeout(p.leaveTimer);
    this.players.delete(id);
    if (this.players.size === 0) {
      this.reset();
      return;
    }
    this.notifyOthers(id, `${p.name} đã rời phòng`);
    if (this.hostId === id) this.hostId = [...this.players.keys()][0];
    if (this.phase !== 'lobby' && this.phase !== 'gameOver') this.toLobby();
    this.broadcastRoom();
  }

  /** Hủy toàn bộ timer (khi Durable Object bị dọn dẹp) */
  dispose() {
    this.clearTimer();
    for (const p of this.players.values()) if (p.leaveTimer) clearTimeout(p.leaveTimer);
  }

  private reset() {
    this.dispose();
    this.created = false;
    this.hostId = null;
    this.mode = 'versus';
    this.usedIds.clear();
    this.toLobby();
  }

  // ───────────────────────── Tin nhắn ─────────────────────────

  handle(id: string, msg: ClientMsg) {
    const p = this.players.get(id);
    if (!p || !msg || typeof msg !== 'object') return;
    if (!this.allowMessage(p)) return;

    switch (msg.t) {
      case 'mode': return this.setMode(id, msg.mode);
      case 'start': return this.start(id);
      case 'lobby': return this.backToLobby(id);
      case 'answer': return this.answer(p, msg.choice, msg.double);
      case 'react': return this.react(p, msg.emoji);
      default: return;
    }
  }

  /** Chống spam: tối đa MSG_PER_SECOND tin/giây/người */
  private allowMessage(p: Player): boolean {
    const now = Date.now();
    if (now - p.msgWindowStart >= 1000) {
      p.msgWindowStart = now;
      p.msgCount = 0;
    }
    return ++p.msgCount <= MSG_PER_SECOND;
  }

  private setMode(id: string, mode: unknown) {
    if (id !== this.hostId || this.phase !== 'lobby' || !MODES.includes(mode as Mode)) return;
    this.mode = mode as Mode;
    this.broadcastRoom();
  }

  private get readyToPlay() {
    return this.players.size === LIMITS.maxPlayers && [...this.players.values()].every((p) => p.connected);
  }

  private start(id: string) {
    const canStart = this.phase === 'lobby' || this.phase === 'gameOver';
    if (id !== this.hostId || !canStart || !this.readyToPlay) return;
    for (const p of this.players.values()) this.resetPlayer(p);
    this.team = newTeam();
    this.deck = this.buildDeck();
    this.index = -1;
    this.reveal = null;
    this.phase = 'intro';
    this.schedule(GAME.introTime, () => this.ask(0));
    this.broadcastRoom();
  }

  private resetPlayer(p: Player) {
    p.score = 0;
    p.correct = 0;
    p.streak = 0;
    p.bestStreak = 0;
    p.doubleLeft = true;
    p.timeMs = 0;
    p.answer = null;
  }

  private backToLobby(id: string) {
    if (id !== this.hostId || this.phase !== 'gameOver') return;
    this.toLobby();
    this.broadcastRoom();
  }

  private react(p: Player, emoji: unknown) {
    const now = Date.now();
    if (!REACTIONS.includes(emoji as (typeof REACTIONS)[number])) return;
    if (now - p.lastReact < LIMITS.reactCooldown) return;
    p.lastReact = now;
    for (const id of this.players.keys()) this.transport.send(id, { t: 'react', from: p.id, emoji: emoji as string });
  }

  // ───────────────────────── Câu hỏi ─────────────────────────

  /** Chọn 5 câu mỗi cấp độ (ưu tiên câu chưa hỏi trong phòng), xáo trộn đáp án */
  private buildDeck(): Round[] {
    const levels: Level[] = [1, 2, 3];
    return levels.flatMap((level) => this.pick(level)).map((q) => this.shuffleOptions(q));
  }

  private pick(level: Level): Question[] {
    const all = this.bank.filter((q) => q.level === level);
    let fresh = all.filter((q) => !this.usedIds.has(q.id));
    if (fresh.length < GAME.perLevel) {
      // Hết câu mới → cho phép hỏi lại các câu cũ của cấp này
      for (const q of all) this.usedIds.delete(q.id);
      fresh = all;
    }
    const chosen = this.shuffle(fresh).slice(0, GAME.perLevel);
    for (const q of chosen) this.usedIds.add(q.id);
    return chosen;
  }

  private shuffleOptions(q: Question): Round {
    const order = this.shuffle([0, 1, 2, 3]);
    return { q, options: order.map((i) => q.options[i]), correct: order.indexOf(0) };
  }

  private shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  private ask(i: number) {
    this.index = i;
    this.reveal = null;
    for (const p of this.players.values()) p.answer = null;
    this.phase = 'question';
    this.askedAt = Date.now();
    this.schedule(GAME.questionTime, () => this.revealAnswer());
    this.broadcastRoom();
  }

  private answer(p: Player, choice: unknown, double: unknown) {
    const valid = typeof choice === 'number' && Number.isInteger(choice) && choice >= 0 && choice < 4;
    if (this.phase !== 'question' || !valid) return;
    if (this.mode === 'coop') this.vote(p, choice as number);
    else this.lockIn(p, choice as number, double === true);
  }

  /** Solo: chốt đáp án, không đổi được */
  private lockIn(p: Player, choice: number, double: boolean) {
    if (p.answer) return;
    const useDouble = double && p.doubleLeft;
    if (useDouble) p.doubleLeft = false;
    p.answer = { choice, double: useDouble, ms: Date.now() - this.askedAt };
    this.broadcastRoom();
    this.checkAllAnswered();
  }

  /** Cùng phe: chọn / đổi lựa chọn; đồng đội thấy ngay */
  private vote(p: Player, choice: number) {
    p.answer = { choice, double: false, ms: Date.now() - this.askedAt };
    this.broadcastRoom();
    this.checkAllAnswered();
  }

  private entries(onlineOnly = false): Entry[] {
    return [...this.players.values()]
      .filter((p) => !onlineOnly || p.connected)
      .map((p) => ({ id: p.id, answer: p.answer }));
  }

  /** Lật đáp án sớm: Solo khi mọi người đã chốt; Cùng phe khi cả đội chọn trùng nhau */
  private checkAllAnswered() {
    if (this.phase !== 'question') return;
    const online = this.entries(true);
    const done = this.mode === 'coop' ? hasConsensus(online) : online.length > 0 && online.every((e) => e.answer);
    if (done) this.revealAnswer();
  }

  private revealAnswer() {
    const round = this.deck[this.index];
    this.reveal = this.mode === 'coop' ? this.scoreCoop(round) : this.scoreVersus(round);
    this.phase = 'reveal';
    this.schedule(GAME.revealTime, () => this.next());
    this.broadcastRoom();
  }

  private answerViews(correct: number): Record<string, AnswerView> {
    return Object.fromEntries([...this.players.values()].map((p) => [p.id, toAnswerView(p.answer, correct)]));
  }

  private scoreVersus(round: Round): RevealView {
    const gains = versusGains(this.entries(), round.correct);
    for (const p of this.players.values()) {
      track(p, p.answer?.choice === round.correct);
      p.timeMs += p.answer?.ms ?? GAME.questionTime;
      p.score += gains[p.id] ?? 0;
    }
    return { correct: round.correct, answers: this.answerViews(round.correct), gains, team: null };
  }

  private scoreCoop(round: Round): RevealView {
    const team = teamResult(this.entries(), round.correct, GAME.points[round.q.level], this.rng);
    track(this.team, team.gained > 0);
    this.team.score += team.gained;
    const gains: Record<string, number> = {};
    for (const p of this.players.values()) {
      gains[p.id] = team.gained;
      track(p, p.answer?.choice === round.correct);
    }
    return { correct: round.correct, answers: this.answerViews(round.correct), gains, team };
  }

  private next() {
    if (this.index + 1 < this.deck.length) this.ask(this.index + 1);
    else this.finish();
  }

  private finish() {
    this.clearTimer();
    this.phase = 'gameOver';
    this.endsAt = 0;
    this.broadcastRoom();
  }

  private toLobby() {
    this.clearTimer();
    this.phase = 'lobby';
    this.deck = [];
    this.index = -1;
    this.reveal = null;
    this.endsAt = 0;
    for (const p of this.players.values()) p.answer = null;
  }

  private schedule(ms: number, fn: () => void) {
    this.clearTimer();
    this.endsAt = Date.now() + ms;
    this.timer = setTimeout(() => {
      this.timer = null;
      fn();
    }, ms);
  }

  private clearTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  // ───────────────────────── Gửi trạng thái ─────────────────────────

  private questionView(): RoomView['question'] {
    const round = this.deck[this.index];
    const asking = this.phase === 'question' || this.phase === 'reveal';
    if (!round || !asking) return null;
    const level = round.q.level;
    return { index: this.index, level, text: round.q.text, options: round.options, points: GAME.points[level] };
  }

  /** Cùng phe: lựa chọn hiện tại của cả đội (đồng đội nhìn thấy nhau) */
  private votesView(): RoomView['votes'] {
    if (this.mode !== 'coop') return null;
    return Object.fromEntries([...this.players.values()].map((p) => [p.id, p.answer?.choice ?? null]));
  }

  viewFor(id: string): RoomView {
    const mine = this.players.get(id)?.answer ?? null;
    return {
      code: this.code,
      hostId: this.hostId,
      mode: this.mode,
      players: [...this.players.values()].map((p) => ({
        id: p.id, name: p.name, avatar: p.avatar, score: p.score, connected: p.connected, answered: !!p.answer,
        correct: p.correct, streak: p.streak, bestStreak: p.bestStreak, doubleLeft: p.doubleLeft, timeMs: p.timeMs,
      })),
      team: this.mode === 'coop' ? { ...this.team } : null,
      phase: this.phase,
      total: TOTAL_QUESTIONS,
      question: this.questionView(),
      myChoice: mine?.choice ?? null,
      myDouble: mine?.double ?? false,
      votes: this.votesView(),
      reveal: this.reveal,
      endsAt: this.endsAt,
      now: Date.now(),
    };
  }

  private broadcastRoom() {
    for (const id of this.players.keys()) this.transport.send(id, { t: 'room', room: this.viewFor(id) });
  }

  private notifyOthers(exceptId: string, text: string) {
    for (const id of this.players.keys()) if (id !== exceptId) this.transport.send(id, { t: 'notice', text });
  }
}
