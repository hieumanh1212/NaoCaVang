// Giao thức trao đổi giữa client và server (dùng chung cho cả 2 bên)

export type Phase = 'lobby' | 'intro' | 'question' | 'reveal' | 'gameOver';

export type Level = 1 | 2 | 3;

/** versus: Solo 1v1 (đúng +1, sai thì đối thủ +1) · coop: cùng phe, phải chọn trùng đáp án */
export type Mode = 'versus' | 'coop';

export const GAME = {
  /** Số câu mỗi cấp độ (dễ / vừa / khó) → tổng 15 câu */
  perLevel: 5,
  questionTime: 30_000,
  revealTime: 6_000,
  introTime: 3_500,
  /** Điểm gốc theo cấp độ (chế độ Cùng phe) */
  points: { 1: 100, 2: 200, 3: 300 } as Record<Level, number>,
  /** Trả lời ngay lập tức được thêm tối đa 50% điểm gốc */
  speedBonus: 0.5,
} as const;

export const TOTAL_QUESTIONS = GAME.perLevel * 3;

export const LIMITS = {
  nameLength: 20,
  maxPlayers: 2,
  reconnectGrace: 30_000,
  reactCooldown: 300,
} as const;

/** Emoji được phép "ném" vào màn hình */
export const REACTIONS = ['😂', '🤡', '😱', '🔥', '👏', '🐟', '💀', '🥲'] as const;

export interface PlayerView {
  id: string;
  name: string;
  avatar: string;
  score: number;
  connected: boolean;
  /** Đã chốt (Solo) / đã chọn (Cùng phe) đáp án câu hiện tại chưa */
  answered: boolean;
  correct: number;
  streak: number;
  bestStreak: number;
  /** Còn quyền "Tất tay x2" không (Solo) */
  doubleLeft: boolean;
  /** Tổng thời gian trả lời (ms) — dùng phân thắng thua khi bằng điểm ở chế độ Solo */
  timeMs: number;
}

/** Thành tích chung của đội (chế độ Cùng phe) */
export interface TeamView {
  score: number;
  correct: number;
  streak: number;
  bestStreak: number;
}

export interface QuestionView {
  /** Thứ tự câu, bắt đầu từ 0 */
  index: number;
  level: Level;
  text: string;
  options: string[];
  points: number;
}

export interface AnswerView {
  choice: number | null;
  double: boolean;
  right: boolean;
  /** Thời gian trả lời (ms), null nếu không trả lời */
  ms: number | null;
}

export interface TeamResult {
  choice: number | null;
  /** Hai người chọn khác nhau → tung đồng xu */
  coin: boolean;
  gained: number;
}

export interface RevealView {
  correct: number;
  answers: Record<string, AnswerView>;
  /** Điểm mỗi người nhận được ở câu này (Solo: gồm cả điểm do đối thủ trả lời sai) */
  gains: Record<string, number>;
  /** Kết quả của đội (chỉ chế độ Cùng phe) */
  team: TeamResult | null;
}

export interface RoomView {
  code: string;
  hostId: string | null;
  mode: Mode;
  players: PlayerView[];
  /** Chỉ chế độ Cùng phe */
  team: TeamView | null;
  phase: Phase;
  total: number;
  question: QuestionView | null;
  /** Đáp án của chính bạn ở câu hiện tại */
  myChoice: number | null;
  myDouble: boolean;
  /** Cùng phe: đồng đội đang chọn gì (thấy trực tiếp). Solo: null */
  votes: Record<string, number | null> | null;
  /** Chỉ có ở pha reveal */
  reveal: RevealView | null;
  /** Thời điểm (giờ server) kết thúc pha hiện tại, 0 nếu không có */
  endsAt: number;
  /** Giờ server lúc gửi, để client bù lệch đồng hồ */
  now: number;
}

export type ErrorCode = 'not_found' | 'full' | 'replaced';

export type ClientMsg =
  | { t: 'hello'; playerId: string; name: string; avatar: string; create: boolean }
  | { t: 'mode'; mode: Mode }
  | { t: 'start' }
  | { t: 'lobby' }
  /** Solo: chốt đáp án (không đổi được). Cùng phe: chọn / đổi lựa chọn */
  | { t: 'answer'; choice: number; double: boolean }
  | { t: 'react'; emoji: string }
  | { t: 'ping' };

export type ServerMsg =
  | { t: 'welcome'; you: string; room: RoomView }
  | { t: 'room'; room: RoomView }
  | { t: 'react'; from: string; emoji: string }
  | { t: 'notice'; text: string }
  | { t: 'error'; code: ErrorCode; message: string };

export const ROOM_CODE_RE = /^[A-Z0-9]{4,8}$/;
