import { SupportedLanguage } from "./types";

export interface TesterWidgetsTranslations {
  audio: {
    title_customer: string;
    title_tech: string;
    subtitle_suffix: string;
    btn_fail_customer: string;
    btn_fail_tech: string;
    btn_pass_customer: string;
    btn_pass_tech: string;
    output_label: string;
    refresh: string;
    output_default: string;
    output_fallback: string;
    input_label: string;
    input_default: string;
    c1_title: string;
    c1_desc: string;
    left_ear: string;
    both_ears: string;
    right_ear: string;
    playing_prefix: string;
    stop_tone: string;
    c2_title: string;
    c2_desc: string;
    ready: string;
    stop_sweep: string;
    start_sweep: string;
    c3_title: string;
    c3_desc: string;
    mic_level: string;
    mic_playing: string;
    mic_waiting: string;
    mic_req: string;
    mic_rec: string;
    mic_play_btn: string;
    mic_start: string;
    c4_title: string;
    c4_desc: string;
    sync_beep: string;
    sync_running: string;
    sync_idle: string;
    sync_stop: string;
    sync_start: string;
    matrix_title: string;
    matrix_pass_unit: string;
    matrix_fail_unit: string;
    matrix_hint: string;
    select_all_pass: string;
    reset_untested: string;
    checks: Record<string, { label: string; desc: string }>;
    notes_ph: string;
  };
  gamepad: {
    conn_status: string;
    disconnected: string;
    polling: string;
    connect_hid: string;
    reset: string;
    vibrating: string;
    test_rumble: string;
    guide_title: string;
    guide_desc: string;
    left_stick: string;
    right_stick: string;
    axis_x: string;
    axis_y: string;
    drift: string;
    trigger_title: string;
    left_trigger: string;
    right_trigger: string;
    released: string;
    value_label: string;
    full_press: string;
    matrix_title: string;
    tested_prefix: string;
    tested_unit: string;
    summary_title: string;
    summary_empty: string;
    summary_fail: string;
    summary_warn: string;
    summary_pass: string;
  };
  hw: {
    mouse_title_cust: string;
    kb_title_cust: string;
    mouse_desc_cust: string;
    kb_desc_cust: string;
    connect_mouse: string;
    connect_kb: string;
    reset_upper: string;
    processing: string;
    view_result: string;
    btn3: string;
    btn5: string;
    custom: string;
    sound_on: string;
    sound_off: string;
    assign_switch: string;
    assign_sb: string;
    assign_sf: string;
    cancel: string;
    side_hint: string;
    freq_title: string;
    reset_sm: string;
    total_clicks: string;
    dbl_clicks: string;
    drag_drops: string;
    fast_clicks: string;
    scroll_up: string;
    scroll_down: string;
    waiting_click: string;
    scroll_check: string;
    scroll_red_note: string;
    reverse_unit: string;
    keys_typed: string;
    kb_footer_cust: string;
    fn_label: string;
    fn_desc: string;
    ime_filtered: string;
    stats_title: string;
    keys_down: string;
    release_stuck: string;
    total_presses: string;
    last_key: string;
    est_hz: string;
    chatter_errors: string;
    typing_chart: string;
  };
}

