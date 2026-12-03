// Ngân hàng câu hỏi. Mỗi câu: [câu hỏi, đáp án ĐÚNG, sai, sai, sai]
// → Đáp án đúng LUÔN đặt đầu tiên, server sẽ tự xáo trộn thứ tự khi chơi.
// Thêm câu thoải mái; mỗi cấp độ cần ít nhất 5 câu.
import type { Level } from '../../shared/protocol';

export interface Question {
  id: number;
  level: Level;
  text: string;
  /** options[0] là đáp án đúng */
  options: [string, string, string, string];
}

type Row = [string, string, string, string, string];

/** Cấp 1 — Dễ ợt */
const EASY: Row[] = [
  ['Con vật nào được mệnh danh là "chúa sơn lâm"?', 'Con hổ', 'Con mèo', 'Con voi', 'Con gấu'],
  ['Một tuần có bao nhiêu ngày?', '7', '5', '6', '8'],
  ['Thủ đô của Việt Nam là?', 'Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Huế'],
  ['Theo cách nói phổ biến, cầu vồng có bao nhiêu màu?', '7', '5', '6', '9'],
  ['Ở áp suất thường, nước đóng băng ở bao nhiêu độ C?', '0°C', '10°C', '-10°C', '100°C'],
  ['Con gì gáy "ò ó o" mỗi sáng?', 'Gà trống', 'Con vịt', 'Con ngỗng', 'Chim sẻ'],
  ['Trái Đất quay quanh thiên thể nào?', 'Mặt Trời', 'Mặt Trăng', 'Sao Hỏa', 'Sao Kim'],
  ['Loại quả nào nổi tiếng "thơm nức mũi", bị cấm mang lên nhiều khách sạn?', 'Sầu riêng', 'Quả mít', 'Quả xoài', 'Chôm chôm'],
  ['Bánh chưng truyền thống thường có hình gì?', 'Hình vuông', 'Hình tròn', 'Hình tam giác', 'Hình ngôi sao'],
  ['1 giờ bằng bao nhiêu phút?', '60', '100', '30', '90'],
  ['Tết Trung thu vào ngày nào âm lịch?', 'Rằm tháng 8', 'Mùng 1 tháng 1', 'Mùng 5 tháng 5', 'Rằm tháng 7'],
  ['Trộn màu xanh dương với màu vàng sẽ ra màu gì?', 'Xanh lá', 'Màu tím', 'Màu cam', 'Màu nâu'],
  ['Con vật nào có chiếc vòi dài?', 'Con voi', 'Hươu cao cổ', 'Tê giác', 'Hà mã'],
  ['Phở là món ăn nổi tiếng của nước nào?', 'Việt Nam', 'Thái Lan', 'Nhật Bản', 'Hàn Quốc'],
  ['Trong phim hoạt hình, con vật nào hay gặm cà rốt?', 'Con thỏ', 'Con mèo', 'Con chó', 'Con heo'],
  ['Người ta dùng gì để xem giờ?', 'Đồng hồ', 'Nhiệt kế', 'La bàn', 'Thước kẻ'],
  ['Biển nằm ở phía đông Việt Nam tên là gì?', 'Biển Đông', 'Biển Đỏ', 'Biển Đen', 'Biển Chết'],
  ['Số nào lớn nhất?', '1000', '999', '100', '909'],
  ['Con nhện có bao nhiêu chân?', '8', '6', '10', '4'],
  ['Ngày Quốc khánh Việt Nam là ngày nào?', '2/9', '30/4', '1/5', '1/6'],
  ['Không tính quân Joker, bộ bài tây có bao nhiêu lá?', '52', '54', '48', '50'],
  ['Đâu là một loại nhạc cụ?', 'Đàn bầu', 'Nồi cơm điện', 'Cái chổi', 'Bếp ga'],
  ['Con vật nào có thể đổi màu da để ngụy trang?', 'Tắc kè hoa', 'Con mèo', 'Con gà', 'Con chó'],
  ['Mặt Trời mọc ở hướng nào?', 'Hướng Đông', 'Hướng Tây', 'Hướng Nam', 'Hướng Bắc'],
  ['Một năm có bao nhiêu tháng?', '12', '10', '11', '13'],
  ['Ai là tác giả "Truyện Kiều"?', 'Nguyễn Du', 'Hồ Xuân Hương', 'Nguyễn Trãi', 'Tố Hữu'],
  ['Kim tự tháp Giza nổi tiếng nằm ở nước nào?', 'Ai Cập', 'Mexico', 'Ấn Độ', 'Hy Lạp'],
  ['Thành phần chiếm phần lớn khối lượng cơ thể người là?', 'Nước', 'Mỡ', 'Xương', 'Tóc'],
  ['Đâu là loài chim không biết bay?', 'Chim cánh cụt', 'Chim sẻ', 'Đại bàng', 'Bồ câu'],
  ['Trong bóng đá, mỗi đội có bao nhiêu cầu thủ trên sân?', '11', '10', '9', '12'],
  ['Con gà mái đẻ ra gì?', 'Trứng', 'Sữa', 'Mật ong', 'Tơ tằm'],
  ['Ngọn núi cao nhất thế giới là?', 'Everest', 'Phú Sĩ', 'K2', 'Kilimanjaro'],
  ['Dụng cụ nào dùng để cắt giấy?', 'Cái kéo', 'Cái thìa', 'Cái bát', 'Cái cốc'],
  ['Đỉnh núi cao nhất Việt Nam là?', 'Phan Xi Păng', 'Núi Bà Đen', 'Ngọc Linh', 'Tây Côn Lĩnh'],
  ['Hồ Gươm nằm ở thành phố nào?', 'Hà Nội', 'Huế', 'Đà Lạt', 'Hải Phòng'],
  ['Đâu KHÔNG phải là trái cây?', 'Cà rốt', 'Quả táo', 'Quả chuối', 'Quả cam'],
  ['Loài vật nào được gọi là "con tàu của sa mạc"?', 'Lạc đà', 'Con ngựa', 'Con voi', 'Đà điểu'],
  ['2 + 2 × 2 = ?', '6', '8', '4', '10'],
  ['Ông già Noel thường xuất hiện vào dịp nào?', 'Giáng sinh', 'Tết Nguyên đán', 'Trung thu', 'Halloween'],
  ['Trong truyện ngụ ngôn "Rùa và Thỏ", ai về đích trước?', 'Con rùa', 'Con thỏ', 'Về cùng lúc', 'Không ai về đích'],
];

