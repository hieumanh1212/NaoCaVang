// Câu bình luận hài hước

const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];

const RIGHT = [
  'Não to như quả dưa hấu! 🍉',
  'Đúng rồi, nhưng đừng có kiêu nha 😏',
  'Ủa giỏi vậy, có ai nhắc bài hả? 👀',
  'Chuẩn không cần chỉnh! ✨',
  'IQ đang tăng vùn vụt 📈',
  'Thầy cô tự hào lắm đó 🥹',
];

const WRONG = [
  'Sai rồi, nhưng sai rất tự tin 😎',
  'Não cá vàng chính hiệu 🐟',
  'Câu này khó mà… (thật ra không khó lắm) 🤭',
  'Thôi không sao, ai cũng có lúc đơ 🫠',
  'Sai một li, đi… một đáp án 🙃',
  'Tặng đối thủ 1 điểm, tốt bụng ghê 🎁',
];

const SLOW = [
  'Ngủ quên hả bạn ơi? 😴',
  'Đồng hồ chạy, còn bạn thì không 🐢',
  'Im lặng là vàng… nhưng điểm thì về tay đối thủ 🤐',
];

const DOUBLE_WIN = ['Tất tay thắng lớn! 🤑', 'Liều ăn nhiều! 🎰'];
const DOUBLE_LOSE = ['Tất tay… tất trắng, đối thủ cười to 💸', 'Liều ăn nhiều, ăn hành cũng nhiều 🧅'];

const TEAM_RIGHT = ['Tâm đầu ý hợp! 💞', 'Đồng đội số 1! 🤜🤛', 'Hai cái đầu vẫn hơn một 🧠🧠', 'Teamwork makes the dream work ✨'];
const TEAM_WRONG = ['Cả đội cùng… sai, đoàn kết ghê 🫶', 'Hai não cá vàng gặp nhau 🐟🐟', 'Không sao, thắng thua là chuyện nhỏ, sai là chuyện… hơi to 😅'];
const COIN_RIGHT = ['Đồng xu cứu cả đội! 🪙🙏', 'May mắn cũng là một loại thực lực 🍀'];
const COIN_WRONG = ['Không chịu nghe nhau, đồng xu phạt luôn 🪙😤', 'Cãi nhau làm gì để đồng xu quyết định 🙄'];

interface VersusInfo {
  right: boolean;
  answered: boolean;
  double: boolean;
}

export function versusQuip({ right, answered, double }: VersusInfo): string {
  if (!answered) return pick(SLOW);
  if (double) return pick(right ? DOUBLE_WIN : DOUBLE_LOSE);
  return pick(right ? RIGHT : WRONG);
}

export function teamQuip(right: boolean, coin: boolean): string {
  if (coin) return pick(right ? COIN_RIGHT : COIN_WRONG);
  return pick(right ? TEAM_RIGHT : TEAM_WRONG);
}

export const LEVEL_INFO = {
  1: { label: 'Dễ ợt', emoji: '🍼' },
  2: { label: 'Hơi căng', emoji: '🤔' },
  3: { label: 'Siêu khó', emoji: '🔥' },
} as const;

export const MODE_INFO = {
  versus: { label: 'Solo 1v1', emoji: '⚔️', desc: 'Đúng +1 điểm · sai thì đối thủ +1' },
  coop: { label: 'Cùng phe', emoji: '🤝', desc: 'Hai người một đội, phải chọn trùng đáp án' },
} as const;

/** Danh hiệu cuối game theo số câu đúng */
export function titleFor(correct: number, total: number): { title: string; emoji: string } {
  const r = correct / total;
  if (r === 1) return { title: 'Thánh Đố Toàn Năng', emoji: '👑' };
  if (r >= 0.8) return { title: 'Giáo Sư Biết Tuốt', emoji: '🧑‍🏫' };
  if (r >= 0.55) return { title: 'Mọt Sách Tập Sự', emoji: '🤓' };
  if (r >= 0.3) return { title: 'Học Sinh Cá Biệt', emoji: '🙈' };
  return { title: 'Não Cá Vàng Chính Hiệu', emoji: '🐟' };
}

/** Danh hiệu cho đội (chế độ Cùng phe) */
export function teamTitleFor(correct: number, total: number): { title: string; emoji: string } {
  const r = correct / total;
  if (r === 1) return { title: 'Bộ Đôi Huyền Thoại', emoji: '🏆' };
  if (r >= 0.8) return { title: 'Cặp Bài Trùng', emoji: '💎' };
  if (r >= 0.55) return { title: 'Đôi Bạn Cùng Tiến', emoji: '🚲' };
  if (r >= 0.3) return { title: 'Hai Lúa Lên Phố', emoji: '🌾' };
  return { title: 'Hội Não Cá Vàng', emoji: '🐟🐟' };
}