const VI_WIDGETS: TesterWidgetsTranslations = {
  audio: {
    title_customer: "KIỂM TRA TAI NGHE & MICRO ONLINE",
    title_tech: "KIỂM ĐỊNH ÂM THANH & TAI NGHE",
    subtitle_suffix: "— Test L/R Stereo, dải tần 20Hz–20kHz, Micro & độ trễ Bluetooth",
    btn_fail_customer: "Phát Hiện Lỗi / Đặt Lịch Sửa",
    btn_fail_tech: "Ghi Nhận Lỗi (FAIL)",
    btn_pass_customer: "Tai Nghe & Mic Ổn Định",
    btn_pass_tech: "Đạt Chuẩn — Lưu Kết Quả",
    output_label: "Thiết bị phát (Tai nghe / Loa)",
    refresh: "Làm mới",
    output_default: "Mặc định của hệ thống",
    output_fallback: "Trình duyệt hiện dùng thiết bị mặc định của hệ điều hành nếu không hỗ trợ đổi đầu ra trực tiếp.",
    input_label: "Thiết bị thu âm (Micro)",
    input_default: "Mic mặc định của hệ thống",
    c1_title: "1. Đo Kênh Loa Trái / Phải (Stereo)",
    c1_desc: "Đeo tai nghe và bấm từng nút để kiểm tra màng loa 2 bên có phát rõ ràng và cân bằng âm lượng.",
    left_ear: "Tai Trái (L)",
    both_ears: "Cả Hai Tai",
    right_ear: "Tai Phải (R)",
    playing_prefix: "Đang phát tín hiệu",
    stop_tone: "Dừng phát",
    c2_title: "2. Quét Tần Số Kiểm Tra Rè Loa (Sweep)",
    c2_desc: "Quét từ 20Hz đến 20,000Hz hoặc bấm từng dải Bass / Mid / Treble để kiểm tra rè loa, rách màng driver.",
    ready: "Sẵn sàng",
    stop_sweep: "Dừng quét tần số",
    start_sweep: "Quét toàn dải 20Hz–20kHz (5s)",
    c3_title: "3. Thử Mic Thu Âm & Đàm Thoại",
    c3_desc: "Ghi âm 3 giây và phát lại trực tiếp để kiểm tra mic bị rè, nhỏ tiếng hoặc mất tín hiệu.",
    mic_level: "Âm lượng Mic",
    mic_playing: "Đang phát lại...",
    mic_waiting: "Chờ thu âm",
    mic_req: "Đang xin quyền Mic...",
    mic_rec: "Đang thu âm... Nói vào tai nghe (3s)",
    mic_play_btn: "Đang phát lại giọng nói...",
    mic_start: "Bắt đầu thử Mic (Nói & Nghe lại)",
    c4_title: "4. Kiểm Tra Độ Trễ Bluetooth (A/V Sync)",
    c4_desc: "Nhìn chấm sáng nháy và nghe tiếng bíp đồng bộ. Nếu tiếng phát ra chậm hơn lúc đèn nháy, tai nghe đang bị trễ Bluetooth.",
    sync_beep: "BÍP!",
    sync_running: "Đang phát nhịp mỗi 0.8s...",
    sync_idle: "Bấm để chạy nhịp kiểm tra",
    sync_stop: "Dừng test độ trễ",
    sync_start: "Bắt đầu test A/V Sync",
    matrix_title: "BẢNG KIỂM TRA CHI TIẾT TAI NGHE / AUDIO",
    matrix_pass_unit: "ĐẠT",
    matrix_fail_unit: "LỖI",
    matrix_hint: "Bấm từng ô để đánh dấu sau khi nghe thử: 1 lần = Đạt (xanh), 2 lần = Lỗi (đỏ), 3 lần = Chưa test.",
    select_all_pass: "Chọn tất cả đạt",
    reset_untested: "Đặt lại (Chưa test)",
    checks: {
      driver_left: { label: "Loa Trái (L) phát chuẩn", desc: "Âm lượng rõ, không mất tiếng" },
      driver_right: { label: "Loa Phải (R) phát chuẩn", desc: "Âm lượng rõ, không mất tiếng" },
      stereo_balance: { label: "Cân bằng 2 bên (Stereo)", desc: "Hai tai âm lượng đều nhau" },
      no_distortion: { label: "Không rè loa / Vỡ tiếng", desc: "Không rè ở dải Bass thấp hoặc Treble cao" },
      mic_clear: { label: "Micro thu âm rõ tiếng", desc: "Thu giọng rõ, không ù rè" },
      touch_controls: { label: "Cảm ứng / Nút bấm nhạy", desc: "Play/Pause, tăng giảm âm lượng, gạt mute" },
      anc_ambient: { label: "Chống ồn (ANC) / Xuyên âm", desc: "Chuyển chế độ hoạt động bình thường" },
      battery_charging: { label: "Pin & Chân sạc dock", desc: "Sạc vào điện ổn định, không sụt pin nhanh" },
    },
    notes_ph: "Ghi chú kỹ thuật âm thanh (Ví dụ: Đã vệ sinh màng loa tai Trái, âm thanh phát đều 2 bên, mic thu chuẩn)...",
  },
  gamepad: {
    conn_status: "TRẠNG THÁI KẾT NỐI",
    disconnected: "Chưa kết nối tay cầm",
    polling: "Tần Số Lấy Mẫu",
    connect_hid: "KẾT NỐI WEBHID",
    reset: "Làm Mới",
    vibrating: "Đang Rung...",
    test_rumble: "Test Rung",
    guide_title: "HƯỚNG DẪN KẾT NỐI TAY CẦM ĐỂ BẮT ĐẦU TEST",
    guide_desc: "Cắm tay cầm qua Cáp USB hoặc Bluetooth (Xbox, PS4/PS5 DualSense, Switch Pro, Flydigi, 8BitDo...), sau đó bấm bất kỳ 1 nút nào để trình duyệt nhận diện!",
    left_stick: "CẦN TRÁI (LEFT STICK / L3)",
    right_stick: "CẦN PHẢI (RIGHT STICK / R3)",
    axis_x: "Trục X",
    axis_y: "Trục Y",
    drift: "Độ Trôi Tâm",
    trigger_title: "HÀNH TRÌNH TRIGGER (LT / RT - L2 / R2)",
    left_trigger: "Trigger Trái (LT / L2)",
    right_trigger: "Trigger Phải (RT / R2)",
    released: "0.0 (Nhả)",
    value_label: "Giá trị:",
    full_press: "1.0 (Nhấn hết)",
    matrix_title: "BẢNG THEO DÕI NÚT BẤM (BUTTON MATRIX)",
    tested_prefix: "Đã test:",
    tested_unit: "nút",
    summary_title: "TỔNG QUAN CHẨN ĐOÁN TAY CẦM",
    summary_empty: "Chưa có dữ liệu đo kiểm. Hãy kết nối tay cầm và thao tác để hiển thị đánh giá.",
    summary_fail: "⚠️ Phát hiện lỗi trôi analog (Stick Drift) vượt ngưỡng an toàn (>12%). Khuyến nghị thay cụm analog mới hoặc nâng cấp Hall Effect.",
    summary_warn: "⚡ Cảnh báo: Analog hơi rơ nhẹ (6% - 12%). Nếu chơi FPS cần tâm chuẩn thì nên tăng Deadzone.",
    summary_pass: "✅ Tâm analog ổn định (<6% deadzone), các nút bấm và Trigger phản hồi tốt.",
  },
  hw: {
    mouse_title_cust: "Test Chuột Trực Tuyến",
    kb_title_cust: "Test Bàn Phím Trực Tuyến",
    mouse_desc_cust: "Kiểm tra click đúp, lỗi con lăn, nút hông và độ nhạy phím chuột",
    kb_desc_cust: "Kiểm tra liệt phím, kẹt phím (Key Chatter) và độ phản hồi bàn phím",
    connect_mouse: "🔌 KẾT NỐI CHUỘT (NHẬN DIỆN MODEL)",
    connect_kb: "🔌 KẾT NỐI BÀN PHÍM (NHẬN DIỆN MODEL)",
    reset_upper: "ĐẶT LẠI",
    processing: "ĐANG XỬ LÝ...",
    view_result: "XEM KẾT QUẢ",
    btn3: "3 Nút (Không Nút Hông)",
    btn5: "5 Nút (Có Back/Forward)",
    custom: "Tùy Chỉnh",
    sound_on: "Âm thanh: Bật",
    sound_off: "Âm thanh: Tắt",
    assign_switch: "Gán switch:",
    assign_sb: "+ Gán SB",
    assign_sf: "+ Gán SF",
    cancel: "Hủy",
    side_hint: "Nút hông có gán phím (Volume, Macro...)? Bấm để tự nhận diện!",
    freq_title: "Tần Suất & Bouncing",
    reset_sm: "Đặt lại",
    total_clicks: "Tổng Click",
    dbl_clicks: "Click Đúp (DBL)",
    drag_drops: "Tuột Kéo (DROP)",
    fast_clicks: "Nhịp Nhanh",
    scroll_up: "Cuộn Lên (Up)",
    scroll_down: "Cuộn Xuống (Down)",
    waiting_click: "Đang chờ click chuột...",
    scroll_check: "Kiểm Tra Con Cuộn",
    scroll_red_note: "MÀU ĐỎ = LỖI CUỘN NGƯỢC",
    reverse_unit: "đảo chiều",
    keys_typed: "Phím Đã Gõ",
    kb_footer_cust: "Gõ các phím trên bàn phím để kiểm tra độ phản hồi và nhận tín hiệu",
    fn_label: "💡 Phím Fn:",
    fn_desc: "Chip MCU bàn phím xử lý ngầm (đổi layer), không gửi mã quét qua USB.",
    ime_filtered: "⚡ Đã lọc nhiễu gõ tiếng Việt (UniKey/EVKey)",
    stats_title: "Thống Kê",
    keys_down: "Phím Đang Nhấn",
    release_stuck: "🧹 Nhả",
    total_presses: "Tổng Lượt Nhấn",
    last_key: "Phím Vừa Gõ",
    est_hz: "Tần Số Quét Ước Tính",
    chatter_errors: "Lỗi Chập Phím (Chatter)",
    typing_chart: "Biểu Đồ Tốc Độ Gõ",
  },
};