/** Cấp 2 — Hơi căng */
const MEDIUM: Row[] = [
  ['Hành tinh nào lớn nhất Hệ Mặt Trời?', 'Sao Mộc', 'Sao Thổ', 'Trái Đất', 'Sao Hải Vương'],
  ['Đại dương lớn nhất thế giới là?', 'Thái Bình Dương', 'Đại Tây Dương', 'Ấn Độ Dương', 'Bắc Băng Dương'],
  ['Ai là tác giả bức tranh "Mona Lisa"?', 'Leonardo da Vinci', 'Pablo Picasso', 'Vincent van Gogh', 'Michelangelo'],
  ['Ký hiệu hóa học của vàng là?', 'Au', 'Ag', 'Fe', 'Cu'],
  ['Quốc gia nào có diện tích lớn nhất thế giới?', 'Nga', 'Canada', 'Trung Quốc', 'Mỹ'],
  ['Chiến dịch Điện Biên Phủ thắng lợi vào năm nào?', '1954', '1945', '1975', '1968'],
  ['Tổng ba góc trong một tam giác bằng bao nhiêu độ?', '180°', '360°', '90°', '270°'],
  ['Ai là người đầu tiên đặt chân lên Mặt Trăng?', 'Neil Armstrong', 'Yuri Gagarin', 'Buzz Aldrin', 'Phạm Tuân'],
  ['Thành phố nào được gọi là "thành phố ngàn hoa"?', 'Đà Lạt', 'Huế', 'Sa Pa', 'Nha Trang'],
  ['Tim người có bao nhiêu ngăn?', '4', '2', '3', '5'],
  ['Đơn vị đo cường độ dòng điện là?', 'Ampe', 'Vôn', 'Oát', 'Ôm'],
  ['Vịnh Hạ Long thuộc tỉnh nào?', 'Quảng Ninh', 'Hải Phòng', 'Ninh Bình', 'Thanh Hóa'],
  ['Ai là tác giả bài "Tiến quân ca"?', 'Văn Cao', 'Trịnh Công Sơn', 'Phạm Tuyên', 'Hoàng Vân'],
  ['Trong truyện "Tấm Cám", lần đầu tiên Tấm hóa thân thành gì?', 'Chim vàng anh', 'Cá bống', 'Cây xoan đào', 'Quả thị'],
  ['Kim loại nào ở thể lỏng ở nhiệt độ phòng?', 'Thủy ngân', 'Sắt', 'Nhôm', 'Chì'],
  ['Thế vận hội Olympic mùa hè tổ chức mấy năm một lần?', '4 năm', '2 năm', '3 năm', '5 năm'],
  ['Quốc gia nào có hình "chiếc ủng" trên bản đồ?', 'Ý', 'Tây Ban Nha', 'Hy Lạp', 'Bồ Đào Nha'],
  ['Loài động vật có vú nào thật sự biết bay?', 'Con dơi', 'Chim cánh cụt', 'Cá heo', 'Chuột chù'],
  ['Ánh sáng và âm thanh, cái nào đi nhanh hơn?', 'Ánh sáng', 'Âm thanh', 'Bằng nhau', 'Tùy thời tiết'],
  ['Số Pi (π) xấp xỉ bằng bao nhiêu?', '3,14', '2,71', '1,61', '3,41'],
  ['Ngôn ngữ nào có nhiều người nói như tiếng mẹ đẻ nhất thế giới?', 'Tiếng Trung (Quan thoại)', 'Tiếng Anh', 'Tiếng Tây Ban Nha', 'Tiếng Hindi'],
  ['Trong phim "Vua sư tử", chú sư tử con nhân vật chính tên là gì?', 'Simba', 'Nala', 'Mufasa', 'Scar'],
  ['Con vật nào có thể ngủ trong tư thế đứng?', 'Con ngựa', 'Con mèo', 'Con chó', 'Con heo'],
  ['"Dế Mèn phiêu lưu ký" là tác phẩm của ai?', 'Tô Hoài', 'Nam Cao', 'Kim Lân', 'Nguyễn Nhật Ánh'],
  ['Đang chạy thi, bạn vượt qua người đứng thứ 2. Giờ bạn đứng thứ mấy?', 'Thứ 2', 'Thứ 1', 'Thứ 3', 'Bét bảng'],
  ['Cơ quan nào lớn nhất trên cơ thể người?', 'Da', 'Gan', 'Phổi', 'Não'],
  ['Sushi là món ăn truyền thống của nước nào?', 'Nhật Bản', 'Hàn Quốc', 'Trung Quốc', 'Thái Lan'],
  ['Chiến dịch Hồ Chí Minh toàn thắng vào ngày nào?', '30/4/1975', '2/9/1945', '7/5/1954', '30/4/1976'],
  ['Loài cá nào có thể phồng người lên như quả bóng?', 'Cá nóc', 'Cá mập', 'Cá vàng', 'Cá chép'],
  ['Sao Hỏa còn được gọi là gì?', 'Hành tinh Đỏ', 'Hành tinh Xanh', 'Sao Hôm', 'Sao Mai'],
  ['Cơ thể người trưởng thành có bao nhiêu chiếc xương?', '206', '186', '226', '300'],
  ['Vị vua nào dời đô từ Hoa Lư ra Thăng Long?', 'Lý Thái Tổ', 'Lê Lợi', 'Đinh Tiên Hoàng', 'Trần Nhân Tông'],
  ['Cây xanh hấp thụ khí nào khi quang hợp?', 'CO₂', 'O₂', 'N₂', 'H₂'],
  ['Một con bạch tuộc có bao nhiêu trái tim?', '3', '1', '2', '8'],
  ['Năm 1876, Alexander Graham Bell được cấp bằng sáng chế cho phát minh nào?', 'Điện thoại', 'Bóng đèn', 'Radio', 'Tivi'],
  ['Châu lục nào lạnh nhất thế giới?', 'Châu Nam Cực', 'Châu Âu', 'Bắc Mỹ', 'Châu Á'],
  ['Tháng nào trong năm có ít ngày nhất?', 'Tháng 2', 'Tháng 4', 'Tháng 6', 'Tháng 11'],
  ['Năm 2011, món bánh mì Việt Nam được từ điển Oxford ghi nhận với tên gì?', 'Banh mi', 'Viet bread', 'Saigon sandwich', 'Pho bread'],
  ['Có bao nhiêu nốt nhạc cơ bản (Đô, Rê, Mi…)?', '7', '5', '8', '12'],
  ['Cái gì càng lấy đi càng to ra?', 'Cái hố', 'Quả bóng', 'Cục tẩy', 'Cái bánh'],
];

