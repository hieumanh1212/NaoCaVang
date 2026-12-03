import { useState } from 'react';
import { LIMITS, ROOM_CODE_RE, TOTAL_QUESTIONS } from '../../../shared/protocol';
import { AVATARS, newRoomCode, type Profile } from '../lib/identity';

interface Props {
  profile: Profile;
  invitedCode: string | null;
  onEnter: (profile: Profile, code: string, create: boolean) => void;
}

export function Home({ profile, invitedCode, onEnter }: Props) {
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [code, setCode] = useState(invitedCode ?? '');
  const [err, setErr] = useState('');

  const go = (create: boolean) => {
    const n = name.trim();
    if (!n) return setErr('Nhập tên đã nào, ai lại vô danh thế 🙈');
    const c = create ? newRoomCode() : code.trim().toUpperCase();
    if (!create && !ROOM_CODE_RE.test(c)) return setErr('Mã phòng không hợp lệ.');
    onEnter({ name: n, avatar }, c, create);
  };

  return (
    <div className="center-screen home">
      <div className="card home-card">
        <div className="logo-big wobble">🐟</div>
        <h1 className="title">Não Cá Vàng</h1>
        <p className="tagline">
          Đố vui tay đôi · {TOTAL_QUESTIONS} câu · 30 giây mỗi câu
          <br />
          <small>Ai nhớ lâu hơn 3 giây thì thắng 😜</small>
        </p>

        <div className="avatar-picker">
          {AVATARS.map((a) => (
            <button key={a} className={a === avatar ? 'active' : ''} onClick={() => setAvatar(a)} type="button">
              {a}
            </button>
          ))}
        </div>

        <input
          className="name-input"
          placeholder="Tên của bạn"
          value={name}
          maxLength={LIMITS.nameLength}
          onChange={(e) => { setName(e.target.value); setErr(''); }}
          onKeyDown={(e) => e.key === 'Enter' && go(!invitedCode)}
          autoFocus
        />

        {invitedCode ? (
          <>
            <button className="btn primary big" onClick={() => go(false)}>⚔️ Vào phòng {invitedCode}</button>
            <button className="btn link" onClick={() => go(true)}>hoặc tạo phòng mới</button>
          </>
        ) : (
          <>
            <button className="btn primary big" onClick={() => go(true)}>✨ Tạo phòng thách đấu</button>
            <div className="divider"><span>hoặc vào phòng bạn bè</span></div>
            <form className="join-row" onSubmit={(e) => { e.preventDefault(); go(false); }}>
              <input
                placeholder="Mã phòng"
                value={code}
                maxLength={8}
                onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(''); }}
              />
              <button className="btn" type="submit">Vào</button>
            </form>
          </>
        )}
        {err && <p className="error">{err}</p>}
      </div>
      <footer className="muted small">Làm cho vui, thua đừng giận nha ❤️</footer>
    </div>
  );
}