const EN_WIDGETS: TesterWidgetsTranslations = {
  audio: {
    title_customer: "ONLINE HEADSET & MICROPHONE TEST",
    title_tech: "AUDIO & HEADSET DIAGNOSTICS",
    subtitle_suffix: "— Test L/R Stereo, 20Hz–20kHz Sweep, Mic & Bluetooth Latency",
    btn_fail_customer: "Issue Found / Book Repair",
    btn_fail_tech: "Record Issue (FAIL)",
    btn_pass_customer: "Headset & Mic Healthy",
    btn_pass_tech: "Passed — Save Result",
    output_label: "Output Device (Headset / Speaker)",
    refresh: "Refresh",
    output_default: "System Default Output",
    output_fallback: "Browser uses OS default output if direct device switching is not supported.",
    input_label: "Input Device (Microphone)",
    input_default: "System Default Microphone",
    c1_title: "1. Left / Right Channel Balance (Stereo)",
    c1_desc: "Put on your headset and test each button to check clarity and L/R volume balance.",
    left_ear: "Left Ear (L)",
    both_ears: "Both Ears",
    right_ear: "Right Ear (R)",
    playing_prefix: "Playing tone:",
    stop_tone: "Stop",
    c2_title: "2. Frequency Sweep Distortion Test",
    c2_desc: "Sweep 20Hz–20,000Hz or test Bass / Mid / Treble bands to spot driver rattle or distortion.",
    ready: "Ready",
    stop_sweep: "Stop Sweep",
    start_sweep: "Run 20Hz–20kHz Sweep (5s)",
    c3_title: "3. Microphone Record & Loopback",
    c3_desc: "Record 3 seconds and play back immediately to check for static, low gain, or dead mic.",
    mic_level: "Mic Level",
    mic_playing: "Playing back...",
    mic_waiting: "Waiting to record",
    mic_req: "Requesting Mic permission...",
    mic_rec: "Recording... Speak now (3s)",
    mic_play_btn: "Playing back your voice...",
    mic_start: "Start Mic Test (Speak & Listen)",
    c4_title: "4. Bluetooth Latency Check (A/V Sync)",
    c4_desc: "Watch the pulsing dot and listen to the beep. If audio lags behind the flash, Bluetooth latency is present.",
    sync_beep: "BEEP!",
    sync_running: "Beeping every 0.8s...",
    sync_idle: "Click to start sync beat",
    sync_stop: "Stop Sync Test",
    sync_start: "Start A/V Sync Test",
    matrix_title: "DETAILED AUDIO / HEADSET CHECKLIST",
    matrix_pass_unit: "PASS",
    matrix_fail_unit: "FAIL",
    matrix_hint: "Click each card to mark: 1x = Pass (green), 2x = Issue (red), 3x = Untested.",
    select_all_pass: "Mark All Pass",
    reset_untested: "Reset (Untested)",
    checks: {
      driver_left: { label: "Left Driver (L) Clear", desc: "Consistent volume, no dropouts" },
      driver_right: { label: "Right Driver (R) Clear", desc: "Consistent volume, no dropouts" },
      stereo_balance: { label: "Stereo L/R Balance", desc: "Centered soundstage, even volume" },
      no_distortion: { label: "No Rattle / Distortion", desc: "Clean Bass & Treble without buzzing" },
      mic_clear: { label: "Clear Mic Pickup", desc: "Crisp voice without hum or static" },
      touch_controls: { label: "Touch / Buttons Responsive", desc: "Play/Pause, volume & mute toggle work" },
      anc_ambient: { label: "ANC / Transparency Mode", desc: "Switches modes cleanly" },
      battery_charging: { label: "Battery & Charging Dock", desc: "Charges steadily without rapid drain" },
    },
    notes_ph: "Audio notes (e.g. Left driver mesh cleaned, balanced L/R, mic clear)...",
  },
  gamepad: {
    conn_status: "CONNECTION STATUS",
    disconnected: "No controller connected",
    polling: "Polling Rate",
    connect_hid: "CONNECT WEBHID",
    reset: "Reset",
    vibrating: "Vibrating...",
    test_rumble: "Test Rumble",
    guide_title: "HOW TO CONNECT YOUR CONTROLLER TO START TESTING",
    guide_desc: "Connect via USB cable or Bluetooth (Xbox, PS4/PS5 DualSense, Switch Pro, Flydigi, 8BitDo...), then press any button on the controller so your browser detects it!",
    left_stick: "LEFT STICK (L3)",
    right_stick: "RIGHT STICK (R3)",
    axis_x: "X-Axis",
    axis_y: "Y-Axis",
    drift: "Center Drift",
    trigger_title: "TRIGGER TRAVEL (LT / RT - L2 / R2)",
    left_trigger: "Left Trigger (LT / L2)",
    right_trigger: "Right Trigger (RT / R2)",
    released: "0.0 (Idle)",
    value_label: "Value:",
    full_press: "1.0 (Full)",
    matrix_title: "BUTTON MATRIX",
    tested_prefix: "Tested:",
    tested_unit: "buttons",
    summary_title: "CONTROLLER DIAGNOSTIC SUMMARY",
    summary_empty: "No telemetry yet. Connect a controller and move sticks/buttons to view diagnostics.",
    summary_fail: "⚠️ Stick Drift detected above safe threshold (>12%). Recommend replacing analog module or upgrading to Hall Effect.",
    summary_warn: "⚡ Notice: Slight analog play (6% – 12%). Consider increasing in-game deadzone for FPS precision.",
    summary_pass: "✅ Analog center is stable (<6% deadzone), buttons and triggers respond cleanly.",
  },
  hw: {
    mouse_title_cust: "Online Mouse Tester",
    kb_title_cust: "Online Keyboard Tester",
    mouse_desc_cust: "Check double-clicking, scroll wheel jumps, side buttons & responsiveness",
    kb_desc_cust: "Check dead keys, key chatter & switch responsiveness",
    connect_mouse: "🔌 CONNECT MOUSE (DETECT MODEL)",
    connect_kb: "🔌 CONNECT KEYBOARD (DETECT MODEL)",
    reset_upper: "RESET",
    processing: "PROCESSING...",
    view_result: "VIEW RESULT",
    btn3: "3-Button (No Side)",
    btn5: "5-Button (Back/Fwd)",
    custom: "Custom",
    sound_on: "Sound: On",
    sound_off: "Sound: Off",
    assign_switch: "Assign switch:",
    assign_sb: "+ Bind SB",
    assign_sf: "+ Bind SF",
    cancel: "Clear",
    side_hint: "Side button mapped to a key (Volume, Macro...)? Press it to auto-detect!",
    freq_title: "Frequency & Bouncing",
    reset_sm: "Reset",
    total_clicks: "Total Clicks",
    dbl_clicks: "Double Click (DBL)",
    drag_drops: "Drag Drop (DROP)",
    fast_clicks: "Fast Clicks",
    scroll_up: "Scroll Up",
    scroll_down: "Scroll Down",
    waiting_click: "Waiting for mouse clicks...",
    scroll_check: "Scroll Wheel Check",
    scroll_red_note: "RED = REVERSE SCROLL JUMP",
    reverse_unit: "jumps",
    keys_typed: "Keys Pressed",
    kb_footer_cust: "Type any keys on your keyboard to test registration and latency",
    fn_label: "💡 Fn Key:",
    fn_desc: "Handled internally by keyboard MCU (layer switch), not sent over USB.",
    ime_filtered: "⚡ IME / UniKey interference filter active",
    stats_title: "Statistics",
    keys_down: "Active Keys",
    release_stuck: "🧹 Release",
    total_presses: "Total Presses",
    last_key: "Last Key",
    est_hz: "Est. Polling Rate",
    chatter_errors: "Chatter Errors",
    typing_chart: "Typing Speed Graph",
  },
};

