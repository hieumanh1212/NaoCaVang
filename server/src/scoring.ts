// Tính điểm cho 2 chế độ chơi — hàm thuần, dễ test
import { GAME, type AnswerView, type TeamResult } from '../../shared/protocol';

/** Câu trả lời của 1 người (Solo: đã chốt · Cùng phe: lựa chọn hiện tại) */
export interface Answer {
  choice: number;
  double: boolean;
  ms: number;
}

export interface Entry {
  id: string;
  answer: Answer | null;
}

/** Điểm khi trả lời đúng ở chế độ Cùng phe: điểm gốc + thưởng tốc độ (làm tròn tới 10) */
export function speedPoints(base: number, ms: number): number {
  const left = Math.max(0, 1 - ms / GAME.questionTime);
  return Math.round((base * (1 + GAME.speedBonus * left)) / 10) * 10;
}

export function toAnswerView(a: Answer | null, correct: number): AnswerView {
  return { choice: a?.choice ?? null, double: !!a?.double, right: a?.choice === correct, ms: a?.ms ?? null };
}

/**
 * Solo 1v1: trả lời đúng → mình +1; sai hoặc không trả lời → đối thủ +1.
 * Tất tay x2 nhân đôi cả hai trường hợp. Trả về điểm mỗi người nhận được.
 */
export function versusGains(entries: Entry[], correct: number): Record<string, number> {
  const gains: Record<string, number> = Object.fromEntries(entries.map((e) => [e.id, 0]));
  for (const e of entries) {
    const mult = e.answer?.double ? 2 : 1;
    const target = e.answer?.choice === correct ? e.id : entries.find((o) => o.id !== e.id)?.id;
    if (target) gains[target] += mult;
  }
  return gains;
}

/**
 * Cùng phe: đáp án của đội.
 * Chọn trùng nhau (hoặc chỉ một người chọn) → lấy đáp án đó; khác nhau → tung đồng xu.
 */
export function teamChoice(entries: Entry[], rng: () => number): { choice: number | null; coin: boolean } {
  const picks = [...new Set(entries.flatMap((e) => (e.answer ? [e.answer.choice] : [])))];
  if (picks.length === 0) return { choice: null, coin: false };
  if (picks.length === 1) return { choice: picks[0], coin: false };
  return { choice: picks[Math.floor(rng() * picks.length)], coin: true };
}

/** Cả đội đã đồng thuận (mọi người đang online đều chọn cùng một đáp án) */
export function hasConsensus(entries: Entry[]): boolean {
  const first = entries[0]?.answer?.choice;
  return first !== undefined && entries.every((e) => e.answer?.choice === first);
}

/** Kết quả của đội cho 1 câu. Thời điểm chốt = lúc người chọn sau cùng chọn. */
export function teamResult(entries: Entry[], correct: number, base: number, rng: () => number): TeamResult {
  const { choice, coin } = teamChoice(entries, rng);
  if (choice !== correct) return { choice, coin, gained: 0 };
  const ms = Math.max(0, ...entries.map((e) => e.answer?.ms ?? GAME.questionTime));
  return { choice, coin, gained: speedPoints(base, ms) };
}