/** Cấp 3 — Siêu khó */
const HARD: Row[] = [
  ['Nguyên tố hóa học nào phổ biến nhất trong vũ trụ?', 'Hydro', 'Heli', 'Oxy', 'Cacbon'],
  ['Trước khi được đổi tên thành Thăng Long năm 1010, kinh thành có tên là gì?', 'Đại La', 'Hoa Lư', 'Cổ Loa', 'Phú Xuân'],
  ['Thủ đô của nước Úc là thành phố nào?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'],
  ['Ai là cha đẻ của thuyết tương đối?', 'Albert Einstein', 'Isaac Newton', 'Niels Bohr', 'Stephen Hawking'],
  ['Phạm Tuân, người Việt Nam đầu tiên bay vào vũ trụ, thực hiện chuyến bay năm nào?', '1980', '1975', '1985', '1990'],
  ['Hành tinh nào có một ngày dài hơn cả một năm của nó?', 'Sao Kim', 'Sao Thủy', 'Sao Hỏa', 'Sao Mộc'],
  ['Tính cả lãnh thổ hải ngoại, quốc gia nào có nhiều múi giờ nhất?', 'Pháp', 'Nga', 'Mỹ', 'Trung Quốc'],
  ['"Bình Ngô đại cáo" do ai soạn thảo?', 'Nguyễn Trãi', 'Lý Thường Kiệt', 'Trần Hưng Đạo', 'Lê Lợi'],
  ['Chiến thắng Bạch Đằng năm 938 do ai lãnh đạo?', 'Ngô Quyền', 'Trần Hưng Đạo', 'Lê Hoàn', 'Lý Thường Kiệt'],
  ['Tốc độ ánh sáng trong chân không xấp xỉ bao nhiêu?', '300.000 km/s', '30.000 km/s', '3.000 km/s', '3.000.000 km/s'],
  ['Chữ "D" trong DNA là viết tắt của từ nào?', 'Deoxyribo', 'Double', 'Dynamic', 'Di'],
  ['Hồ nước ngọt nào sâu nhất thế giới?', 'Hồ Baikal', 'Hồ Tanganyika', 'Hồ Victoria', 'Hồ Superior'],
  ['Cuốn từ điển Việt – Bồ – La (1651), cột mốc của chữ Quốc ngữ, do ai xuất bản?', 'Alexandre de Rhodes', 'Trương Vĩnh Ký', 'Francisco de Pina', 'Huỳnh Tịnh Của'],
  ['Số nào sau đây là số nguyên tố?', '97', '91', '87', '51'],
  ['Ngọn núi cao nhất châu Phi là?', 'Kilimanjaro', 'Núi Kenya', 'Núi Toubkal', 'Núi Stanley'],
  ['Vị vua cuối cùng của triều Nguyễn là ai?', 'Bảo Đại', 'Khải Định', 'Duy Tân', 'Hàm Nghi'],
  ['Ai là người phát biểu ba định luật chuyển động nổi tiếng?', 'Isaac Newton', 'Galileo Galilei', 'Johannes Kepler', 'Albert Einstein'],
  ['Đơn vị tiền tệ của Thái Lan là gì?', 'Baht', 'Ringgit', 'Kip', 'Riel'],
  ['Quốc gia nào có nhiều kim tự tháp nhất thế giới?', 'Sudan', 'Ai Cập', 'Mexico', 'Peru'],
  ['Cơ quan nào trong cơ thể tiết ra insulin?', 'Tuyến tụy', 'Gan', 'Thận', 'Dạ dày'],
  ['Trong cờ vua, quân nào chỉ được đi theo đường chéo?', 'Quân Tượng', 'Quân Xe', 'Quân Mã', 'Quân Hậu'],
  ['Cây cầu nào ở Đà Nẵng có thể phun lửa và phun nước?', 'Cầu Rồng', 'Cầu Sông Hàn', 'Cầu Trần Thị Lý', 'Cầu Thuận Phước'],
  ['Tính đến năm 2025, hành tinh nào có nhiều vệ tinh tự nhiên được xác nhận nhất?', 'Sao Thổ', 'Sao Mộc', 'Sao Thiên Vương', 'Sao Hải Vương'],
  ['Thành phố nào đăng cai Thế vận hội mùa hè 2024?', 'Paris', 'Tokyo', 'Los Angeles', 'London'],
  ['Tiểu thuyết "Số đỏ" là của nhà văn nào?', 'Vũ Trọng Phụng', 'Nam Cao', 'Ngô Tất Tố', 'Nguyễn Công Hoan'],
  ['"Năm ánh sáng" là đơn vị dùng để đo gì?', 'Khoảng cách', 'Thời gian', 'Tốc độ', 'Độ sáng'],
  ['Kim cương được cấu tạo từ nguyên tố nào?', 'Cacbon', 'Silic', 'Canxi', 'Nhôm'],
  ['Trong các nước sau, nước nào KHÔNG giáp biển?', 'Lào', 'Campuchia', 'Thái Lan', 'Myanmar'],
  ['Nữ anh hùng nào lãnh đạo cuộc khởi nghĩa năm 248 chống quân Ngô?', 'Bà Triệu', 'Trưng Trắc', 'Bùi Thị Xuân', 'Lê Chân'],
  ['Loài vật nào có thể ngủ tới khoảng 20 giờ mỗi ngày?', 'Gấu koala', 'Hươu cao cổ', 'Con ngựa', 'Cá heo'],
  ['Facebook ra đời vào năm nào?', '2004', '2000', '2008', '2010'],
  ['Chùa Một Cột (Hà Nội) được xây dựng dưới triều vua nào?', 'Lý Thái Tông', 'Lý Thái Tổ', 'Trần Thái Tông', 'Lê Thánh Tông'],
  ['Ai công bố bảng tuần hoàn các nguyên tố hóa học năm 1869?', 'Dmitri Mendeleev', 'Antoine Lavoisier', 'Marie Curie', 'John Dalton'],
  ['Kênh đào Suez nối Địa Trung Hải với vùng biển nào?', 'Biển Đỏ', 'Biển Đen', 'Biển Bắc', 'Biển Caspi'],
  ['Ngôn ngữ lập trình nào được đặt tên theo một nhóm hài kịch Anh và hay gắn với hình con rắn?', 'Python', 'Java', 'Ruby', 'Go'],
  ['Một ngày trên Sao Mộc dài khoảng bao lâu?', 'Khoảng 10 giờ', 'Khoảng 24 giờ', 'Khoảng 3 ngày', 'Khoảng 1 tháng'],
  ['Bức tranh "Đêm đầy sao" là tác phẩm của họa sĩ nào?', 'Vincent van Gogh', 'Claude Monet', 'Pablo Picasso', 'Salvador Dalí'],
  ['Từ năm 2023, quốc gia nào đông dân nhất thế giới?', 'Ấn Độ', 'Trung Quốc', 'Mỹ', 'Indonesia'],
  ['Đồng bằng sông Cửu Long được bồi đắp chủ yếu bởi sông nào?', 'Sông Mê Kông', 'Sông Hồng', 'Sông Đồng Nai', 'Sông Mã'],
  ['Bạn có 3 quả táo, bạn lấy đi 2 quả. Vậy BẠN có bao nhiêu quả táo?', '2', '1', '3', '0'],
];

const build = (rows: Row[], level: Level, start: number): Question[] =>
  rows.map(([text, ...options], i) => ({ id: start + i, level, text, options: options as Question['options'] }));

export const QUESTIONS: Question[] = [
  ...build(EASY, 1, 1000),
  ...build(MEDIUM, 2, 2000),
  ...build(HARD, 3, 3000),
];