const KO_WIDGETS: TesterWidgetsTranslations = {
  audio: {
    title_customer: "온라인 헤드셋 & 마이크 정밀 점검",
    title_tech: "오디오 & 헤드셋 기술 검수",
    subtitle_suffix: "— 좌/우 스테레오, 20Hz–20kHz 스윕, 마이크 & 블루투스 지연 테스트",
    btn_fail_customer: "불량 발견 / 수리 예약",
    btn_fail_tech: "불량 기록 (FAIL)",
    btn_pass_customer: "헤드셋 & 마이크 정상",
    btn_pass_tech: "정상 통과 — 결과 저장",
    output_label: "출력 장치 (헤드셋 / 스피커)",
    refresh: "새로고침",
    output_default: "시스템 기본 출력 장치",
    output_fallback: "직접 출력 전환을 지원하지 않는 브라우저에서는 OS 기본 장치를 사용합니다.",
    input_label: "입력 장치 (마이크)",
    input_default: "시스템 기본 마이크",
    c1_title: "1. 좌 / 우 스테레오 채널 테스트",
    c1_desc: "헤드셋을 착용하고 각 버튼을 눌러 양쪽 출력과 밸런스를 확인하세요.",
    left_ear: "왼쪽 (L)",
    both_ears: "양쪽 (Stereo)",
    right_ear: "오른쪽 (R)",
    playing_prefix: "재생 중:",
    stop_tone: "정지",
    c2_title: "2. 주파수 스윕 잡음 테스트",
    c2_desc: "20Hz~20kHz 스윕 또는 Bass/Mid/Treble 대역으로 스피커 찢어짐(잡음)을 확인하세요.",
    ready: "준비 완료",
    stop_sweep: "스윕 중지",
    start_sweep: "전대역 20Hz–20kHz 스윕 (5초)",
    c3_title: "3. 마이크 녹음 & 에코 테스트",
    c3_desc: "3초간 녹음 후 즉시 재생하여 마이크 잡음이나 입력 불량을 확인하세요.",
    mic_level: "마이크 입력 레벨",
    mic_playing: "재생 중...",
    mic_waiting: "녹음 대기",
    mic_req: "마이크 권한 요청 중...",
    mic_rec: "녹음 중... 말씀하세요 (3초)",
    mic_play_btn: "녹음된 음성 재생 중...",
    mic_start: "마이크 테스트 시작 (녹음 & 듣기)",
    c4_title: "4. 블루투스 지연 테스트 (A/V Sync)",
    c4_desc: "깜빡이는 점과 비프음의 싱크를 확인하세요. 소리가 늦게 들리면 지연이 있는 것입니다.",
    sync_beep: "삐!",
    sync_running: "0.8초 간격 재생 중...",
    sync_idle: "클릭하여 싱크 테스트 시작",
    sync_stop: "싱크 테스트 중지",
    sync_start: "A/V 싱크 테스트 시작",
    matrix_title: "헤드셋 / 오디오 상세 체크리스트",
    matrix_pass_unit: "정상",
    matrix_fail_unit: "불량",
    matrix_hint: "각 항목 클릭: 1회 = 정상(초록), 2회 = 불량(빨강), 3회 = 미측정.",
    select_all_pass: "모두 정상 선택",
    reset_untested: "초기화 (미측정)",
    checks: {
      driver_left: { label: "왼쪽 드라이버 (L) 정상", desc: "끊김 없이 선명한 음량" },
      driver_right: { label: "오른쪽 드라이버 (R) 정상", desc: "끊김 없이 선명한 음량" },
      stereo_balance: { label: "좌우 스테레오 밸런스", desc: "양쪽 음량이 균일함" },
      no_distortion: { label: "잡음 / 찢어짐 없음", desc: "저음(Bass)·고음(Treble) 모두 깔끔함" },
      mic_clear: { label: "마이크 수음 선명함", desc: "노이즈·웅얼거림 없이 또렷함" },
      touch_controls: { label: "터치 / 물리 버튼 정상", desc: "재생/정지, 볼륨, 음소거 작동" },
      anc_ambient: { label: "노이즈 캔슬링(ANC) / 주변음", desc: "모드 전환 정상 작동" },
      battery_charging: { label: "배터리 & 충전 단자", desc: "안정적 충전 및 급방전 없음" },
    },
    notes_ph: "오디오 점검 메모 (예: 왼쪽 망 클리닝 완료, 좌우 밸런스 및 마이크 정상)...",
  },
  gamepad: {
    conn_status: "연결 상태",
    disconnected: "연결된 컨트롤러 없음",
    polling: "폴링 레이트",
    connect_hid: "WEBHID 연결",
    reset: "새로고침",
    vibrating: "진동 중...",
    test_rumble: "진동 테스트",
    guide_title: "테스트를 시작하려면 컨트롤러를 연결하세요",
    guide_desc: "USB 케이블 또는 블루투스로 연결한 뒤(Xbox, PS4/PS5 DualSense, Switch Pro 등) 컨트롤러의 아무 버튼이나 한 번 누르면 인식됩니다!",
    left_stick: "왼쪽 스틱 (LEFT STICK / L3)",
    right_stick: "오른쪽 스틱 (RIGHT STICK / R3)",
    axis_x: "X축",
    axis_y: "Y축",
    drift: "중심 쏠림",
    trigger_title: "트리거 스트로크 (LT / RT - L2 / R2)",
    left_trigger: "왼쪽 트리거 (LT / L2)",
    right_trigger: "오른쪽 트리거 (RT / R2)",
    released: "0.0 (해제)",
    value_label: "측정값:",
    full_press: "1.0 (완전 입력)",
    matrix_title: "버튼 입력 매트릭스",
    tested_prefix: "테스트됨:",
    tested_unit: "개 버튼",
    summary_title: "컨트롤러 진단 요약",
    summary_empty: "측정 데이터가 없습니다. 컨트롤러를 연결하고 스틱/버튼을 움직여 주세요.",
    summary_fail: "⚠️ 안전 기준(>12%)을 초과한 스틱 쏠림(Drift)이 감지되었습니다. 아날로그 교체 또는 홀 이펙트 업그레이드를 권장합니다.",
    summary_warn: "⚡ 주의: 미세한 유격(6%~12%)이 있습니다. FPS 게임 시 데드존을 높여 사용하는 것을 권장합니다.",
    summary_pass: "✅ 아날로그 중심이 안정적이며(<6%) 모든 버튼과 트리거가 정상 작동합니다.",
  },
  hw: {
    mouse_title_cust: "온라인 마우스 테스트",
    kb_title_cust: "온라인 키보드 테스트",
    mouse_desc_cust: "더블 클릭, 휠 튕김, 사이드 버튼 및 클릭 응답성 점검",
    kb_desc_cust: "키 불량, 채터링(중복 입력) 및 키보드 반응 속도 점검",
    connect_mouse: "🔌 마우스 연결 (모델 자동 인식)",
    connect_kb: "🔌 키보드 연결 (모델 자동 인식)",
    reset_upper: "초기화",
    processing: "처리 중...",
    view_result: "결과 보기",
    btn3: "3버튼 (사이드 없음)",
    btn5: "5버튼 (앞/뒤 버튼)",
    custom: "사용자 지정",
    sound_on: "타건음: 켜짐",
    sound_off: "타건음: 꺼짐",
    assign_switch: "스위치 지정:",
    assign_sb: "+ SB 지정",
    assign_sf: "+ SF 지정",
    cancel: "취소",
    side_hint: "사이드 버튼에 키(볼륨, 매크로 등)가 매핑되어 있나요? 누르면 자동 인식됩니다!",
    freq_title: "입력 빈도 & 채터링 분석",
    reset_sm: "초기화",
    total_clicks: "총 클릭",
    dbl_clicks: "더블 클릭 (DBL)",
    drag_drops: "드래그 끊김 (DROP)",
    fast_clicks: "고속 연타",
    scroll_up: "위로 스크롤 (Up)",
    scroll_down: "아래로 스크롤 (Down)",
    waiting_click: "마우스 클릭을 기다리는 중...",
    scroll_check: "스크롤 휠 점검",
    scroll_red_note: "빨간색 = 역방향 휠 튕김 오류",
    reverse_unit: "회 역전",
    keys_typed: "입력된 키",
    kb_footer_cust: "키보드 키를 눌러 입력 인식과 반응 속도를 테스트하세요",
    fn_label: "💡 Fn 키:",
    fn_desc: "키보드 MCU 내부 레이어 전환용으로 USB 스캔코드를 전송하지 않습니다.",
    ime_filtered: "⚡ 입력기(IME) 간섭 필터 적용됨",
    stats_title: "통계",
    keys_down: "현재 누른 키",
    release_stuck: "🧹 해제",
    total_presses: "총 입력 수",
    last_key: "마지막 입력 키",
    est_hz: "추정 폴링 레이트",
    chatter_errors: "채터링 오류",
    typing_chart: "타건 속도 그래프",
  },
};

