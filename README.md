# 🐟 Não Cá Vàng – Đố vui tay đôi

Game đố vui 2 người chơi online trên trình duyệt. Mỗi ván 15 câu hỏi trắc nghiệm, mỗi câu 4 đáp án, 30 giây mỗi câu. Có 2 chế độ: **⚔️ Solo 1v1** và **🤝 Cùng phe**. Giao diện hài hước kiểu neo-brutalism: viền đậm, màu kẹo ngọt, chuyển động nảy tưng tưng.

- **Frontend:** React + Vite + TypeScript, host miễn phí trên **GitHub Pages**
- **Server realtime:** Cloudflare Workers + Durable Objects (WebSocket), dùng **gói Free**
- **Chi phí: 0đ**

## Luật chơi

Chung cho cả 2 chế độ: **15 câu**, độ khó tăng dần (5 câu 🍼 *Dễ ợt* → 5 câu 🤔 *Hơi căng* → 5 câu 🔥 *Siêu khó*), mỗi câu 30 giây. Đáp án được xáo trộn mỗi lần chơi, câu đã hỏi không lặp lại trong phòng cho tới khi hết câu. Chủ phòng chọn chế độ trong phòng chờ.

### ⚔️ Solo 1v1
- Hai người trả lời **cùng lúc**, bấm là chốt.
- ✅ Trả lời đúng: **mình +1 điểm**. ❌ Trả lời sai hoặc hết giờ: **đối thủ +1 điểm**.
- ⚡ Người trả lời đúng nhanh nhất mỗi câu được gắn tia sét. Bằng điểm thì ai có **tổng thời gian trả lời ít hơn** thắng.
- 🎰 **Tất tay x2**: mỗi người dùng được 1 lần mỗi ván. Đúng thì +2, sai thì đối thủ +2.

### 🤝 Cùng phe
- Hai người là **một đội**, nhìn thấy đồng đội đang chọn đáp án nào ngay lúc đó và đổi ý thoải mái.
- Khi cả hai **chọn trùng nhau** thì đội chốt đáp án luôn.
- 🪙 Hết giờ mà vẫn chọn khác nhau thì **tung đồng xu** chọn một trong hai đáp án.
- Đội trả lời đúng được **100 / 200 / 300 điểm** tùy độ khó, chốt càng nhanh càng được thưởng thêm (tới +50%).

Ngoài ra còn có ném emoji 😂🤡💀🔥 lên màn hình, lời bình hài hước sau mỗi câu, và danh hiệu cuối game cho từng người (Solo) hoặc cho cả đội (Cùng phe).

## Chạy trên máy

Cần **Node.js 20+**. Bấm đúp `start.bat`, hoặc:

```bash
npm install
npm run dev
```

Mở http://localhost:5174. Muốn thử 2 người trên một máy thì mở 2 tab.

```bash
npm test                 # unit test
npm run typecheck        # kiểm tra kiểu TypeScript
```

## Cấu trúc

```
ai-la-trieu-phu/
├── client/src/
│   ├── components/   Home, Lobby, Scoreboard, Intro (3-2-1), QuestionCard, GameOver, Reactions
│   └── lib/          kết nối WebSocket, state game, âm thanh, câu bình hài hước (quips.ts)
├── server/src/
│   ├── index.ts      Worker + Durable Object "Room"
│   ├── game.ts       luật chơi (thuần TypeScript, có test)
│   ├── scoring.ts    cách tính điểm 2 chế độ
│   └── questions.ts  ngân hàng câu hỏi ← thêm câu ở đây
├── shared/protocol.ts   giao thức + thông số game (số câu, thời gian, điểm)
└── tests/
```

## Đưa lên mạng (miễn phí)

Các bước giống dự án `noi-chu`:

1. **Server:** `cd server && npx wrangler deploy` → được địa chỉ `https://nao-ca-vang-server.<ten-ban>.workers.dev`.
2. **GitHub:** tạo repo Public, push code lên.
3. **GitHub Pages:** Settings → Pages → Source = **GitHub Actions**. Thêm biến `VITE_SERVER_URL` = `wss://nao-ca-vang-server.<ten-ban>.workers.dev` trong Settings → Secrets and variables → Actions → Variables, rồi chạy workflow *"Deploy client lên GitHub Pages"*.

## Tùy biến nhanh

| Muốn đổi | Sửa ở đâu |
|---|---|
| Thêm / sửa câu hỏi | `server/src/questions.ts`: đáp án **đúng đặt đầu tiên**, server tự xáo trộn. Chạy `npm test` để kiểm tra |
| Cách tính điểm Solo / Cùng phe | `server/src/scoring.ts` |
| Số câu, thời gian mỗi câu, điểm | `GAME` trong `shared/protocol.ts` |
| Câu bình hài hước, danh hiệu cuối game | `client/src/lib/quips.ts` |
| Emoji được ném | `REACTIONS` trong `shared/protocol.ts` |
| Màu sắc giao diện | biến CSS trong `:root` của `client/src/styles.css` |