const JA_WIDGETS: TesterWidgetsTranslations = {
  audio: {
    title_customer: "オンライン ヘッドセット＆マイク診断",
    title_tech: "オーディオ・ヘッドセット検品",
    subtitle_suffix: "— L/Rステレオ・20Hz–20kHzスイープ・マイク・Bluetooth遅延測定",
    btn_fail_customer: "不具合あり / 修理予約",
    btn_fail_tech: "不具合記録 (FAIL)",
    btn_pass_customer: "ヘッドセット＆マイク正常",
    btn_pass_tech: "合格 — 結果を保存",
    output_label: "出力デバイス (ヘッドセット / スピーカー)",
    refresh: "更新",
    output_default: "システム既定の出力",
    output_fallback: "出力切替に非対応のブラウザではOS既定のデバイスが使用されます。",
    input_label: "入力デバイス (マイク)",
    input_default: "システム既定のマイク",
    c1_title: "1. 左右チャンネルバランス (Stereo)",
    c1_desc: "ヘッドセットを装着し、左右それぞれ明瞭かつ均等に鳴るか確認してください。",
    left_ear: "左 (L)",
    both_ears: "両耳",
    right_ear: "右 (R)",
    playing_prefix: "再生中:",
    stop_tone: "停止",
    c2_title: "2. 周波数スイープ音割れチェック",
    c2_desc: "20Hz〜20kHzスイープやBass/Mid/Trebleでビビリや音割れを確認します。",
    ready: "待機中",
    stop_sweep: "スイープ停止",
    start_sweep: "全帯域 20Hz–20kHz スイープ (5秒)",
    c3_title: "3. マイク録音＆ループバック確認",
    c3_desc: "3秒録音して自動再生し、ノイズ・音小さ・断線をチェックします。",
    mic_level: "マイク音量",
    mic_playing: "再生中...",
    mic_waiting: "録音待機",
    mic_req: "マイク許可を待機中...",
    mic_rec: "録音中... 話してください (3秒)",
    mic_play_btn: "録音音声を再生中...",
    mic_start: "マイクテスト開始 (録音＆再生)",
    c4_title: "4. Bluetooth遅延テスト (A/V Sync)",
    c4_desc: "点灯とビープ音のズレを確認します。音が遅れる場合はBluetooth遅延があります。",
    sync_beep: "ピッ!",
    sync_running: "0.8秒ごとに再生中...",
    sync_idle: "クリックして同期テスト開始",
    sync_stop: "テスト停止",
    sync_start: "A/V Sync テスト開始",
    matrix_title: "ヘッドセット / オーディオ詳細チェック表",
    matrix_pass_unit: "合格",
    matrix_fail_unit: "不良",
    matrix_hint: "クリックで切替: 1回=合格(緑), 2回=不良(赤), 3回=未テスト。",
    select_all_pass: "すべて合格にする",
    reset_untested: "リセット (未テスト)",
    checks: {
      driver_left: { label: "左ドライバー (L) 正常", desc: "音切れなくクリアに出力" },
      driver_right: { label: "右ドライバー (R) 正常", desc: "音切れなくクリアに出力" },
      stereo_balance: { label: "左右バランス (Stereo)", desc: "左右の音量が均一" },
      no_distortion: { label: "ビビリ・音割れなし", desc: "低音・高音とも歪みなし" },
      mic_clear: { label: "マイク集音クリア", desc: "雑音やハム音なし" },
      touch_controls: { label: "タッチ / ボタン反応", desc: "再生/停止・音量・ミュート正常" },
      anc_ambient: { label: "ANC / 外音取り込み", desc: "モード切替が正常" },
      battery_charging: { label: "バッテリー＆充電端子", desc: "安定充電・急激な減りなし" },
    },
    notes_ph: "オーディオメモ（例：左側メッシュ清掃済み、左右バランス・マイク正常）...",
  },
  gamepad: {
    conn_status: "接続状態",
    disconnected: "コントローラー未接続",
    polling: "ポーリングレート",
    connect_hid: "WEBHID 接続",
    reset: "リセット",
    vibrating: "振動中...",
    test_rumble: "振動テスト",
    guide_title: "コントローラーを接続してテストを開始",
    guide_desc: "USBケーブルまたはBluetoothで接続し（Xbox / PS4・PS5 DualSense / Switch Pro等）、任意のボタンを1つ押すとブラウザが認識します！",
    left_stick: "左スティック (LEFT STICK / L3)",
    right_stick: "右スティック (RIGHT STICK / R3)",
    axis_x: "X軸",
    axis_y: "Y軸",
    drift: "中心ズレ",
    trigger_title: "トリガーストローク (LT / RT - L2 / R2)",
    left_trigger: "左トリガー (LT / L2)",
    right_trigger: "右トリガー (RT / R2)",
    released: "0.0 (離)",
    value_label: "値:",
    full_press: "1.0 (全押)",
    matrix_title: "ボタン入力マトリクス",
    tested_prefix: "テスト済:",
    tested_unit: "ボタン",
    summary_title: "コントローラー診断サマリー",
    summary_empty: "データなし。コントローラーを接続して操作してください。",
    summary_fail: "⚠️ 安全基準(>12%)を超えるスティックドリフトを検出。スティック交換またはHall Effect換装を推奨します。",
    summary_warn: "⚡ 注意: 軽微な遊び(6%–12%)があります。FPSゲームではデッドゾーン調整を推奨します。",
    summary_pass: "✅ スティック中心は安定(<6%)、ボタン・トリガーとも良好です。",
  },
  hw: {
    mouse_title_cust: "オンラインマウステスト",
    kb_title_cust: "オンラインキーボードテスト",
    mouse_desc_cust: "チャタリング・ホイール逆転・サイドボタン・反応速度を診断",
    kb_desc_cust: "反応しないキー・チャタリング（二重入力）・応答性を診断",
    connect_mouse: "🔌 マウス接続 (モデル自動認識)",
    connect_kb: "🔌 キーボード接続 (モデル自動認識)",
    reset_upper: "リセット",
    processing: "処理中...",
    view_result: "結果を見る",
    btn3: "3ボタン (サイドなし)",
    btn5: "5ボタン (戻る/進む)",
    custom: "カスタム",
    sound_on: "打鍵音: オン",
    sound_off: "打鍵音: オフ",
    assign_switch: "割当:",
    assign_sb: "+ SB 割当",
    assign_sf: "+ SF 割当",
    cancel: "解除",
    side_hint: "サイドボタンにキー（音量・マクロ等）を割当済みの場合は押して自動認識！",
    freq_title: "クリック頻度＆バウンス",
    reset_sm: "リセット",
    total_clicks: "総クリック",
    dbl_clicks: "チャタリング (DBL)",
    drag_drops: "ドラッグ途切れ (DROP)",
    fast_clicks: "高速連打",
    scroll_up: "上スクロール (Up)",
    scroll_down: "下スクロール (Down)",
    waiting_click: "マウスクリック待機中...",
    scroll_check: "ホイールチェック",
    scroll_red_note: "赤 = 逆スクロール異常",
    reverse_unit: "回逆転",
    keys_typed: "入力キー",
    kb_footer_cust: "キーボードのキーを押して反応と信号を確認してください",
    fn_label: "💡 Fnキー:",
    fn_desc: "MCU内部でレイヤー切替処理されるためUSBへは送信されません。",
    ime_filtered: "⚡ IME干渉フィルタ有効",
    stats_title: "統計",
    keys_down: "押下中キー",
    release_stuck: "🧹 解除",
    total_presses: "総入力数",
    last_key: "直前のキー",
    est_hz: "推定ポーリングレート",
    chatter_errors: "チャタリング検出",
    typing_chart: "タイピング速度グラフ",
  },
};

const ZH_WIDGETS: TesterWidgetsTranslations = {
  audio: {
    title_customer: "在线耳机与麦克风检测",
    title_tech: "音频与耳机专业检测",
    subtitle_suffix: "— 左右声道、20Hz–20kHz 扫频、麦克风与蓝牙延迟测试",
    btn_fail_customer: "发现故障 / 预约维修",
    btn_fail_tech: "记录故障 (FAIL)",
    btn_pass_customer: "耳机与麦克风正常",
    btn_pass_tech: "检测合格 — 保存结果",
    output_label: "输出设备（耳机 / 音箱）",
    refresh: "刷新",
    output_default: "系统默认输出",
    output_fallback: "若浏览器不支持直接切换输出设备，将使用系统默认设备。",
    input_label: "输入设备（麦克风）",
    input_default: "系统默认麦克风",
    c1_title: "1. 左 / 右声道平衡测试 (Stereo)",
    c1_desc: "佩戴耳机并点击各个按钮，检查双耳声音是否清晰、音量是否均衡。",
    left_ear: "左耳 (L)",
    both_ears: "双耳",
    right_ear: "右耳 (R)",
    playing_prefix: "正在播放:",
    stop_tone: "停止播放",
    c2_title: "2. 频率扫描查破音 (Sweep)",
    c2_desc: "从 20Hz 扫描至 20,000Hz 或点击低/中/高频，检查单元是否破音杂音。",
    ready: "准备就绪",
    stop_sweep: "停止扫频",
    start_sweep: "全频段 20Hz–20kHz 扫频 (5秒)",
    c3_title: "3. 麦克风录音与回放测试",
    c3_desc: "录音 3 秒并自动回放，检查麦克风是否有电流声、声音过小或无声。",
    mic_level: "麦克风音量",
    mic_playing: "正在回放...",
    mic_waiting: "等待录音",
    mic_req: "正在请求麦克风权限...",
    mic_rec: "录音中... 请对着麦克风说话 (3秒)",
    mic_play_btn: "正在回放您的声音...",
    mic_start: "开始测试麦克风（说话并回听）",
    c4_title: "4. 蓝牙延迟测试 (A/V Sync)",
    c4_desc: "观察闪烁圆点并听同步提示音。若声音明显滞后于闪烁，说明存在蓝牙延迟。",
    sync_beep: "嘀!",
    sync_running: "每 0.8 秒同步提示中...",
    sync_idle: "点击运行同步节拍",
    sync_stop: "停止延迟测试",
    sync_start: "开始 A/V 同步测试",
    matrix_title: "耳机 / 音频详细检测清单",
    matrix_pass_unit: "合格",
    matrix_fail_unit: "故障",
    matrix_hint: "点击切换状态：1 次 = 合格（绿），2 次 = 故障（红），3 次 = 未测。",
    select_all_pass: "全部设为合格",
    reset_untested: "重置（未测）",
    checks: {
      driver_left: { label: "左单元 (L) 正常", desc: "音量稳定，无断音" },
      driver_right: { label: "右单元 (R) 正常", desc: "音量稳定，无断音" },
      stereo_balance: { label: "左右声道平衡", desc: "声场居中，双耳音量一致" },
      no_distortion: { label: "无破音 / 无杂音", desc: "低音与高音均纯净无颤音" },
      mic_clear: { label: "麦克风拾音清晰", desc: "人声清晰，无电流麦" },
      touch_controls: { label: "触控 / 按键灵敏", desc: "播放/暂停、音量与静音正常" },
      anc_ambient: { label: "降噪 (ANC) / 通透模式", desc: "模式切换正常工作" },
      battery_charging: { label: "电池与充电触点", desc: "充电稳定，无异常掉电" },
    },
    notes_ph: "音频备注（例如：已清洁左耳滤网，双耳声道平衡，麦克风清晰）...",
  },
  gamepad: {
    conn_status: "连接状态",
    disconnected: "未连接手柄",
    polling: "回报率",
    connect_hid: "连接 WEBHID",
    reset: "刷新",
    vibrating: "震动中...",
    test_rumble: "测试震动",
    guide_title: "连接手柄即可开始测试",
    guide_desc: "通过 USB 数据线或蓝牙连接手柄（Xbox、PS4/PS5 DualSense、Switch Pro 等），然后按下手柄任意按键即可自动识别！",
    left_stick: "左摇杆 (LEFT STICK / L3)",
    right_stick: "右摇杆 (RIGHT STICK / R3)",
    axis_x: "X 轴",
    axis_y: "Y 轴",
    drift: "中心漂移",
    trigger_title: "扳机行程 (LT / RT - L2 / R2)",
    left_trigger: "左扳机 (LT / L2)",
    right_trigger: "右扳机 (RT / R2)",
    released: "0.0 (松开)",
    value_label: "数值:",
    full_press: "1.0 (按满)",
    matrix_title: "按键矩阵检测",
    tested_prefix: "已测:",
    tested_unit: "个按键",
    summary_title: "手柄诊断总览",
    summary_empty: "暂无数据。请连接手柄并操作摇杆与按键。",
    summary_fail: "⚠️ 检测到摇杆漂移超过安全阈值 (>12%)，建议更换摇杆模块或升级霍尔摇杆。",
    summary_warn: "⚡ 提示：摇杆轻微虚位 (6%–12%)，游玩 FPS 建议适当调高游戏内死区。",
    summary_pass: "✅ 摇杆归中稳定 (<6% 死区)，按键与扳机响应正常。",
  },
  hw: {
    mouse_title_cust: "在线鼠标测试",
    kb_title_cust: "在线键盘测试",
    mouse_desc_cust: "检测微动双击、滚轮回滚、侧键与点击响应",
    kb_desc_cust: "检测按键失灵、连击 (Key Chatter) 与触发响应",
    connect_mouse: "🔌 连接鼠标（自动识别型号）",
    connect_kb: "🔌 连接键盘（自动识别型号）",
    reset_upper: "重置",
    processing: "处理中...",
    view_result: "查看结果",
    btn3: "3 键（无侧键）",
    btn5: "5 键（含前后侧键）",
    custom: "自定义",
    sound_on: "按键音：开",
    sound_off: "按键音：关",
    assign_switch: "绑定微动:",
    assign_sb: "+ 绑定 SB",
    assign_sf: "+ 绑定 SF",
    cancel: "取消",
    side_hint: "侧键绑定了快捷键（音量、宏等）？按下即可自动识别！",
    freq_title: "频率与防抖分析",
    reset_sm: "重置",
    total_clicks: "总点击",
    dbl_clicks: "双击 (DBL)",
    drag_drops: "拖拽断触 (DROP)",
    fast_clicks: "高速连点",
    scroll_up: "向上滚动 (Up)",
    scroll_down: "向下滚动 (Down)",
    waiting_click: "等待鼠标点击...",
    scroll_check: "滚轮检测",
    scroll_red_note: "红色 = 滚轮反向回滚故障",
    reverse_unit: "次反向",
    keys_typed: "已按按键",
    kb_footer_cust: "敲击键盘按键以检测触发与信号响应",
    fn_label: "💡 Fn 键:",
    fn_desc: "由键盘主控芯片内部切换层，不通过 USB 发送扫描码。",
    ime_filtered: "⚡ 已启用输入法干扰过滤",
    stats_title: "统计数据",
    keys_down: "当前按下",
    release_stuck: "🧹 释放",
    total_presses: "总按键次数",
    last_key: "最近按键",
    est_hz: "估算回报率",
    chatter_errors: "连击异常 (Chatter)",
    typing_chart: "打字速度图表",
  },
};

const WIDGETS_MAP: Record<SupportedLanguage, TesterWidgetsTranslations> = {
  vi: VI_WIDGETS,
  en: EN_WIDGETS,
  ko: KO_WIDGETS,
  ja: JA_WIDGETS,
  zh: ZH_WIDGETS,
};

export function getTesterWidgetsT(lang: SupportedLanguage): TesterWidgetsTranslations {
  return WIDGETS_MAP[lang] || VI_WIDGETS;
}
