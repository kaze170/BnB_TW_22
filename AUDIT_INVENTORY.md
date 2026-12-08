# 盤點報告：缺失・疑慮・硬編碼（2026-12-03）

> **零、總覽（三軸全列 × 三重交叉驗證狀態，第四十六輪完成 2026-12-03）**
> 圖例：✅＝三重驗證成立｜⚠＝已記錄待證（語意/實機）｜🔒＝安全停用（有意）｜🛠＝已修（本報告在案）｜❌＝缺陷（現為0）

### A. 缺失總列（18 項：6 功能＋2 語意＋7 驗證/實機＋3 治理；覆蓋率驗為滿不計）
| # | 項 | 狀態 | 三重證據 |
| :--- | :--- | :--- | :--- |
| A1 | `C→S117` 遊戲階段腳本事件——**架構界定收（第三十七輪 ✅，非現行缺口）**：發送面 fire-forget＋本地效果自派（CMapActionObjState 動作執行器）、遊戲分派40 opcode 直接接收面**無物件屬性同步 case**、跨客戶端一致性由已同步觸發道（移動／118→S→C181 trap／119→S→C149·155 兔子／S→C125 時鐘——我方全實作）決定性導出；原服117 處理不可考→維持忽略＝安全；實作＝需原服契約＋實機的未來功能；**第三十八輪補證：listener 副通道＝10 元件族全枚舉、全檔零117 處理（雙通道閉）**——殘餘僅非決定性腳本特例（理論、無實機不可驗） | ✅ | catalog note × `packet-router.test` 釘 × CA 分派 sub_4F672F 全枚舉 × CMapActionObjState::sub_51F5CD 全文（CA 第274849行）× listener 註册链（CA 第235993行／第235486行／第238692行）× 四同步道實作核 |
| A2 | `C→S36` 密碼變更停用（回「尚未開放」） | 🔒 | catalog CONFLICTS36 × `security-observations` 釘 × S→C59 builder |
| A3 | `C→S104` GM 彈窗命令停用 | 🔒 | spec :695/:2573 × catalog × e2e |
| A4 | `C→S337` 處分停用（含商城稽核） | 🔒 | spec :804/:2455/:2468 × CONFLICTS337 × 測試 |
| A5 | `C→S21` 管理聊天指令停用（僅房主天梯存活） | 🔒 | CONFLICTS21 × README 指令表 × e2e `/ladder` |
| A6 | knownDisagreement **開放語意 0 ✅**（第三十四輪13→8→第三十五輪8→5→**第三十六輪5→0：C36 不可考界定、C104＝BangPok/Trick/Lechery/Etc 四列類別定案、S242 階外0/1忽略、S244/245 u8值丟棄值域無關**）——**本軸閉環**；停用4/fail-closed3 面維持（開放∩重疊＝0） | ✅ | catalog 全列 × 分類掃描 × 各批次記錄（spec:935 同步） |
| A7 | subcommand 觀察未決 **0/140 ✅**（第十七輪30→九批累收→**第三十三輪 S137×1 環標記定案→0**：140 表內殘詞僅 S126/127「等待確認」＝交易狀態名既載不計） | ✅ | catalog `subcommands` × 語意掃 × 與 A6 同源 |
| A8 | spec §1.3 PE 雜湊：**呼叫路徑＋自檢閉環＋四常數實算全部已驗**；`CFxApp[224]`＝write-only——**第四十三輪 dig 定性＝惰性殘留**（寫者 sub_5A47A8 存 RAM 總和基線即入自檢、58 處全域掃零讀者） | ✅（[224] 已定性） | 四路閉合（C→S6 啟動一次性／C→S14 即時500ms／slack 本地驗無網路／`[208]`→NewPatcher 強更）＋**四常數 CA.exe 本体重現 `sub_5CF7E1` 全 MATCH**：`0x3A05FCB7`/`0x573479B4`/`0x84D8653C`/`0x1F00D138`＋[224] dig（寫者 CA 第392075行、58 處 dword_92AAEC 全掃零讀者、+896 無兄弟） |
| A9 | **strict 模式**實機相容 | ⚠ | 二.#2 × README/spec 警語 × 第四十五輪靜態收窄（四建構一次性發送、毫秒級重連、無同連重入建構） |
| A10 | **C→S10** 4-byte 索引選頻真實發送 | ✅ | 第四十五輪靜態定案：唯三建構＝[str]/[]、動態 opcode10＝0、set-opcode10＝0——真機不發 idx；idx 分支＝防禦死碼、選頻觸發形態歸 A14 一次抓包 |
| A11 | **短格式 value**＝UID vs key 實機 | ✅ | 第四十五輪定案＋落修：短形 value＝UID（sub_5D8A3F 寫 offset95＝S→C4 第4 u32 槽、404689 對位）——同 IP 離場連續性准入（60s 寬限、跨 IP 拒）、hint 走帳戶記錄；新測4例 |
| A12 | **S→C135** 發送條件 | ✅ | 第四十五輪落修：觸發＝每 session 首個 C→S111 [] 載入握手（initSentSessions 一次性）＋短108 防禦保留；原服全員 barrier 不可考（遊戲服二進位不在工作區） × spec :1347 條件記錄 |
| A13 | **S→C108** 短負載來源 | ✅ | 第四十五輪定案：唯一108 發送者 sub_4E8DC1 固定9B（快取閘）——短形發送者不存在、我方 <9B＝防禦死碼；真徑＝C→S111 [] × spec :2608 分流記錄 |
| A14 | 整體**真實客戶端相容性未驗證** | ⚠ | README/spec 首頁警語 × 212 測試僅模擬 × 各批「實機」標記 |
| A15 | 鎖定表觀測端點（原「admin 零暴露」） | ✅ | `GET /api/lockouts`（world `lockoutSnapshot` 三表：login/register/handoff 追蹤數＋鎖定位址）× admin-routes 測試 × README 第5行同位加註（第二十三輪落碼） |
| A16 | 聊天指令審計未完（C21 其餘指令）（第二十三輪完成） | ✅ | lobby slash switch 全列＝**23 停用**（發資產/控局/廣播族，註「until a real authorization model」）＋**20 啟用**：18 個全 `session.sendPacket` 自發（event/quest/macrocfg/shopflags/restrict/servertime/goldflag/zzangmode/chatline/chatkey/whisperline/guildonly/dynres/flag123/vmprobe/help/searchid/pm）＋2 個房主閘（ladder/laddercancel）；全數過 `primaryAccount` 前置閘 × security/e2e 釘 |
| A17 | `C→S3` exists oracle／`C→S27` 無閘（第二十三輪已修） | ✅ | case3＝login-role 閘＋註冊預算（鎖中回 generic status2、零 DB 讀）、case27 徽章分支＝primaryAccount 閘 × security-observations 釘 × CA 兩呼叫點 login 對話框族 |
| A18 | 獨立 `:3850` 商城埠直連入場停用（`C→S38` 無可驗證交接→fail-closed；遊戲內 `316/318` 直通為唯一支援路徑；真實客戶端 flag=0 路徑相容性受影響） | 🔒 | README 第19行 × spec 第958/1377/2636行 × shop-social 第308行＋e2e 第5598行 現行碼（第二十二輪補列） |
| — | *（覆蓋率驗為滿，非缺失）* C→S **187/187**、S→C **245/245** | ✅ | 雙向掃描 × 參數化建包修正 × 測試/規格 |

### B. 疑慮總列（18 項：11 設計權衡＋3 已解＋4 已記錄警訊；另分歧54 在案）
| # | 項 | 狀態 | 三重證據 |
| :--- | :--- | :--- | :--- |
| B1 | NAT 鎖定 DoS（共享出口可互鎖） | ⚠ | 三.#1 × 鍊碼無 allowlist × 測試固行為 |
| B2 | scrypt `N=8192` 低於 OWASP | ⚠ | 三.#4 × README:24/spec:172 選型理由 × password-storage 測試 |
| B3 | 錯誤表 `fail-open@1024` | ⚠ | 三.#5 × world-state 常數 × mapped-IP 測試 |
| B4 | 重入不重驗 token（同連線） | ⚠ | 三.#6 × auth-handler:778 reentry 分支（本輪 OK）× 設計文件 |
| B5 | compat verify **不消耗、不過期**（consume 僅 strict） | ⚠ | 三.#7 × `world-state:385` vs `strict:13 consumeStrict`（本輪 OK）× strict 測試 |
| B6 | `remoteAddress` 缺失→共享 loopback key | ✅ | 三.#8 × `server.ts:78`（第四十五輪行中性修＝`unknown-${sessionId}` 每 session 唯一鍵）× claim 測試全綠 |
| B7 | 測試 denial 探針固定300/600ms | ⚠ | 三.#10 × 測試字面（本輪 OK）× 目前全綠 |
| B8 | UDP relay 自報 UID／位址+slot 啟發式 | ⚠ | README/`udp-claim-auth` × A12 fail-closed × decomp 0x5EC374 |
| B9 | Admin HTTP 無認證＋寬鬆 CORS | ⚠ | README 警語 × `BNB_ADMIN_PORT` 預設停用 × index.ts 啟動警告 |
| B10 | `key_str`＝混淆非加密 | ⚠ | README/spec 警語 × cipher.ts 實作 × 傳輸層事實 |
| B11–B13 | 已解：CPU-DoS（登入鎖定）、空密碼建帳（拒絕）、shop C31 測試 | ✅ | 二記錄 × 測試 × 批次定案 |
| B14 | `C→S31` 死碼（全 .text 無呼叫點） | ✅ | catalog「死碼」× 31 批 recon × login 閘測試 |
| B15 | knownDisagreement **54**（C2S43＋S2C11）＝面向分類**非互斥**：開放語意面 **0**（第三十六輪5→**0、本軸閉環**）、安全停用 **4**、保守 fail-closed **3**（開放面歸零→重疊0）→ ∪＝**7**、餘**史述47**（7＋47＝54 ✓） | ✅ | catalog 全列 54 筆逐項重分類 × 重疊集驗算 × 批次記錄；**修正**：舊「34/41 史述」兩式矛盾且非合法分割 |
| B16 | 程式面體質：`as any`0（src）／**catch18**（17 try/catch＋1 promise `.catch`）全良性有意／warn3 皆有意 | ✅ | 第三輪全檔重掃×逐站抽讀（server/router/db/admin/dashboard/simulator）×210 全綠 |
| B17 | 限速/鎖定常數集中具名、fail-open 已測 | ✅ | world-state:182-192 × README:8 × 測試 |
| B18 | 掉落決定性演算法與客戶端本地生成**一致性未證→機制面已證分歧**（第二十五輪）：我方＝逐格 `Math.imul` Knuth 雜湊表；CA 實證131 建包時物型＝**CRT `rand()%100`＋100 項權重表**（`sub_585FF0`，雙建包器呼叫）——不同算法族；`srand`×10 全為 time 基（`timeGetTime`/`_time64`/`TickCount`）、已查面無封包種子链；我方無 CRT LCG；**顯示面已追（第三十九輪）＝掉落顯示6道：5 服驅（S→C171 死亡散落/投擲、kill-relay、S→C170 獎金幣、S→C181坐騎掉落）＋1 本地（軟磚破壞＝唯一分歧面：我方 Knuth 靜默入表、客戶端 CRT rand 自顯、其131 報告我方 parse-only 不錄）**——修徑＝軟磚掉落服廣播對齊（需實機驗客戶端雙顯行為）→ 歸 A9–A14 | ⚠ | 三.#13 × README:74/spec:932 聲明（機制歸屬 CA 無支撐）× 廣域編碼掃（hex/dec/rngSeed 五式）零命中 × CA 第233035/233149行 × 掉落6道實作核（detonateBombsImmediate 靜默、case132/134→171、bonus→170、mount→181、case131 parse-only） |

### C. 硬編碼總列（19 項：7 協定鎖定＋4 刻意固定＋5 可調未開 env＋3 可疑/資料；缺陷0）
| # | 項 | 狀態 | 三重證據 |
| :--- | :--- | :--- | :--- |
| C1 | keyStr seeds `0x11223344/0x44332211/0xAABBCCDD` | ✅ | 四.A × cipher.ts（本輪 OK）× catalog evidence |
| C2 | PE CRC 常數 `PE_CRC_*`（config TW_CONSTANTS） | ✅ | 四.A × config.ts × spec §1.3 表 |
| C3 | 預設埠 `3838-3841/3850`（CA 原生，`BNB_*` 可覆寫） | ✅ | 四.A × config.ts（本輪 env=14）× README 表 |
| C4 | `bind0.0.0.0`／`publicIp127.0.0.1` 預設（env 可覆） | ✅ | 四.A × config.ts × 部署文件 |
| C5 | XOR scramble `0x96ca5395/0x5a/0xa569/0x71b18589`（僅 packet-io） | ✅ | 四.A × 掃描單檔（本輪 OK）× decomp |
| C6 | 網格 `40px/13×15=195/42B/(x-32,y-14,64,28)` | ✅ | 四.A × game-handler 證明注釋（本輪 OK）× sub_50A46F |
| C7 | 反編譯位址（`sub_*`/`0x00*`）引用性質 | ✅ | 四.A × 全量地址/函式名掃（前輪：0 缺）× banner 區間 |
| C8 | `LEGACY_PASSWORD_PREFIX = "BnB_TW_V22_Salt:"`（不可改） | ✅ | 四.B × database.ts（本輪 OK）× 升級測試 |
| C9 | 舊格式偵測 `^[0-9a-f]{64}$` | ✅ | 四.B × database.ts × 互斥判定測試 |
| C10 | loopback 三式（`canClaimUdpUid` A12 語意） | ✅ | 四.B × world-state × udp-claim 測試 |
| C11 | `"channel_handoff"` 建帳密碼（僅 db 測試路徑） | ✅ | 四.B × database.ts × db 測試 |
| C12 | `SCRYPT_N/R/P=8192/8/1`（可調未開 env） | ✅ | 四.C × README:24/spec:172（本輪修正位）× 測試 |
| C13 | `HANDOFF_*/LOGIN_*` 10/60s/60s | ✅ | 四.C × world-state:182-192 × README:8/spec:835/838（本輪修正位） |
| C14 | fail-open 上限1024 | ✅ | 四.C × code × mapped-IP 測試 |
| C15 | verify 格式邊界（n冪/r≤16/p≤4/salt32/hash64） | ✅ | 四.C × code 註解 × password 測試 |
| C16 | 現有 `BNB_*` env＝**14** 項 | ✅ | 四.C × 掃 config（本輪 OK）× README 列表 |
| C17 | 預設密碼——**裁量結案（第四十三輪 ✅）**：使用者裁量「reject」→ opcode4＋registerNewAccount 空密碼**一律改拒**（status2、不建帳——與 auto-create 對齊、硬編碼預設移除） | ✅ | 四.D × auth-handler case4 拒絕閘（第1036行）＋ database 第590行 `!password` 閘 × password-storage 等數改寫釘 × spec §2.5 同步 |
| C18 | 遊戲權威時序 inline：trapped/suff **4500**、respawn **2500**、shield **5000/3000/2500**、fuse **2700×4**→具名 `DEFAULT_CUSTOM_FUSE_MS`、timebomb 防彈跳 **150**→具名 `TIMEBOMB_PASS_THROTTLE_MS`（本批整頓、值零變更） | ✅ | 四.D × 全檔掃 × 具名常數落地（world-state:197/199＋game-handler import）× 全綠 |
| C19 | 測試專用字面（203.0.113.x 文件 IP、300/600ms、dashboard grant 預填、simulate-match loopback） | ✅ | 四.D × 測試掃（本輪 OK）× 隔離性質 |

**總計：缺失18（❌缺陷0）｜疑慮18＋分歧54 在案｜硬編碼19（❌缺陷0）**

分支 `arena/aa97382c-bnb-tw-22`，全部批次**未提交**（提交須明示）；工作樹 37 項（29 modified＋8 untracked；第8個＝`REAL_DEVICE_VALIDATION.md` 第四十二輪產出）。
方法：三軸證據 × decomp/CA.exe 實算 × 測試釘三重交叉；第三輪重掃＝覆蓋 187/245、分歧 54、subcommand 第三輪22（標記過窄）→ 第十七輪全列實算 **30/140**、`as any`0（src）、catch18 全良性、warn3、env14、bare-2700=0、公網 IP 空、B18 decomp 常數零、337＝`return true`（shop-social:2025）、admin 鎖表零暴露；第四輪＝內容級引用複核（62 引用／36 唯一逐條語意審、無鍵簡寫錨全補驗、5 錨修正＋2 語意澄清）；第五輪＝結構完整性＋頭條數字新鮮重掃（章節/列號連續、catch18/env14/warn3/TODO0/exit1/test25 全吻合、section七 catch10→18 殘留修正）；第六輪＝分項計數核對（runner 每檔權威207 全對、login/observations 批次計數加註現值、status33＝26M+7U 與總覽/untracked 清單全合）；第七輪＝內部交叉引用完整性（21 種 N.#M/字母子節全對靶、KD43+11 實算、spec13 處重現、缺失5 誤指改正 C17）；第八輪＝無鍵簡寫引用100%補完（23 現行錨全實讀、3 錯位改正）；第九輪＝C軸映射/§9樹/catalog evidence/抽樣A·B 全驗；第十輪＝四.C 文件化位置/節引用/總數線索 全驗；第十一輪＝C18 時序列/A10·B1-B4·B11-13 證據/CA decomp 錨 全驗；第十二輪＝四.A/B 表位置欄/四.D 殘項 全驗（row2 埠列誤1修）；第十三輪＝section二/五/六 全驗（22.5 隔離實跑）；第十四輪＝section三/一 抽核＋CA 互證（spec 檢核清單漏修1改）；第十五輪＝多位置修復完整性掃（4 殘留位址改）；第十六輪＝section一 其餘前批修復面補掃；第十七輪＝subcommand 未決全列實算（22→30 改正）；第十八輪＝spec 章六/七 opcode 集 ↔ catalog 全對比；第十九輪＝子碼集/UDP 集交叉核；第二十輪＝env 面/生成器輸出面核；第二十一輪＝CA 宣稱實算＋§5.2 分層核（零報告缺陷、VA 欄開放觀察）。第二十二輪＝四類全盤點（缺失/疑慮/硬編碼/未實作）三重交叉：A 軸補列漏項 1（`:3850` 商城直連停用，17→18）。第二十三輪＝可排修項落碼：A15 觀測端點＋A17 雙閘（3 號 role/預算、27 處徽章 primaryAccount）＋3 測試（207→210）、catalog serverCases 錨平移再生、auth 行錨 +15 修位（1017→1032）。同輪 A16 聊天指令審計完成（23 停用＋18 自發＋2 房主閘、零資產面）。第二十四輪＝C298×2 語意定案（A7 30→28）＋C72×3 進展記錄；第四度沙箱再供給事故復原（fetch+reset 7bce6a5+npm ci）。第二十五輪＝B18 機制面突破（131 物型＝CRT rand 表查、與我方逐格雜湊不同族；srand 全 time 基）＋game-handler 註解改證實措辭。第二十六輪＝A7 推進：C117 subop0/2（suffix 改寫）＋S149 type4×2（兔子/元件分派鏈定案）定案、C117 四子碼與 stage-clear8 進展記錄（接收器梯階全映射、+52 switch 待溯源）。第二十七輪＝A7 三收（C100 n5 對話框流程、S243 信箱版面負面定案、S137 n2 值域{0,1}）＋兩進展（C146 n3 零呼叫點、S137 n0 u32 參數链）；C100 測試釘「未專門處理」→「無專屬分支」同步升級。第二十八輪＝S107×4 全收（我方面可達性實證：case90 無 gameMode 閘＋越界安全回退；值域{0,1}、bits1-3 恆0）＋room-handler case90 註解同步去「unverified」。第二十九輪＝C72×3 反彙編定案（objdump：sub_4B9956 實回 eax＝帳號索引——單帳號0/雙帳號對話框選取/取消-1 跳過；首 u8 非子碼）——首次使用 CA.exe 原binary＋objdump 突破 decomp 殘影。第三十輪＝C146×1 死碼定案（objdump 全binary 掃描直接呼叫點＝0、對照 sub_4A40D3＝4 驗證有效）＋S149 +52 破案（vtable slot13＝0x50D332 thunk→sub_4F6C84 轉發子動作+44、基類 no-op；子類覆寫體待讀）。第三十一輪＝S149×8 協定面閉環（接收端全路徑7函零發包驗證＋prop4/6↔14/15＋步階已映射；子動作反應＝地圖腳本邏輯非封包面）——A7 首度壓到個位數。第三十二輪＝C117×4 schema 定案（mapscript XML 通用 @attr0..8、載入器 sub_512D82 逐屬性讀入——schema 無業務別名、語意屬地圖編輯約定）＋S137 n0 深進展（u32＝sub_454188 環緩衝第4值、15×4組）——A7 壓到1。第三十三輪＝S137×1 環標記定案（寫面 CA:223667 附入、讀面同結構+35436 僅 ≠-1 判斷、0/0x0f0f0f0f 均合法）——**A7 歸0、本軸閉環**。第三十四輪＝A6 首批五收（C21←A16 審核完、C114 唯一建構、S107/S137/S149 證據回填 KD）——13→8、B15 重算∪11/史述43。第三十五輪＝A6 次批三收（C137＝物件摧毀通知 sub_579EE3 定案、C115/116＝腳本事件9參數直傳＋席位不可證界定）＋七面同步（KD×3、生成器 wire×2、spec 第727行＋第2434行）——8→5、B15 ∪10/史述44。第三十六輪＝A6 尾批五收（C36 不可考界定、C104 四列類別 BangPok/Trick/Lechery/Etc、S242 階外忽略、S244/245 值域無關）——**A6 歸0、本軸閉環**；B15 ∪7/史述47。第三十七輪＝A1 收（C→S117 架構界定：發送面 fire-forget、接收面40 opcode 無同步 case、四同步道覆蓋、原服不可考——維持忽略＝安全）——缺失軸可分析項全清。第三十八輪＝A1 殘餘收（listener 副通道＝遊戲元件 10 類全枚舉、全檔三式掃零117 處理——雙通道閉）。第三十九輪＝B18 顯示面收（掉落顯示6道全核＝5服驅＋1本地軟磚＝唯一分歧面；修徑服廣播對齊歸實機）。第四十輪＝spec 同步批六處（104 第4列 Etc 定案×2、C36 cmd6009 全定、117 架構界定×3）——行數釘 2638 零增行。第四十一輪＝交叉驗證（三十五~四十輪 CA 錨28+1 全實核：25 精準、3 偏位改正 237009→237008／235999→235993／235484→235486；B15/40 opcode/10 元件/6 顯示道重算全合）。第四十二輪＝實機驗證手冊產出（`REAL_DEVICE_VALIDATION.md`：A9–A14 六項逐步計畫與判讀、fail-closed 可觀測五項表、B18/A1 分歧觀測、判定表——實機項轉可執行測計畫）。第四十三輪＝雙裁量結案：C17 落碼（使用者裁量 reject：opcode4＋registerNewAccount 空密碼改拒、預設值移除；測試等數改寫、釘重錨、spec §2.5 同步）＋A8/[224] dig 定性（RAM 基線 write-only 惰性殘留、58 處全域掃零讀者）——**裁量項全清**。第四十四輪＝三軸三交叉盤點（結構計數／表明細節段／實碼抽核 8/8 全過；二.3＋二.8 A8 殘舊2處修正；A18/B18/C17 狀態與實碼終核）。第四十五輪＝A9–A13 靜態榨乾（A10 無 idx 建構器、A11＝UID 三證、A12/A13 真徑＝C→S111 載入握手、A9 收窄）＋A11 同 IP 離場連續性與 A12 111 觸發落修（5新測）＋B6 行中性修＋B 軸全項處置記錄——測試212/0/45,209。第四十六輪＝四軸盤點（A表✅11/🔒5/⚠2、B16列18項、硬編碼三子表、Wave12 全抽核10/10、README/spec「尚未」廣掃逐處收窄或保留）＋**交換協定對齊修**（C100 語意反轉定案：5=最終確認/2=取消、S2C126 首位元組＝狀態字節、補發127[10]成功負載、進房126[2,12]、submittedSlots 狀態驅動）＋引用重錨4處＋typecheck Set<number> 修——測試212/0/45,246。
基線：`npm run check` = **212 pass / 0 fail / 45,246 expects**（第四十六輪起；212/0/45,209 為第四十五輪、210/0/45,192 為第四十三～四十四輪基線）；catalog `--check` ✓（c2s=187 s2c=245 udpP2p=5 udpServerProbe=2）；tsc ✓；`git diff --check` ✓。

---

## 一、本輪盤點發現並已修復（含測試）

| # | 缺失／缺陷 | 修復 |
|---|---|---|
| 1 | spec :821 殘留「兩種模式皆未限制嘗試次數」（per-IP 鎖定落地後為假） | 改為：兩模式失敗皆受 per-IP 鎖定；verify 本身不消耗、**其他入口（登入密碼）仍無嘗試限制** |
| 2 | `resolveChannelHandoffAccounts` 註解仍稱「preserves handoff auto-registration」——compat6 後 handler 已不呼叫 | 註解改為：handler 不再呼叫、僅存 db 層測試、不驗證交接 |
| 3 | world-state 鎖定註解稱「malformed 不計數」，但 admission block 內 shape-mismatch（`deny()`）實際計數 | 逐路徑寫明：計數＝admission 內五個 deny 點＋strict consume 失敗；不計數＝更早的閘門（角色/階段、read-loop 截斷、strict PE-CRC）、reentry、成功（清零） |
| 4 | 雙 stack 綁定下同一來源可拆成 `a.b.c.d` 與 `::ffff:a.b.c.d` 兩個 key，繞過限速預算 | `handoffLockoutKey()` 正規化（三方法統一）＋測試斷言共享/清除 |
| 5 | strict 路徑掛了鎖定但**無測試** | 新增：10 次錯 key→鎖→對 key 也拒→清鎖後同 key 成功（且證明失敗**不消耗** batch） |
| 6 | 錯誤表 ≥1024 fail-open 清除行為無測試 | 新增：1024 異常來源→第1025筆觸發 clear→舊 key 全失效 |
| 7 | 根目錄 stray `S`（25 B 命令輸出殘片 `=== tests sending C- 153`，本 session 先前誤建） | 已刪除 |
| 8 | `cross-role` 過時註解「C→S 31 is deliberately NOT role-gated」與現行閘門矛盾（31 批漏改） | 註解改為與 case 註解一致 |
| 9 | spec 流程圖步驟13/14 與 decomp 衝突：`C→S 12` 依 `0x004C667A`＝系統資訊收集（非選頻）、`S→C 66/69`＝階段鎖解鎖（非進大廳）、圖中缺 S→C7 導向→C→S6 交接→S→C16/13 入場鏈 | 重寫13/14＋圖後「流程圖勘誤」段（含分支 A 閘道版本鏈無本建置證據之註記） |
| 10 | README 未載限速錯誤表1024 fail-open 行為 | README:8 補（超限先清過期、仍滿清空） |
| 11 | shop 角色送 C→S31 無顯式測試 | `cross-role` 首測補：shop socket 正確憑證仍全忽略（無附加、無 S→C16、`failedOpcodes` 空） |
| 12 | spec 無獨立密碼儲存散文節 | 新增 **§2.5**（scrypt 格式/選型、舊列透明升級、fail-closed 邊界、`bnb1234` 註冊預設） |
| 13 | 登入（2/11/33）零嘗試限速＋scrypt CPU-DoS 面（疑慮2）——**使用者裁決：加，同交接鎖定規格** | `LOGIN_FAILURE_LIMIT/WINDOW/LOCKOUT`＝10/60s/60s；失敗表核心重構為共用函式（handoff 三方法改委派，行為由既有測試 pin）；case2/11/33 三點掛鉤＝鎖定 gate（scrypt **之前**直接回失敗）＋失敗計數＋成功清零；與交接預算**分開**；`tests/login-rate-limit.test.ts`（3 pass；現4＝一.#22＋1）＋auto-register world stub 補三方法 |
| 14 | 空密碼自動建帳不一致（疑慮3）——**使用者裁決：拒絕空密碼建帳** | `authenticateOrAutoCreate` 建帳分支 `!autoRegister \|\| !password` → status2、不建帳；`password-storage` +1 測試（8 pass）；README×2、spec（:833＋§2.5）、生成器/JSON `CLIENT_AUDIT[2/11/33/6]` 同步 |
| 15 | C→S10 str/空-vs-整數**形狀分歧收斂**（二.#1「仍開放」獨立項）：伺服器舊將一切負載（含空/str）作整數索引→S→C7，與客戶端三呼叫點（全 `[str]/[]`）矛盾 | 客戶端接收側取證：`sub_563721`＝S→C4 處理器（ErrLogin*）成功分支逐世界發 `[10, str]`＋ReqDisconn、`sub_5B2878` 狀態2 同款迴圈、`sub_567400` 空負載（＝ErrLogin* 狀態分支後空10＋ReqDisconn，與 sub_563721 同型）；S→C10 讀點＝`CStage/CWebLoginProc 0x005D42CF`、S→C12 讀點＝`CSelectServerStage 0x0056AB92`、選服階段**零建包**（`sub_56A185` 不存在，記憶位址誤）；str 線格式 `[u16 len][bytes]`（readStr/writeStr）→ 首元組在 u32 byte2 →值 ≥0x200000。**落碼**：case10 空/<4B/大於 0xFFFF → `sendChannelListAndCounts`（S→C10+12），≤0xFFFF 小端索引維持 S→C7 導向（13/15 不變）；`tests/opcode10-list-request.test.ts`（3 pass）、catalog 測試 :62 改斷「清單請求」、README 新行、spec :323/:633、生成器 `CLIENT_AUDIT[10]` 全同步 |
| 16 | C→S28 裝備 fall-through 無擁有者守衛：`!ownsItem && !guild` 時仍走 `setEquipState`（先清全部、owner-scoped UPDATE 命中0列）→ **非公會 id 的圖示版本回報會清空裝備並廣播**；另22.5 有順序依賴（fresh DB 下 guild id 撞本帳號 starter item rowid，createGuild 已提交入會→後續全 null，僅全量跑因 rowid 已前推而通過） | 全 .text 唯一28 建構＝`sub_59B5A2`（呼叫者 `0x59D0D4` 版本比較觸發，圖示版本回報已證）→ **加守衛：非擁有或槽位 >12 整包忽略**（公會徽章分支不變）；22.5 改用每試 helper master（避免已提交入會污染），22.5b 先清裝備（新手裝飾預裝 slot1）；新增 22.5b（擁有者裝備→S→C78/262＋DB）／22.5c（外來 id 與槽位99→零廣播、裝備保留）；README 新行、spec :644、生成器 `CLIENT_AUDIT[28]` 同步 |
| 17 | spec 第六章44/301 兩列 pending 標記落後於證據（44 欄位語意「待核對」＋我方註解誤引不存在的 `0x0055297E`；301「用途待確認」未載結構事實） | 44＝全 .text 唯一建構 `CQuestWnd::sub_551AE2`（`0x00551AE2`）：u8＝CQuestWnd+304 選擇索引（與 quest 表查表同源）、u32#1＝查表任務 id（`>0` 閘）、u32#2＝清單槽 `n1002-1003`（0..19）——與我方 [lpIdx, questId, slot] **完全吻合**，四面同步（code 註解/spec :655/`CLIENT_AUDIT[44]`＋索引 note）；301＝全 .text 唯一 ctor3 空形於 `CLobbyStage::sub_4C99DC`（閘 `sub_5CDBF2(1)`＋`dword_971BE4` 每槽狀態 ≥7、同函式發 C→S12），字串形零建構（公會公告面 server-only、master-only 把關），三面同步。行為零變更（44/301 既有 e2e :7084/:3357 覆蓋） |
| 18 | `C->S 118` sub_op2/4 規格「具體語意待核對」＋我方把「第三位元組＝現存 bombUid」當滑行（bombUid 1,2,3… 與 tile 座標低位撞擊→真實 NPC 事件會瞬移水球並誤廣播 `S->C 139`）＋ spec `:342-343`/`:709` 舊稱「118＝受困/救援/死亡上報→S→C140/141/142」 | decomp 全枚舉恰4 個建構（ctor3：subOp1 `0x004EA34D`、2 `sub_4EA457`、3 `0x004EA4E1`、4 `sub_4EA3CD`；ctor2 零）：2＝NPC／戰鬥腳本地圖事件（呼叫緊鄰 `C->S 117` 腳本包）→ 登錄 trap＋`S->C 181`、4＝`CGOSealBomb::sub_51CD32` → `S->C 180`；**無滑行建構**——滑行僅 `C->S 123`/`C->S 108`。game-handler 移除滑行分支（sub_op 2/4 一律181/180）；回歸測試 pin「第三位元組＝live bombUid → 仍181、水球不動、零139」。受困/救援/死亡改歸 `C->S 113`（`0x2 PlayerTrapped`/`0x1 TrappedUpdate`，廣播 `S->C 144` 鏡像；140/141/142＝推送方塊/拾取/坐騎）。五面同步（game-handler 註解、spec `:924`/`:342-343`/`:709`、`CLIENT_AUDIT[118]`、`opcode_subcommands` sub-op 表、`server/README`）＋ catalog 再生 `--check` ✓；`npm run check`（server/）＝**199/0/44,948**（+6 斷言）|
| 19 | `C->S 146` sub_op5 規格「語意仍待確認」（我方＝新持有者席位 vs 舊版＝剩餘毫秒）＋ `CLIENT_AUDIT[146]`/sub-op 表同為待釐清標記 | **定案：u32 `*(this+5)`＝傳遞目標／新持有者席位（0..7），「剩餘毫秒」錯**。decomp 證據：① `sub_50B6D7` else 分支 `n7=0..7` 迴查找表後 `*(this+5)=n7`；② `sub_5099A2` 要求 `n7<=7` 才按席位查實體（與 `this+4`＝持有者同鏈、`sub_5097CD` 同同閘）；③ 建包條件＝已選目標脫離 `sub_50A46F`（持有者狀態∈{2,3}＋目標入 (x-32,y-14,64,28) 框）→ `[5, 目標席位]`，首次選框內席位不發包；④ 146 七建構全映射（subOp5 唯一建構＝`sub_50B6D7`）；wire u32＝BE（協定原語 BE＋scramble，e2e `writeU32`/`readU32` 同向）。五面同步（game-handler case5 註解、spec `:943`、`CLIENT_AUDIT[146]`、sub-op 表、README）＋ catalog `--check` ✓；行為零變更（`passTimebomb` 既為席位解讀：`players.get`、150ms 防彈跳、目標須存活；e2e Step C `:3704` 覆蓋）；opcode-catalog 測試斷言由舊待決字「兩者不同」升級為「席位 0..7」＋「剩餘毫秒」錯（+1 expect）。`npm run check`＝**199/0/44,949** |
| 20 | `C->S 114` 闖關元件清單：客戶端 `0x0050EA21` 每筆＝2×u8，我方按 u32×2 讀（真實對永遠湊不滿8 bytes→恆空、或四對黏成一假物件；觀察批已 pin 該分歧） | **定案＋修正**：wire＝`[u16 p1(word186), u16 p2(word188), u16 cnt, cnt×[u8 colX, u8 rowY]]`。每筆＝通過 `sub_4E10A1` 空格資格（無阻擋、無格實體、格容器空）的網格座標對；步長證據 `15*row+col`（寬15）＋`630*row+42*col`（42B/格）→ 外層迴圈＝col、內層＝row；上限195＝13×15 全格數；先 `sub_4E1377` 排序後 `sub_4E13BB` 洗牌（順序不定）；`sub_695630`=u8 寫入器（vtable+64）、`sub_695650`=u16（+68）。改：types `objects: {colX,rowY}[]`、handler 逐對 u8＋上限195、e2e :5019/:7248 改發 u8 對、observations 測試由「pin 分歧」改為「pin 1:1 解析＋broadcastRoom 被呼叫」。p1/p2 業務語意仍待確認（元件 word186/188，鄰近 dword 寫1但類別歸屬未定）。快照生產零結算讀取（僅測試消費）→ 廣播 S→C149 不變。五面同步（handler 註解、spec `:935`/`:705`/`:2602`/`:1369`、`CLIENT_AUDIT[114]`、README）＋catalog `--check` ✓；`npm run check`＝**199/0/44,955** |
| 21 | `C->S 115/116` 規格「欄位語意待確認」（僅知格式 `[u16,u16]`/`[u8,u16]`、我方簡化為傷害）＋ `CLIENT_AUDIT[116]` 待確認標記；**另發現114 批漏改生成器細節 dict**（`114.server` 仍寫舊 u32×2 分歧） | **定案（行為零變更）**：第一欄＝物件 uid（`vtable+160` getter——證據：`CGONpcAttackMon` 類內兩處與 `sub_579EE3(dword_96ED48, uid, 1)` 效果管理器同用、另有 `!=0` 檢查）；第二欄＝**NPC 攻擊事件參數**（事件鏈：script event9 `CScriptObject::sub_51C592`/`sub_51A290` case9→vtable+276 攻擊方法族→建包；115a `0x005193BA` 帶 vtable+220 閘＋`this+119 timeGetTime` 冷卻、115b `0x0051C412`、116 `0x00518C4F` 無閘無冷卻；送出後轉攻擊態 +27/+15、態27..30 見 `sub_518CA5`）；**是否＝玩家席位未證**——我方席位＋40px 鄰格閘為保守 fail-closed 簡化（若真實參數非席位則有效封包被拒，方向安全），行為不改。修補114 漏面（detail dict wire/server 更新）；115 新增 notes、116 notes 升級。四面同步（生成器 detail dict×3＋notes、spec `:705`/`:706`/`:2434`/`:2630`、e2e 註解）＋catalog `--check` ✓；既有測試覆蓋（e2e :2389 偽造拒絕＋:2415 鄰格傷害、monster-hit-observations :83）零變更；`npm run check`＝**199/0/44,955** |
| 22 | **`C->S 4` 註冊入口雙缺**（三交叉盤點新證）：⑴ 無 role/stage 閘——router 契約明列 auth-handler 自閘2/11/33/6，但 `case4` body 無 `session.role` 檢查，channel/shop/game 連線皆可達註冊；⑵ 無 per-IP 限速——直達 `registerNewAccount`（scryptSync CPU＋DB 寫＋新手道具）。舊述「opcode2/11/33/4 均無計數」過時（2/11/33 已有，一.#13） | **修復**：⑴ `case4` 加 `session.role !== "login"` 閘（同2/11/33 家族；`CNewUserDlg` `0x00496901` 登入階段建構）；⑵ 獨立 per-IP 嘗試預算 `registerAttemptsByIp`（world-state 新表＋`isRegisterLocked`/`recordRegisterAttempt`，數值複用 `LOGIN_*`＝10/60s→60s、fail-open1024 同制）——**每次嘗試計數、成功不清零**（獨立表堵「登入成功清 loginFailuresByIp 循環刷帳」繞過）、鎖定在 scrypt/DB 前回 `S→C 6 [u8 2]`；router 註解更新。測試：`login-rate-limit` 新增（成功計數、10 次後 fresh id 拒且零 DB 行、清 login 表不解除 register 鎖、mapped-IPv6 共享、channel 角色零回應）＋`cross-role` 擴充（channel 送4→無 S→C6、無帳）；斷言 `getAccountByLoginId` 回 `null`（`toBeNull`）。文檔：README `:21` 舊述更正＋專屬 bullet、spec `:175`、生成器 `CONFLICTS[4]`；catalog `--check` ✓；`npm run check`＝**200/0/44,992** |
| 23 | **文件一致性勘誤**：⑴ 規格插列後 README／盤點 15 處行號引用漂移（README `:941`/`:933`/`:708`；盤點 `:708`/`:941`/e2e `:3654`/`:933`/`:704`/`:2525`/`:1367`/README`:20`/`:699`/`:694`/`:2556`/`:648-650`/`:741`/`:1345`/`:2591`）；⑵ 生成器 `S2C_CONFLICTS[150]` 仍稱「與伺服器按逐筆 2 個 u32 解析不同」（114 批已改 u8 對、已過時） |
| | **已修**：15 處引用即時取證改指現行錨（`:943`/`:935`/`:709`/e2e `:3704`/`:2602`/`:1369`/README `:21`/`:700`/`:695`/`:2573`/`:649-651`/`:742`/`:1347`/`:2608`）；S2C150 conflict 改為「伺服器解析已由按逐筆 2 個 u32 修正為 u8 對（與客戶端一致）」並再生 catalog；新增引用防護測試（`opcode-catalog.test.ts`「documentation line citations resolve to their intended anchors」＝26 筆 fragment＋目標行 keyword 綁定）；另清根目錄 0 位元組散落檔 `C`/`S`；`generate-opcode-catalog.py --check` ✓；`npm test`＝**205/0/45,078** |
| 24 | **spec 第九章架構文檔脫離實作**：⑴ §9.1「推薦專案目錄架構」整棵樹為未落地設計（`tcp-session.ts`、`shop-tunnel.ts`、`game/*`、`handlers/init-sync|auth|lobby-room|battle|shop-market`、`db/schema.sql`、`data/*` 皆不存在）；⑵ 小節 (5) 標題引用 `src/net/tcp-session.ts` & `init-sync.ts` 亦不存在 |
| | **已修**：§9.1 標題改「實際專案目錄架構（與實作同步）」、樹＝現行 `src/` 全量（49 行，逐檔可驗）；(5) 標題改 `tcp-framing.ts`／`packet-io.ts`／`auth-handler.ts` 並加「與實際原始檔對照」註記（握手幀 packet-io、`ServerPacketCodec` tcp-framing、初始同步 auth-handler `case 0`、即時握手 server.ts），標明程式碼區塊為等價參考實作；插列 +15 使既有引用 `:2417`/`:2613`/`:2558`/`:2587`/`:2593` 再平移→ `:2434`/`:2630`/`:2573`/`:2602`/`:2608`（第八輪正：前兩錨當下誤+2）（盤點＋防護測試同步、另補 4 釘）；虛構名全倉 0 殘留、`src/*.ts` 引用全存在、錨點 0 斷；`npm run check`（typecheck＋`--check`＋test）＝**205/0/45,086** |
| 25 | **CA.exe 地址註解錯標**：`server/src/crypto/crc.ts` 四處把 CCRC32/CCRC8 標成 `0x006967D0`/`0x00696AC0`——實證：`sub_6967D0` 為封包序列化（`CSendPacketConnect` 區、buffer copy+write），`0x00696AC0` 全檔不存在；正確＝`sub_668E80`（表驅動 CRC32，體與 MSB-first poly 0x04C11DB7 吻合）/`sub_668F90`（CRC8 poly0x07，`byte_9BB438` 表）——spec :78/:85 本來就對，僅程式碼註解錯 |
| | **已修**：crc.ts 4 處改 `0x00668E80`/`0x00668F90`（含 `sub_668E80`/`sub_668F90` 佐證字樣）；另做全量地址掃描＝`server/src`+`tools` 全部 0x00XXXXXX 註解地址落在 CA.exe.c 函式 banner 區間或符號表 ✓、三文檔地址亦全效（11 個「無效」全為 ImageBase/CRC 常數/.rdata 非程式碼）、三文檔檔引用全解（虛構名列舉僅存盤點 row24 刻意記載）；`npm run check`＝**205/0/45,086** |
| 26 | **註解中4 個不存在的 `sub_XXXXXX` 函式名**（全量掃描 `server/src`+`tools` 所有 `sub_` 引用後僅存的4 處）：⑴ `game-handler` `sub_4EA340`（subOp1 wire註）——實際建包器＝`sub_4EA34D`（體寫 `[a2,1,a3,n2,a5,a4]` 六欄吻合）；⑵ `room-handler` `sub_4F934D`（S→C178）——`CBulaComponent::sub_4F9765` 分派 v3==0 → **`sub_4F88AD`**（讀 count＋3×u8 → `sub_4FB237` 播種），`4F934D` 全檔不存在；⑶ `shop-social` `sub_5CDCD3()`（TW 閘）——實為 **`sub_5CEA88(23)`**（perm23∉TW啟用集→==0→跳過 `sub_5B988A` SmartStream 直入 `sub_5935DC`，parser@186661 實證），`5CDCD3` 僅為 `sub_5CDC8F`（無關串流管理器）內中段位址；⑷ `shop-social` `CLobbyStage::sub_4C7B10`——無此函式，實際＝**`sub_4C77C2`**（banner `004C77C2`，`4C7B10` 為其內 site） |
| | **已修**：4 處註解改指 decomp 實證函式；重掃 `sub_` 引用＝**0 缺**；qualified `Class::sub_` 名不去證（IDA 類別標註本就部分，decomp 定義多為無類別 `__thiscall sub_`，屬既有分析標註非誤）；註：期間沙箱 `server/node_modules` 消失（非 git變更），`npm ci` 還原後 `npm run check`＝**205/0/45,086** |

---

## 二、缺失（未解，待辦／受阻）

1. **opcode10/7 重導流程——已結案（本輪 recon ＋落碼）**：
   - 反編譯證據鏈：`dword_974D80` ＝ **`CWebLoginProc`** 單例（ctor `:404504`、vtable `7C2154`）；`dword_92E2E8` ＝ **`CNetworkFacade`** 單例（vtable `7C438C`，所有收發共用）；三處 C→S10 建構點全在 login/select 家族（`CLoginStageChina`/`CLoginStage`/`CWebLoginProc` 經 `sub_5A20CF` pump）；`CStage::sub_4BDBF5` 分派解碼（`v17=n193-63`）證實 **opcode75 → `sub_4B94A6`**，該處理器在收到75的連線上（＝頻道連線）發 **C→S9 [web_session_id]＋83＋條件338**（伺服器 case9 回 S→C76 ✓ 全鏈已實作）。
   - **判定：channel-connection 上的 C→S10 重選＝真實可達流程**（大廳13→75→9→76 後選頻），非不可達分支。
   - **落碼**：`SessionTokenRecord.channelSessionId`（交接驗證時標記、登入重簽即失效）；case10 guard 擴為 `issuingSessionId || channelSessionId`；標記只在 C→S6 接受點設定（compat＋strict），登入綁定不設。
   - **測試**：re-entry 測試改為「交接標記的頻道連線可重選」（retarget 成功、key 不重發）＋新增 stale 測試（重簽後標記消失、stale 連線只回成功不改記錄）；staleSelect 閘道防護不變。
   - ~~仍開放（獨立項）：C→S10 str/空-vs-整數形狀分歧~~ → **已結案（本輪 recon＋落碼）**：客戶端接收側證實 str/空＝清單請求、伺服器已分流（空/str→S→C10+12、小索引→S→C7）；見一.#15。仍待實機者僅「真實客戶端是否發送 4-byte 索引選頻」（現行雙包容：發了也正確應答）。**第四十五輪靜態定案：全 decomp 無 4-byte idx 建構器**（唯三建構 563721:[str]／567400:[]／5B2878:[str]＝帳戶名清單請求、動態 opcode10＝0、set-opcode10＝0）——真機不發 idx、idx 分支為防禦死碼；收窄殘餘＝「選頻動作實際發什麼包 eliciting S→C7」歸 A14 首包抓包。
2. **strict 模式實機相容**——需真實客戶端（佇列既項）。**第四十五輪靜態收窄**：四個 C→S6 建構器全在重連成功後一次性發送（無自動重放）、S→C7→關舊→重連→發包同一事件鏈毫秒級（strict TTL 120s 寬裕）、同連重入建構 sub_5D8879 無呼叫點（strict 忽略重入＝無害）；strict 只收完整形＝短形重入在 strict 下結構性拒絕（實驗性模式既有設計、手冊在案）——實機僅餘時序與重試體感確認。
3. ~~A8 平衡——需使用者裁量~~ → **已結（第四十三輪）**：A8＝PE 雜湊驗證（四路閉合＋四常數 MATCH）已全驗、[224] dig 定性＝惰性殘留——裁量項使用者已裁、A8 ✅。
4. ~~短格式 value 相容風險~~ → **已定案＋落修（第四十五輪）**：短形建構 `sub_5D8A3F`（經 4B3BF9/4B7B3E）與 inline `0x004C55BA`（CLobbyStage）的 value＝`sub_5D92A8`＝**offset95＝UID**——對位三證：404689＝S→C4 解析器（第4 u32→5D92B6 offset95＝uid、sex u8 後下一 u32→5D9300 offset97＝skey）、全形 5D893D 寫 offset95+97 即我方 [uid,key] 對序、shop-social 第297行自證 offset95「never a secret」；**真機短形必傳 UID、原 fail-closed 必拒**。落修＝同 IP 離場連續性准入（world 第2686行記錄／第2701行判定、60 秒寬限、跨 IP 或無記錄一律拒；auth-handler 第939行準入閘；hint 短形走帳戶記錄取 targetChannel）——相容且無接管向量；新測4例（同IP准入／無記錄拒／跨IP拒／過期拒）。
5. ~~`C->S 4` 註冊入口雙缺~~ → **已修（緊接修復批，見一.#22）**：login-role 閘＋獨立 per-IP 嘗試預算（計每次嘗試、成功不清零、獨立表）落碼＋雙測試。原發現：無 role/stage 閘（channel/shop/game 皆可達）＋無限速（scrypt 直達＋DB 寫）；舊述「2/11/33/4 均無 per-IP 計數」過時——2/11/33 已有（一.#13）。
6. ~~spec 無獨立密碼儲存散文節~~ → 已補 §2.5（本報告一.#12）。
7. ~~shop 角色送 C→S31 無顯式測試~~ → 已補（本報告一.#11）。
8. **待決標記三交叉分類（本輪盤點：spec13 處＋生成器若干，逐條分類）**：
   - **decomp 可解（佇列）**：~~`C->S 109` 尾欄 u16~~（**已定案＝109尾欄批**：tail 計時量 0=引爆/非零=延遲ms、6B 線格式、139 轉播改 mode0——spec `:339`/`:700`、生成器 `:418`/`:537`、測試 `subopcode-observations` 已同步）、~~MTUDP relay 兩 u32~~（**已定案＝109尾欄批同批**：內嵌 pair＝[self uid, slot uid]、`splitMtUdpRelayRoute` 形狀閘＋claim 轉發落碼、spec `:255`/`:265`、`udp-dispatch` +3 測試）、~~`C->S 104` GM 語意~~（**已定案＝104 GM 批**：CAdminPopupDlg 4 列彈窗 cmd=0..3、`[u16 dispIdx, u32 roomUid, u8 cmd]`、舊映射 0-2＋第4 列未識別——spec `:695`/`:2573`、生成器 notes[104]、行為維持 fail-closed 既有 pin），~~opcode34/35/36 欄位~~（**已定案＝34/35/36 批**：34＝[u8 branch, str id] ID/PT-ID 可用性檢查 cmd6001/6007、35＝[id,pwd,ptId,echoA,echoB,gender,g1,g2] 由 S→C46 status2 觸發、36＝cmd6009 [pwd,ptId,gender]＋pwd==confirm gate——spec `:649-651`、生成器 detail+notes 同步），~~opcode1/3/18/255 用途標籤（生成器 `:88-92`）~~（**已定標籤＝docs-only**：3＝ID 可用性查詢→S→C5（兩呼叫點 `[str u8]`/`[str]`）；TCP `1/18/255`＝本 build 無已知建包點（ctor 全家族＋set-opcode 路徑＋CGameSendPacket 動態族掃描皆空）、伺服器心跳族 no-op——spec `:624`/`:626`/新 `:639`/`:742`、生成器 MANUAL_C2S 同步）、~~114 p1/p2（`:705`/`:935`）~~（**已定＝114p1p2/301 批**：p1/p2＝事件目標中心像素(x,y)——`sub_50E3F0` n4==4 快取、prop3→`sub_45B3E1`、初值(1,1)——spec `:705`/`:935`）、~~301 業務用途（`:773`、生成器 `:483`）~~（**已定結構**：公會階段建置 LocalPlayerFlag 滿格空通知、字面7 閘——spec `:773`、生成器 wire/notes[301]；旗標值域名稱屬實機項）。
   - **需實機**：strict（本節2、靜態面已收窄）。~~C→S10 idx／短格式 value（`:837`、本節4）~~ → **第四十五輪靜態定案**（A10 無 idx 建構器＝本節1、A11＝UID 已落修＝本節4）；~~`S→C 135` 發送條件（`:1347`）、108 短負載來源（`:2608`）~~ → **第四十五輪落修**（觸發＝每 session 首個 C→S111 [] 載入握手、短108 發送者不存在＝防禦死碼，詳 section五十）。
   - ~~裁量：A8（本節3）~~ → **已結（第四十三輪，見本節3）**。

---

## 三、疑慮（設計權衡，需裁量或至少知悉）

1. **NAT 鎖定 DoS**：per-IP 鎖定＝共享出口 IP 的任一攻击者可用10 次失敗鎖住同 NAT 受害者60 秒。無例外/allowlist 機制（刻意保持最小面）。
2. ~~登入 CPU-DoS~~ → **已解（使用者裁決同交接規格）**：per-IP 登入鎖定落碼，gate 在 scrypt 之前，洪泛不再消耗 CPU；見一.#13。
3. ~~空密碼自動建帳不一致~~ → **已解（使用者裁決拒絕）**：空密碼不再建帳；見一.#14。
4. **scrypt N=8192 低於 OWASP 建議（2^17）**——為同步架構（`Bun.password` 為 Promise）＋全套測試速度的權衡；主要暴露面其實是傳輸層 `key_str` 混淆（已文件化「勿用真實密碼」）。
5. **限速表 fail-open**：≥1024 異常來源且無過期項時**清空全部鎖定狀態**（防無限增長）→ 極端 cardinality 下鎖定暫時失效。有意權衡，已測試固定。
6. **reentry 不重驗 token**（同連線已認證）——設計如此；同連線被劫即可重入。
7. **compat verify 不消耗、不過期**——per-IP 鎖定只擋線上猜測；持有 token 者仍可無限入場（strict 模式才有 TTL＋一次性）。
8. ~~`server.ts:78` 共享 loopback key~~ → **已修（第四十五輪）**：改為 `socket.remoteAddress || \`unknown-${sessionId}\``（行中性、每 session 唯一鍵）——remoteAddress 缺失時不再共享（TCP 場景幾乎不發生，原為理論性）。
9. ~~鎖定狀態無 ops 可觀測性~~ → **已修（第二十三輪）**：`GET /api/lockouts` 落碼（world `lockoutSnapshot`＝login/register/handoff 三表追蹤數＋目前鎖定位址；admin 預設停用、與既有管理面同暴露姿勢）；原「程序內零輸出」為當時事實留痕。
10. **測試 denial probe 用固定300/600 ms timeout**——極慢機器可能邊界抖動（目前全綠）。
11. ~~`C->S 3` 帳號存在性探針~~ → **已修（第二十三輪）**：login-role 閘（CA 兩呼叫點 `sub_496AA6`/`sub_498367` 均 login 對話框族）＋每 probe 計入註冊預算（10/60s、鎖中回 generic status2 且零 DB 讀）——枚舉面收斂至預算上限；security-observations 釘全鏈。
12. ~~`C->S 27` 無閘~~ → **徽章分支已修（第二十三輪）**：6B 徽章請求要求 `primaryAccount`（同 67/69/74/80 姿勢）；region 1B 分支保留＝session-local 唯寫（無回包、無跨 session 消費者）維持低衝擊記錄；security-observations 釘正反鏈。
13. **掉落決定性演算法與客戶端一致性未證（本輪新證）**：README:74／spec:932 聲明「軟磚與掉落由客戶端共用 `rngSeed` 本地決定」，伺服器自建同職責表（`world-state:966-981`：`hash%100<58`＋28/54/76/88/95 分佈、雜湊 `0x9e3779b1/0x85ebca6b`）——但 **CA.exe.c 全檔掃描無此兩常數、無 58／分佈閾值鏈**，來源與逐格一致性未證；若與客戶端算法不同，真機將出現本地掉落與伺服器登記錯位（拾取以伺服器記錄為準 `spec:934`，無資安影響、僅視覺/體驗）。歸 A14 實機項、未排修。**第二十五輪證據升級**：131 兩建包器（CA 第233002/233118行）之物型取自 `sub_585FF0`（CA 第363897行）＝CRT `rand()%100` 查 `this+13996` 權重表＋`sub_59DC29` 條件特殊向量——**每次建包新取 rand、非逐格函數**；`srand` 全檔10處皆 time 基（含 `sub_51E1D4` 的 `dword_970C44+=timeGetTime` 地圖動作、`_time64` UI 訊息處理）→ 共用種子链在已查面無支撐；伺服器＝逐格 Knuth 雜湊＋自有 `match.drops.set`×4、131 純解析零轉播、拾取以伺服器為準（`:934`）→ 錯位影響維持視覺/體驗面。game-handler 131 註解之「deterministic from shared rngSeed」機制歸屬已同輪改為 CA 實證措辭。
14. **第四十五輪 B 軸全項處置記錄**：B1 NAT 鎖定 DoS／B2 scrypt 8192／B3 fail-open 1024／B4 重入不重驗／B5 compat 不消耗／B7 probe 300/600ms／B8 UDP 自報 UID／B9 admin 無認證／B10 key_str 混淆＝**維持既有設計權衡、結案於知悉面**——各項修徑需改 wire 或動安全姿勢，超出「不動真機相容面」紀律；B6＝本節8 已落修；B18＝顯示面已收（第三十九輪）、修徑待實機（本節13）。

---

## 四、硬編碼盤點

### A. 協定／反編譯固定（不可改，by design）
| 內容 | 位置 |
|---|---|
| keyStr seeds `0x11223344 / 0x44332211 / 0xAABBCCDD` | `crypto/cipher.ts`、catalog evidence |
| PE CRC 常數 `PE_CRC_*` | `config.ts` TW_CONSTANTS（spec §1.3） |
| opcode 號（`protocol/opcodes.ts`）、預設埠 `3838-3841/3850` | `config.ts` SERVER_DEFAULTS（3838/3840/3850）＋UDP `tcp+1` 派生（3839/3841）（`BNB_*_PORT` 可覆寫） |
| `bindHost "0.0.0.0"`、`publicIp "127.0.0.1"` 預設 | `config.ts`（env 可覆寫） |
| 反編譯位址（`sub_XXXX`、`0x00XXXXXX`） | 註解/catalog，引用性質 |
| 協定原語 Big-Endian＋scramble XOR 常數 `0x96ca5395 / 0x5a / 0xa569 / 0x71b18589` | `crypto/packet-io.ts`、`crypto/cipher.ts`（`sub_695B00` DWORD CBC-XOR）——協定固定 |
| 遊戲網格常數：40px/格、13×15=195、42B/格、傳遞框 `(x-32,y-14,64,28)` | 反推自 decomp（像素/40、`630*row+42*col`、`sub_50A46F`）——與客戶端一致 |

### B. 刻意固定（改即破相容／安全）
| 內容 | 位置 | 說明 |
|---|---|---|
| `LEGACY_PASSWORD_PREFIX = "BnB_TW_V22_Salt:"` | `db/database.ts` | 舊列驗證必須永遠一致，**不可改字串** |
| 舊格式偵測 `^[0-9a-f]{64}$` | `db/database.ts` | 與 scrypt 格式互斥判定 |
| loopback 三式 `127.0.0.1 / ::1 / ::ffff:127.0.0.1` | `world-state.ts canClaimUdpUid` | A12 語意（雙側皆 loopback 才放行） |
| `"channel_handoff"` 建帳密碼 | `db/database.ts resolveChannelHandoffAccounts` | handler 已不呼叫；僅 db 測試路徑使用 |

### C. 可調但未開 env（已於 README／spec／code 註解文件化）
| 常數 | 值 | 文件化位置 |
|---|---|---|
| `SCRYPT_N/R/P` | 8192 / 8 / 1 | README:24、spec:172 |
| `HANDOFF_FAILURE_LIMIT/WINDOW/LOCKOUT`、`LOGIN_FAILURE_LIMIT/WINDOW/LOCKOUT` | 各 10 / 60 s / 60 s | README:8、spec:835/838、生成器 CLIENT_AUDIT[6/2/11/33] |
| 錯誤表上限＋fail-open | 1024 | README:8、code 註解＋測試 |
| verify 格式邊界 | n≤16384(2冪)、r≤16、p≤4、salt 32hex、hash 64hex | code 註解（防篡改列 DoS） |
| 現有 env 面 | `BNB_*` 共15 項（config14＋`BNB_TW_V` lobby-handler 外讀1） | `config.ts`＋lobby-handler 第241行（第四十六輪實核；本批次**未新增** env） |

### D. 不一致／可疑硬編碼
| 內容 | 位置 | 註記 |
|---|---|---|
| 預設密碼 `"bnb1234"`（**已廢止**） | opcode4 `auth-handler:1057` 拒絕閘、`database:590` `!password` 閘 | **第四十三輪裁量結案（使用者裁量 reject）**：空密碼一律拒（status2、不建帳）、硬編碼預設移除——與 auto-create 對齊（spec §2.5 同步、password-storage 釘等數改寫）；原「缺失5」誤指——#5＝opcode4雙缺、不含空密碼政策，第七輪正（史述保留） |
| 測試專用字面 | 測試 remoteIp（文件保留區 203.0.113.x/198.51.100.x/198.18/`scan-N`）、denial timeout 300/600 ms、barrier tag | test-only ✓ |
| 遊戲權威計時/機率（**本輪逐項溯源完成**）：trapped/suff **4500**＝**decomp 同值**（CA `005066B0` ctor `*(this+4)=4500`、`sub_5072AE:252221` 復活資格門檻、`sub_507363` 3×1500ms 倒數 UI；我方用途溺水 `:2106`／結算返回 `:2003`——同值族、語意映射待實機）；respawn **2500**＝S→C159 u32 **伺服器下發**（spec:2472；CA 全檔2500 命中皆偏移/步進、無時序常數）；shield **5000**＝`#91 ItemShield`「5s blast protection」（`game-handler:134` 註）、**3000**＝救援完成盾（`:736`）、**2500**＝救援0xC/針0xE/復活短盾（`:892/:916/:943`）——全伺服器策略、客戶端僅渲染 `S→C144`；timebomb transition **2500**＝狀態機 `:1294`；rabbit **100**＝spec:2473 權威結算、CA `sub_523C6A:279270` hurry-up 門檻＝欄位 `this+816` 非字面；掉落 `hash%100<58`＋28/54/76/88/95＝**我方決定性表**（CA 零命中→三.#13）；`runs<32`＝**錯標修正：實為 S→C173 地板 RLE run 上限**（現值＝types 第1301行173 列含 `0x4EE764`＋第1314行 `slice(0, 32)` 上限；原 game-handler 第1121行錨已隨註釋失效、原`:1593`為空行第八輪正；CA `sub_4EE764`＝100-cell 解析上限、無32）；防彈跳150＝具名常數 | `world-state.ts`、`game-handler.ts`、CA.exe.c | 溯源結案：4500＝decomp 同值族（映射待實機）；2500/shield/100＝伺服器權威（spec/程式註為據）；58＝我方表且一致性未證（三.#13）；「逐項溯源」候選完成，餘「開 env」＝裁量 |

---

## 五、測試覆蓋現狀（本批次新增）

- `password-storage.test.ts`（8）：格式/逐帳號 salt、透明升級、fail-closed、ban 先行、變更密碼、預設密碼、**空密碼拒絕建帳**。
- `handoff-rate-limit.test.ts`（6）：狀態機（含 mapped-IP、fail-open）、真實 socket 鎖定、成功清零、direct 分址、**strict 路徑（含不失消耗 batch）**、keyStr seed 守衛。
- `login-rate-limit.test.ts`（批次時3；**現4**＝一.#22 加 opcode4 註冊預算鎖定）：規格常數＋預算分離＋mapped/fail-open、opcode2 鎖定全鏈（鎖前不碰 scrypt、解鎖後成功清零）、11/33 gate 與計數、opcode4 獨立預算。
- `opcode10-list-request.test.ts`（3）：空10→S→C10+12 無 S→C7、str10（3B/4B 兩格式）→清單、4-byte 小索引10→S→C7 無清單。
- e2e 22.5b/22.5c（C→S28）：擁有者裝備正例（S→C78/262＋DB row）、外來 id／槽位>12 忽略（零廣播、裝備保留）；22.5 公會測試修順序依賴（隔離執行亦綠）。
- `udp-claim-auth.test.ts`（A12）、compat6 改寫（`channel-handoff-observations` 批次時22、**現23**＝channelSessionId 標記批＋1 stale 測試、cross-role、monster、auto-register、e2e 負斷言）。

## 六、檔案狀態

- untracked（提交時需 `git add`）：`server/tests/password-storage.test.ts`、`handoff-rate-limit.test.ts`、`login-rate-limit.test.ts`、`opcode10-list-request.test.ts`、`monster-hit-observations.test.ts`、`udp-claim-auth.test.ts`、本報告 `AUDIT_INVENTORY.md`。
- stray `S` 已刪除。
- **沙箱再供給事故（本輪）**：`.git` 曾被換成全新 clone（HEAD 掉回 base `7ce85f0`、舊物件不在、`node_modules/` 消失）；工作檔全數倖存。復原＝`git fetch origin arena/aa97382c-bnb-tw-22` + `git reset --mixed 7bce6a5`（動 HEAD/index、不碰工作檔）＋`npm ci`；復原後全量199/0。遠端分支保有 `7bce6a5` 是唯一復原錨點。 **二次（本批中）**：`.git` 再被換成新 master clone（HEAD 再掉 `7ce85f0`、`node_modules` 再消）——同一復原流程再驗證：`git fetch origin arena/aa97382c-bnb-tw-22` + `git reset --mixed 7bce6a5` + `npm ci`，復原後仍 **29 entries（22M+7U）**、本批全部編輯（118 碼改/回歸測試/spec/生成器/README）俱在；`npm run check` 需於 `server/` 執行（根目錄無 `package.json`）。遠端 `7bce6a5` 兩次皆為唯一錨點。
- **沙箱再供給事故（第二輪，本日）**：HEAD 再次掉回 base `7ce85f0`（分支史僅剩1 commit、全檔變 untracked）。復原＝`git fetch origin arena/aa97382c-bnb-tw-22`（遠端 `7bce6a5` ✓）＋`git reset --mixed 7bce6a5`（動 HEAD/index、工作檔零接觸）→ 25 修改＋7 未追蹤（`AUDIT_INVENTORY.md`＋6 個測試檔）、`git diff --check` ✓、全綠維持。
- 現行 untracked（提交時需 `git add`）：`AUDIT_INVENTORY.md`、`server/tests/{handoff-rate-limit,login-rate-limit,monster-hit-observations,opcode10-list-request,password-storage,udp-claim-auth}.test.ts`。
- **沙箱再供給事故（第四輪，第二十四輪中）**：`.git` 再換新 base clone（HEAD 掉回 `7ce85f0`、分支史消失、`node_modules/` 再消、status 僅顯示4個目錄級未追蹤）——**工作檔全數倖存**（報告480行、A15/A17 落碼俱在）。復原＝`git fetch origin arena/aa97382c-bnb-tw-22`（遠端 `7bce6a5` ✓）＋`git reset --mixed 7bce6a5`＋`npm ci` → 36 項（29M+7U）、`npm run check` **210/0/45,192** 維持。
- **提交須使用者明示**。

---

## 七、三軸再交叉驗證（第二輪，2026-12-03）

> 方法：每項三獨立來源互證（機制掃描器 × decomp/spec 對讀 × 測試釘/第二掃描器）。本輪**修正本報告既有主張的過時位址與3 處矛盾舊述**。

### A. 缺失再驗
| 項 | 三重證據 | 判定 |
| :--- | :--- | :--- |
| C→S 覆蓋 **187/187** | catalog `c2s` vs 全 handler `case NNN:` 雙向掃描＝0 缺 0 多餘 × router 測試族 × 205 全綠 | ✓ |
| S→C 覆蓋 **245/245** | 初掃報缺5（78/228/229/230/262）＝**假陽性**（opcode 為參數：`buildEquippedSlotsPacketS2C78or262` 4 處、`buildZzangModeResultPacketS2C228to230` `/pm` 等 4 處）→ 修正掃（名內嵌 S2CN＋首參數）＝245/245 × built-but-not-in-catalog＝0 × e2e 斷言 S→C78/262 | ✓ |
| 功能未實作 | C→S117（`packet-router.test` 釘忽略＋無傷害）、C→S36（`security-observations` 釘「尚未開放」）、**獨立 `:3850` 商城埠直連入場停用**（`C→S38` fail-closed＝shop-social 第308行＋e2e 第5598行＋spec 第958/2636行＋README 第19行，第二十二輪補列）× catalog note × 本報告二.#8 | ✓ 已記錄 |
| subcommand 未決 第三輪22→**現0/140 ✅** | catalog `subcommands` open 語意全列＝零（第十七輪30→九批累收→**第三十三輪 S137×1 環標記定案→0**）；詞集＝尚未/待確認/待釐清/未專門處理/未完整確認/不能只依/不表示收到＋需驗證/未確認/未核實/不能證明；S126/127「等待確認」＝交易狀態名不計；187/245 聯集表與抽查表之包級註記不入此軸 | ✅ 閉環（本軸） |

### B. 疑慮再驗
| 項 | 三重證據 | 判定 |
| :--- | :--- | :--- |
| knownDisagreement **54**（C2S43＋S2C11） | catalog 全列 × 分類（非互斥）：開放語意面 **0**（第三十六輪：C36/C104/S242/S244/S245 五項收——**本軸閉環**）、安全停用4（C21/104/337/36）、保守 fail-closed3（C4/115/116）——重疊0、∪7、**史述47**（7＋47＝54 ✓）；邊界註：C27/C100/S127 KD 含待驗語句但行為已測試釘、歸史述 × 各有批次記錄/測試 | ✓ 全在案（**第三輪修**：舊「34 vs41」矛盾已正） |
| 程式面體質 | `as any`＝**0（src；tests 10 處 `json() as any` 斷言便利不計）** × catch＝**18 全良性**（17 try/catch＋1 promise；無靜默吞錯；**第五輪修**：舊「10」＝漏改殘留）× `console.warn`＝3 皆有意（Admin 無認證/decode/socket） | ✓ |
| 本報告三.#8/#9/#11/#12 | remoteAddress fallback `server.ts:78` ✓、鎖表零 admin 暴露 ✓、C→S3 exists oracle ✓、C→S27 無 primaryAccount/role 閘 ✓（各：報告主張 × 現行碼 × 測試/掃描） | ✓ 主張仍成立 |

### C. 硬編碼再驗
| 項 | 三重證據 | 判定 |
| :--- | :--- | :--- |
| 本報告四.A/B/C 表 | keyStr seeds ✓、`0x71b18589`/`0x5a` ✓、`LEGACY_PASSWORD_PREFIX` ✓、grid 40px/64×28 ✓、`BNB_*` env＝**14** ✓、test 文件 IP/300-600ms ✓（表×現行碼×掃描） | ✓ |
| IP/URL 面 | 公網 IP＝0 × 仅 bind/fallback/simulate-loopback × config 可覆寫 | ✓ |
| fuse `2700` | **已整頓（本批）**：`DEFAULT_CUSTOM_FUSE_MS=2700`×4（game-handler 解析預設×2＋world-state bot 爆炸時限/S→C138 建包）＋防彈跳150→`TIMEBOMB_PASS_THROTTLE_MS`；**錯引修正**：原報 anti-bounce 引 `game-handler:776/1063`（行在、碼不在：776＝itemTypeId、1063＝Time-Up 註）——實為 `world-state` `passTimebomb` 單點（spec :943/:2484 同值佐證）；值零變更、bare-2700 掃＝0、全綠 | ✅ |

### D. 本輪修正（三軸驗證抓出的過時/矛盾）
1. **「opcode4 註冊仍無速率限制」矛盾舊述 ×3**：spec `:835`、`:838`、生成器 `CONFLICTS[6]`（→catalog json）——與缺失5 批（login-role 閘＋`registerAttemptsByIp`）及 README:13/21、spec:175 矛盾 → **已改**為「opcode4 已有閘＋預算；仍無者＝opcode3/32 等」並再生 catalog（第四十六輪更正：opcode3 已由 A17 註冊預算把關、32/47 純回顯——現行 spec/README/生成器三面已同步）。
2. **本報告行引用漂移 ×3**：`:117` auth-handler `1001/1007→1017/1023`、`:108` scrypt 文件位 `README:17/spec:1636→README:24/spec:172`、`:109` 鎖常數位 `spec:821/824/833/836→spec:835/838`。
3. 驗證基線：`npm run check`＝**205/0/45,086**、`--check` ✓、`git diff --check` ✓。
4. **fuse/防彈跳具名常數批**：`DEFAULT_CUSTOM_FUSE_MS=2700`×4＋`TIMEBOMB_PASS_THROTTLE_MS=150` 落地（world-state 常數區，值零變更、bare-2700＝0）；anti-bounce 錯引（game-handler:776/1063 行在、碼不在）改正為 world-state `passTimebomb` 單點；catalog 因行號平移再生（opcode1 舊名等累積差異一併入帳）→ `--check` ✓、205/0 全綠。
5. **遊戲權威時序/機率先行溯源批**：4500＝CA `005066B0` ctor field+4／`sub_5072AE` 門檻／`sub_507363` 3×1500 倒數 同值族（映射待實機）；respawn2500/shield5000-3000-2500/rabbit100/timebomb-transition2500＝伺服器權威（spec:2472/:2473、`#91` 註、狀態機）；掉落58%＋分佈＝我方表、CA 零命中 → **新增三.#13／B18 一致性疑慮**；`runs<32` 錯標改正＝S→C173 地板 RLE 上限（CA `sub_4EE764`＝100-cell）；四.D「逐項溯源」候選結案（餘「開 env」＝裁量）。
6. **spec §1.3 PE 雜湊呼叫路徑驗證批**：三路閉合（C→S6 a2/a3＝`CFxApp[222/223]` 啟動一次性 `sub_5CFCB5/sub_5CFD3A`；C→S14 第二欄＝`CMemoryWatcher[6]` 即時值 ctor＋500ms 重算；`sub_5CF937` PE Header＝本地補丁器 `e_lfanew-4` 寫/驗、無網路）＋`sub_5CFAE0`→`CFxApp[224]` 基線（比對點未追）；四常數 literal 全掃零命中 → **值歸因仍推定**；spec §1.3 行內改寫（行數不變 2638、零平移）→ 205/0 全綠。 **閉環補驗**：`sub_5A3320`/`sub_5A2D59` 自檢（PE Header `sub_5CFB7F` 失敗→`ErrCAVirus`；合併 `sub_5CFC45` 失敗→`CFxApp[208]`）→ 讀者 `005ACB07:399954` `dword_92AAEC+832`≠0 → `CreateProcessA("NewPatcher.exe")`＋`PostQuitMessage`（強制更新）；slack 寫者 `sub_5CFB29/5CFBEF` CA.exe 零呼叫；`CFxApp[224]` 全檔無讀者＝write-only 殘留。 **四常數實算批**：工作區 `CA.exe` 本体重現 `sub_5CF7E1`（`dword_91E740[128]` 權重、file off `0x51E740` 抽表）→ PE Header `file[0x138:+0x800]`＝`0x3A05FCB7`✓、`.text` raw＝`0x573479B4`✓（`sub_5CFD3A` 的 `+1024`＝**dword 縮放→0x401000**、RegionSize `0x3A1000`）、三段和＝`0x84D8653C`✓（`0x573479B4+0xCF175D11+0x5E8C8E77`）、`.text` 頁對齊總和 951,296 words＝`0x1F00D138`✓——**四值全 MATCH、值歸因結案**；`sub_5CF899` 段名配對（`.tex/.rda/.dat` 雙 u32）＋`PointerToRawData=v8+5/SizeOfRawData=v8+4` 亦實證。spec §1.3 行內改寫（行數不變2638）。
7. **報告引用完整性稽核＋防護測試批**：抽取本報告全部 `檔:行` 引用（54 筆／34 唯一＝當下值；現62/36 見九）全數解析——**0 越界、1 漂移**（`world-state` `verifySessionToken` 因常數批 +5 平移 `:380→:385`，已修）；`spec:835/:838` 長行全文複驗（鎖常數＋opcode4 句在位）、`db/database.ts:597` 路徑實證。固化為 `opcode-catalog.test.ts` 新 describe「audit inventory citation guard」（全引用存在性＋≥50 筆防呆＋12 條關鍵內容釘）→ `npm run check`＝**207/0/45,155**（+2 tests、+69 expects；本行文字使 per-match 釘 +2）
8. **未決標記全倉掃描批**：spec/README/報告 `推定|未驗證|待核對|待確認` 共 51 處分類（當下值；第七輪同詞重現 48＝spec15+README13+報告20、後續輪次增刪）——**已解未回寫 1 處**：`spec:835`「其用途與值必須追蹤呼叫者」→ 行內改寫為已驗結論（§1.3 `a2/a3`＝`CFxApp[222/223]` 啟動雜湊、常數已實算），行數不變 2638；其餘 50 處＝真封閉（實機/語意/停用警語/歷史記錄）逐一覆核維持；`spec:835` 尾引用 `channel-handoff-observations.test.ts` 實檔存在 ✓。。

---

## 八、第三輪總表再驗證（2026-12-03，「仔細再三交叉確認」令）

| 軸 | 重掃結果 | 判定 |
| :--- | :--- | :--- |
| A 缺失 | 覆蓋 **C2S 187/187、S2C 245/245** ✓；knownDisagreement **54** ✓；subcommand 第三輪22→**現30/140**（第十七輪全列實算，A7 分佈刷新）✓；C36 拒絕 ✓；337＝`return true`（`shop-social-handler.ts:2025`）✓；admin 鎖表零暴露 ✓ | 總數維持，**A6 補列 C114**（13 項枚舉原漏）、A7 分佈刷新 |
| B 疑慮 | `as any`**0（src）** ✓；catch **18**（17 try/catch＋1 promise）逐站抽讀全良性有意（原記錄10＝舊計數法，已更正）；warn **3** ✓；`world-state:385`/`strict:13`/`server.ts:78` 釘在位 ✓；B18 decomp 常數 **0** 命中 ✓ | 總數維持，**B16 計數更正10→18** |
| C 硬編碼 | env=**14** ✓；bare-**2700=0**（常數化後）✓；fuse/throttle 常數在位（6/2 用點）✓；公網 IP 掃**空** ✓；keyStr/XOR/grid/legacy 常數在位 ✓ | 總數維持，0 缺陷 |
| 基線 | `npm run check` **207/0/45,161**、catalog `--check` ✓、`git diff --check` ✓ | 全綠 |

**第三輪修正 6 處**：① A6 枚舉補 C114；② A7 分佈刷新（22 總數不變）；③ B16 catch 計數 10→18；④ **B15/七節 分類算術矛盾**——舊「史述34」（B15）與「史述41」（七節）互斥且13/4/3 有重疊5 非合法分割 → 正解「∪15＋史述39＝54」三處回寫；⑤ A14 測試數 205→207；⑥ 頁眉輪次、頁尾過期基線（199/44,955→207/45,161）。
**完整性補掃（本輪）**：TODO/FIXME＝0（HTML placeholder 屬 UI 提示）；sub 語意掃全欄位複驗＝22 不變（S126/127 name「等待確認」為交易狀態名、`待確認` 子串誤配已排除）；`console.log`×11＝index.ts 啟動橫幅/關機訊息（有意）；`process.exit(0)`＝SIGINT/SIGTERM 優雅關機；section二 8 項↔總覽 A 映射完整（1/5/6/7 為已結案留痕）；B 表18 項算術（11設計＋3已解＋4警訊）核合。

---

## 九、第四輪：內容級引用複核（2026-12-03）

方法：守衛同款正則提取全報告引用 **62 匹配／36 唯一**（全數存在 ✓）→ 逐條「報告語境 vs 實際列內容」人工語意審 → 無鍵簡寫第二錨（形如 `A:123/:456` 之456、e2e/生成器簡寫列號，守衛不覆蓋）全數補驗。

結果：
- **語意吻合**（含長行尾段關鍵詞複驗：限速常數、rngSeed 本地生成、150 防彈跳、S→C159 權威、58%/28/54 分佈、4500 溺水/結算列、時序簡寫＝724/880/904/931（game-handler盾列）與1294（world-state timebomb 列）、2083/1980（world-state 4500 門檻）等）。
- **修正 5 錨（第四輪）**：① section一 row16 規格643→**644**（opcode28 裝備列）；② row17 規格654→**655**（opcode44 任務列）；③ row18 finding 708→**709**（與同列修復欄一致、118 列現位）；④ row17 e2e 7050/3326→**7084/3357**（44/301 實際發包列）；⑤ 114 批 e2e 5013/7242→**5019/7248**（兩處114建包列，全檔恰2處）。
- **語意澄清2處**：fuse 列 anti-bounce「776/1063 不存在」→「行在、碼不在」（776＝itemTypeId、1063＝Time-Up 註，全檔2031列）。
- **誤配排除**：S126/127 name「等待確認」＝交易狀態名（`待確認` 子串誤配）——A7＝22 不變。
- **守衛盲區記錄**：無鍵簡寫第二錨與 e2e/生成器簡寫不受存在性守衛 → 本輪已全數人工補驗（1023/199/2484/838/2573/2455/2468/633/85/21/824/2473/924/649-651/724/880/904/931/1294/2083/1980/88-92 等全 ✓）。
- **留痕不改**：Wave 歷程166/166、各批當時基線（205/199 等）、15 處漂移舊位＝歷史記錄。

---

## 十、第五輪：結構完整性與頭條數字新鮮重掃（2026-12-03）

- **結構**：章節序號一~十完整；section一列1–26 無缺口/重號、section二項目1–8、section三項目1–13、section七.D 1–8 皆連續。
- **頭條數字 fresh 實算（全吻合）**：catch＝**18**（src catch 子句17＋promise `.catch`1）✓；`console.warn`＝**3** ✓；config env＝**14**（config.ts BNB_* 讀取點恰14）✓；TODO/FIXME＝**0** ✓；`process.exit`＝**1**（優雅關機）✓；`console.log`＝**11**（啟動橫幅/關機訊息有意）✓；測試檔＝**25** ✓；公網 IP＝**空**（僅文件保留區 203.0.113/192.0.2/198.51.100 與無效 octet 測試字面）✓；bare-2700＝**唯一字面命中即常數定義行**（掃法排除定義）✓。
- **修正 1 處（第五輪）**：section七「程式面體質」列 catch＝**10→18**（B16 於第三輪已改、此列漏改——報告內第 4 個數字矛盾）。
- **scope 澄清 4 處**：`as any`0 → **`as any`0（src）**（tests 10 處 `json() as any` 斷言便利、不計）——B16、方法行、section七 該列、section八 B 疑慮列同步加註。

---

## 十一、第六輪：分項計數核對（2026-12-03）

- **runner 每檔權威值**（bun 日誌逐檔 (pass) 加總）＝**207** ✓ 與報告基線全合；報告所有批次總數（199/200/205/207 等）＝各批當下 runner 值、歷史留痕正確。
- **section五 括號核對**：password-storage **8** ✓、handoff-rate-limit **6** ✓、opcode10-list-request **3** ✓；兩處批次後漂移已加註現值——login-rate-limit 批次時3→**現4**（一.#22 opcode4 預算＋1）、`channel-handoff-observations` 批次時22→**現23**（channelSessionId 標記批「新增 stale 測試」＋1，diff +9/−8 淨+1 吻合）；一.#13 同步加註「現4」。
- **git status 全合**：實際 **33 項（26 modified＋7 untracked）**＝總覽宣稱 ✓；untracked 7 檔與 section六「現行 untracked」清單逐一相同 ✓（「25修改＋7」「29 entries」＝事故當時歷史值、留痕不改）。
- **計數法註記**：純 `test(` 正則在「測試名含 URL」之檔會低計（例：parser 實17／正則7）——一律以 runner 為準；報告全程採 runner 總數 ✓。

---

## 十二、第七輪：內部交叉引用完整性（2026-12-03）

- **數字引用全對靶**：`一/二/三.#M` 共20 種（20 distinct 目標）＋`本報告N.#`×4＋`缺失N`/`疑慮N` 裸稱——除1 處誤指（下）全數指向存在且語意相符的項目；`一.#11`（shop C→S31 補測）/#12（spec §2.5 補節）↔ section二#7/#6 互鏈 ✓；`疑慮2/3`↔ section三#2/#3（已解、互見一.#13/#14）✓；`缺失5批`（Context B＝opcode4雙缺批）↔ section二#5 ✓。
- **字母子節引用**：`四.A/B/C/D`×21、`七.D`×1——section四 A~D、section七 A~D 標題全在 ✓。
- **KD 分拆實算**：catalog `knownDisagreement` → c2s＝**43**、s2c＝**11**、udp＝0，合**54** ✓（與「C2S43＋S2C11」全合）。
- **section二#8「spec13 處」重現**：A7 詞集（尚未/待確認/待釐清/未專門處理/未完整確認/不能只依/不表示收到）掃 spec＝**13**（12 尚未＋1 未專門處理、恰13 行）✓。
- **引用現值複測**：守衛正則＝**62 匹配／36 唯一**不變（證明九/十/十一 三節零鍵控漂移、expect 恆 45,161）✓；stray `C`/`S` 檔＝0 ✓。
- **修正 1 處（第七輪）**：section四 空密碼列「裁量（缺失5）」→「**C17** 裁量項」——section二#5＝opcode4雙缺（role閘＋限速）、不含空密碼政策，原係誤指；C17 本就追蹤該不一致 ✓。
- **現值加註 2 處**：一.#7 引用稽核「54/34」加「當下值、現62/36 見九」；一.#8 標記掃描「51 處」加「當下值、第七輪同詞重現48」。

---

## 十三、第八輪：無鍵簡寫引用100%補完（2026-12-03）

- **提取分類**：全報告 backtick 裸 `:NNN` 與 word`:NNN` 形——⑴ 歷史漂移舊位（15 處漂移清單、平移舊側 2417/2613/2558/2587/2593、報告自指舊行 108/109/117、README 舊位）＝留痕免驗；⑵ **現行錨 23 個全實讀**。
- **21/23 吻合**：spec 339（109 尾計時）/700（109 五建構）/706（115 已定案）/742（255 無建包）/773（301 空形）/837（10 索引·短格式）/624·626·639（1/3/18 列）/255·265（MTUDP 對）；生成器 415（109 wire）/534（139 mode0）/480（301）；e2e 2389（偽造115）/2415（鄰格註解2413-14 在位）/3657（Step C timebomb）；monster 83（115 送包）；strict 13（consumeStrict）✓。
- **修正 3 錨（第八輪）**：① 115/116 批列 `:2432`→**`:2434`**（Server PvE 傷害解讀詳行；原指坐騎142 列）；② 同批 `:2628`→**`:2630`**（changelog 項21 PvE 傷害防呆；原指測試節）——平移記錄列同步正（前兩錨當下誤+2、後三錨 2573/2602/2608 本對）；③ runs<32 列 `:1593`（**空行**）→**`:1121`**（S→C173 列含 `0x4EE764` ✓）。

---

## 十四、第九輪：映射·樹·證據·抽樣全驗（2026-12-03）

- **C1–C19 ↔ section四子節映射：19/19 ✓**（C1-7→四.A 協定固定、C8-11→四.B 刻意固定、C12-16→四.C 可調未開、C17-19→四.D 可疑硬編碼——逐項關鍵詞在宣稱子節全命中）。
- **C3 預設埠**：宣稱 3838-3841/3850 ↔ config 實值 gateway TCP/UDP 3838/3839、channel TCP/UDP 3840/3841、guild 3850（admin 預設 -1 不計）✓。
- **catalog evidence：327/327 有效 ✓**（repo 內路徑之 start/end 行界＋anchors 於範圍內全數命中；CA.exe.c 外部檔不計）。
- **spec §9.1 目錄樹**：47 條目→碟 **47/47 存在** ✓；碟→樹差4＝⑴ admin 輔助檔2（context、room-control-types）**已註於同列註解**（「型別在 room-control-types.ts」「context.ts 依賴注入」）實質在案、⑵ 生成產物2（OPCODE_CATALOG.md、package-lock.json）合理省略——「與實作同步」成立 ✓。
- **A/B 抽樣（未驗列）全吻合**：A1＝game case117 註「remains unimplemented」＋router 測試「ignoring unimplemented game-stage 117」/「do not cause damage」 ✓；A2＝auth case36 回「密碼變更功能尚未開放」 ✓；A5＝slash「部分管理指令已停用」＋「只有房主可以使用天梯配對」＋disabled 註 ✓；A9/A10/A11/A16＝實機/審計佇列項（無可證偽句）✓；B9＝admin 驗證檢查0＋CORS `*`（admin context 檔） ✓；B10＝keyStr＝streamEncrypt 擾動＋KEY_STR_SEEDS ✓；B14＝生成器31 註「全 .text 無任何呼叫點…死碼」 ✓。
- **本輪零缺陷**（無修正項）。

---

## 十五、第十輪：文件化位置與節引用全驗（2026-12-03）

- **四.C 表5列「文件化位置」逐項實核全合 ✓**：⑴ scrypt＝README 第24行（N=8192/r=8/p=1 逐字）＋spec 第172行（scrypt 格式列）；⑵ HANDOFF/LOGIN 10/60/60＝README 第8行（60 秒內10 次→鎖60 秒）＋**spec 第835/838行**（兩長行後段含「同規格10 次/60 秒→鎖60 秒、常數 LOGIN_*」與「相容與嚴格模式初次交接皆另有 per-IP 失敗鎖定」）＋生成器 CLIENT_AUDIT[6/2/11/33]（[2/11/33] 含 LOGIN_* 限、[6] 全文2239 字含 HANDOFF/10次/60秒）；⑶ fail-open1024＝README 第8行＋code 註解＋測試 ✓；⑷ verify 格式邊界＝code 註解 **「defence against a tampered row」**（database 驗證函，N冪/r≤16/p≤4/salt32/hash64）＋**spec 第174行「防被篡改列把驗證變成 DoS」逐字**＋password 測試 tampered fail-closed ✓；⑸ env 面14＝config.ts ✓。
- **節交叉引用**：section一→二.#1 ✓、section七→三.#13/#8＋二.#8＋四.A/四.D ✓、section二/五/六/八＝無跨節引（獨立表）✓、零總覽 A/B/C→四.X＋三.#11/#12（前輪已驗）✓。
- **「44 S→C/25 C→S/6 UDP/0x8xxx」總數線索**：報告與 spec、全倉 md/ts/py/json **皆無此句**（非現行報告主張，線索作罷）。
- **本輪零缺陷**（無修正項）。

---

## 十六、第十一輪：權威時序·A/B 證據·CA 反編譯錨全驗（2026-12-03）

- **C18/四.D 遊戲權威時序列 6 錨全合 ✓**：spec 第2472行（生存戰 S→C159 廣播）、spec 第2473行（抓兔戰含 `0x00523C6A`＝CA sub_523C6A 互證）；game-handler 第134行＝shield 5000、第736行＝救援完成盾 3000、第892行＝救援0xC 短盾2500、第916行＝針0xE 2500、第943行＝復活短盾2500＋world-state 第1294行＝timebomb transition 2500——**無鍵五盾錨歸屬 game-handler 定案正確**（第四十六輪交叉驗證重錨：五盾原724/880/904/931 因後續輪次加行 +12 漂移、timebomb 錨原誤掛 game-handler 檔，現值全實核）。
- **A10 證據**：`opcode10-list-request.test.ts` 檔案實存（empty/str/idx 三形狀＝雙包容）✓；二.#1 decomp 錨於 **CA.exe.c 在場實核**：行404501-404505＝`CWebLoginProc` ctor 體 `dword_974D80 = ArgList…`＋`*ArgList = &vftable`、行404512＝`7C2154 CWebLoginProc vftable`（ctor :404504/vtable 7C2154 逐字）✓；`dword_92E2E8`、`sub_4B94A6`、`sub_4BDBF5` 皆在檔 ✓。
- **B1**＝三.#1（NAT 鎖定「無例外/allowlist 機制」逐字）✓；**B2**＝三.#4（「低於 OWASP 建議（2^17）」逐字）＋README 第24行/spec 第172行（前輪）✓；**B4**＝auth-handler 第778行 `const reentry = session.accounts.length > 0` 逐字＋三.#6 ✓。
- **B11–B13 合併列**：CPU-DoS（登入鎖定）✓、空密碼建帳（拒絕）✓、shop C31 測試＝`cross-role-auth-observations` 第96-101行「the shop socket ignores it」逐字 ✓。
- **過期線索閉案**：e2e 行4674/4677 與「44 S→C/25 C→S/6 UDP/0x8xxx」均不在現行報告（非主張）。
- **本輪零缺陷**（無修正項）。

---

## 十七、第十二輪：四.A/B 位置欄與四.D 殘項（2026-12-03）

- **四.A row2 修正1（第十二輪）**：原「opcode 號、預設埠 **3839/3840/3841/3850**｜`config.ts` **SERVER_DEFAULTS**」兩誤——⑴ 漏3838（SERVER_DEFAULTS 實含 gateway TCP 3838）而3839/3841 非 SERVER_DEFAULTS 成員（＝`tcp+1` 派生於 createDefaultConfig）；②「opcode 號」實居 `protocol/opcodes.ts`（config 僅 CLIENT_VERSION/PE_CRC）。改為「opcode 號（`protocol/opcodes.ts`）、預設埠 `3838-3841/3850`｜`config.ts` SERVER_DEFAULTS（3838/3840/3850）＋UDP `tcp+1` 派生（3839/3841）（`BNB_*_PORT` 可覆寫）」——與 C3（`3838-3841/3850`，第十輪已核）對齊；6 env（GATEWAY/CHANNEL/GUILD/ADMIN×TCP/UDP）在 config 實測 ✓。
- **四.B 4列全合 ✓**：`LEGACY_PASSWORD_PREFIX = "BnB_TW_V22_Salt:"` 逐字、`^[0-9a-f]{64}$` 逐字、`resolveChannelHandoffAccounts`（外部呼叫者僅 db 測試、handler 零呼叫）、`canClaimUdpUid` loopback 三式（127.0.0.1/::1/::ffff:127.0.0.1）逐字。
- **四.D 殘項全合 ✓**：網格195＝13×15（game-handler 證明注釋「195 =13 x15 = whole grid」＋asset floorGrid 195＋types client cap195；42B＝`630*row+42*col` decom 步長、40px/64×28 前輪自檢 ✓）；掉落表＝world-state 第969-970行 `Math.imul(rngSeed ^ (cellIdx * 0x9e3779b1), 0x85ebca6b)`＋`hash %100 <58` 逐字（分佈閾值同段）；防彈跳150＝`TIMEBOMB_PASS_THROTTLE_MS` 具名常數（「150ms anti-bounce cooldown」註）✓。
- 修正僅 row2 一列、無鍵措辭、check 零漂移。

---

## 十八、第十三輪：section二/五/六 全驗（2026-12-03）

- **section六 檔案狀態現行主張 ↔ git status 逐字 ✓**：33 項＝26 modified＋7 untracked；untracked＝報告本體＋6 測試檔（password/handoff/login/opcode10/monster/udp-claim）單精確；歷史復原記錄（29 entries、25+7）＝當時值留痕。
- **section五 測試覆蓋全合 ✓**：password-storage **8 測試名逐字**（per-account salt／legacy 透明升級／fail-closed／ban 先行／變更密碼／預設密碼／**空密碼拒絕**／tampered fail-closed）；handoff-rate-limit **6 名逐字**（狀態機／十次鎖定／成功清零／direct 分址／strict 消耗路徑／keyStr seed 守衛）；login-rate-limit **4 名逐字**（預算分離／opcode2 鎖前不碰 scrypt／11/33 gate／opcode4 獨立預算）；opcode10 **3 名逐字**（empty/str→清單、小索引→redirect）；udp-claim＝A12、observations 現23、cross-role8、monster1、auto-register3（計數釘，bun 日誌權威）✓。
- **e2e 22.5b/22.5c 實讀＋隔離實跑 ✓**：`22.5b C->S 28 owned-item branch equips (S->C 78/262, DB row set)`、`22.5c …non-owned non-guild id is ignored (equips preserved, no broadcast)` 逐字；**隔離執行 `bun test -t "22.5"`＝3 pass/0 fail**（「順序依賴已修、隔離亦綠」實證）。
- **section二**＝8 編號項結構在（headline「缺失17」＝零總覽 A 軸17列，第九輪已驗）。
- **本輪零缺陷**（無修正項）。

---

## 十九、第十四輪：section三/一 抽核與 CA 互證（2026-12-03）

- **三.#8 逐字 ✓**：`server.ts` 第78行＝`socket.remoteAddress || \`unknown-${sessionId}\``（第四十五輪修後現值）；三.#1-7/#9-13 前輪已驗或本輪掃過 ✓。
- **section一（26列表）抽核**：row16 CA 錨 `sub_59B5A2`（C→S28 唯一建構）在檔 ✓；row17 CA 錨 `CQuestWnd::sub_551AE2`（行317869-70）在檔＋第六章表（spec 第655行）已用 `0x00551AE2` ✓；row19 CA 錨 `sub_50B6D7`/`sub_5099A2` 在檔 ✓；row25＝crc 舊錯址 `0x006967D0/0x00696AC0` **全清0**、`sub_668E80` 在位 ✓；row26＝`sub_4EA340` 殘留0、`sub_4EA34D` 在位 ✓；row1 `spec 第821行`＝**歷史行位**（§2.5 增行前基準，section一 慣例＝當時記錄勿改）、其陳舊句「未限制嘗試次數」spec 全文0 殘留、修文「皆受 per-IP 鎖定」在位 ✓。
- **❌→✅ 本輪缺陷1（spec 檢核清單漏修）**：`spec 第2597行`（§9.4 開發與測試檢核清單）仍寫 **`CQuestDlg`＋`0x0055297E`**——CA.exe.c 全檔 **兩者零命中**（`CQuestDlg`=0、`55297E`=0；真址 `551AE2` 有）；row17 批僅修第六章表、漏此第二處。同位改為 **`CQuestWnd`＋`0x00551AE2`**（與 code 註 `auth-handler` case44 現行註、第六章表一致）；同行其餘主張實核全合（`claimQuestReward`＋`S→C186`／`S→C248` 皆實發）。
- 修正 spec 同位替換、行數 **2638 不變**、guard 零漂移。

---

## 二十、第十五輪：多位置修復完整性掃（2026-12-03）

- **方法**：對前批已修缺陷，全倉掃其「舊錯 token」，逐一判定〔殘留斷言✗〕vs〔「先前誤引」修正註記✓〕。
- **判定為修正註記（免改）**：`0x0055297E`×生成器2＋JSON2＋MD2＋auth-handler1（皆「先前註解誤引不存在的…」句式）；`u32×2`×生成器/JSON（「原按…已改為」句式）；`sub_4EA340`/`sub_5CDCD3` 殘留＝0 ✓；crc 舊址 `0x006967D0/0x00696AC0` 殘留＝0 ✓。
- **❌→✅ 本輪殘留4（前批掃描範圍僅 src+tools、漏 spec/tests）**：⑴ spec 第2487行 `sub_4F934D`（S→C178 建包器，CA 全檔不存在）→ **`sub_4F88AD`**（CA 行239049 banner＋room-handler 現行註）；⑵ spec 第2575行 `CLobbyStage::sub_4C7B10` → **`CLobbyStage::sub_4C77C2`（內含 site `0x004C7B10`）**（CA 行196861 banner＋shop-social 現行註同式）；⑶ e2e 註 `sub_4F934D` → `sub_4F88AD`；⑷ e2e 註 `CQuestDlg` → **`CQuestWnd`**（CA 全檔 CQuestDlg=0）。四處皆註解/文件層、零行為。
- **其餘前批修復完整性 ✓**：row18（118）spec 第342/343/709/926 行「已更正/不成立/已定案」全在；row19（146）spec 第943行「已定案：…非剩餘毫秒」在；「待確認/待核對」存量僅 spec 第1347行＝A12 合法開項（實機待驗）（生成器114「待審核」已於第三十四輪結案、不再為開項）。
- 修後 spec **2638 行不變**、guard 零漂移。

---

## 二十一、第十六輪：section一 其餘前批修復面補掃（2026-12-03）

- **row2 ✓**：`resolveChannelHandoffAccounts` 註＝「retained for database-layer tests…**It does NOT authenticate a handoff**」（舊「preserves handoff auto-registration」0 殘留）。
- **row3 ✓**：world-state 鎖定註（第1815-1820行）逐路徑寫明「Counts: every disconnect inside the initial-handoff admission block…**does NOT count**: role/stage gates、read-loop truncation、strict PE-CRC mismatch、re-entry、successful admissions（clear）」——與修復宣稱逐字合。
- **row4 ✓**：`failureLockoutKey`（第213-215行，`::ffff:` 前綴剝除）＋註「shares one entry with the plain IPv4 form so the same source cannot split its failure budget」；**三方法統一**（is/record/clear 第218/230/258行）；雙測試共享/清除斷言在（handoff 第72-77行「IPv4-mapped…shares the plain-IPv4 entry」、login 同式）——報告 row4 用當批舊名 `handoffLockoutKey`＝歷史記錄勿改慣例。
- **row8 ✓**：cross-role 舊句「deliberately NOT role-gated」0 殘留、現句「C→S31 now carries the same login-role gate as 2/11/33」在。
- **row22 ✓**：case4 `if (session.role !== "login") return true;`＋`registerAttemptsByIp` 獨立預算註在；world-state 另見 LOGIN 分預算註與 register count-every-attempt/no-clear 註（rows13/22 併驗）✓。
- **結構件 ✓**：§2.5 標題（spec 第170行）、流程圖勘誤段（spec 第323行「流程圖勘誤（依後文已驗證證據）」）、根目錄 stray `S` 已不在。
- **row6 ✓**：fail-open1024 測試在（handoff 第82-83行 填1024→斷 size）；`recordAuthFailure` 內建 cardinality 閾界註在。
- **本輪零缺陷**（無修正項）。

---

## 二十二、第十七輪：subcommand 觀察未決全列實算（2026-12-03）

- **方法**：`opcode_subcommands.py`（observation 真源）140 條 observation **全列分類**——先寬正則候選30、再對餘110 掃 hedge 詞（推測/假設/未知/尚不/仍需/待查…）**零漏**。
- **❌→✅ 缺陷1（A7 計數過窄）**：報告原「觀察未決 **22/140**」（C117×6/C72×3/S149×9/C298×2/C146×1/C100×1）＝第三輪標記集漏詞——**現全列實算30/140**：＋**S107×4**（需驗證/未確認/意義未確認）、**S137×2**（未核實/用途未確認）、**S243×1**（不能證明公會名冊路徑）、**149 補第10**（兔子與元件4兩條 type4 疑義各計）。四處同步：A7 列（現值）、方法行、section八 列（第三輪22→現30＋漏詞明細）、section十 列（同批註式）。
- **誤排除維持**：S126/127 name「等待確認」＝交易狀態名，非 observation 未決（原註保留）✓。
- 修後 report 內「22/140」僅存於「第三輪22」之歷史批註語境；無鍵措辭、guard 零漂移。

---

## 二十三、第十八輪：spec 章六/七 opcode 集 ↔ catalog 全對比（2026-12-03）

- **方法**：抽取 spec 第六章（C→S 舊索引，行613-973）與第七章（S→C 目錄，行974-1407）全部表格 opcode id，與 catalog `c2s`/`s2c` 集雙向差集。
- **結果全解、零缺陷 ✓**：
  - 章六＝**183 列** vs catalog **187** → 差集恰 **[15,47,124,319]＝catalog `inSpec:false` 集**（n=4 精確相等）；
  - 章七＝**242 列**（與標題「242 項」內部一致）vs catalog **245** → 差集恰 **[55,131,287]＝`inSpec:false` 集**（n=3 精確相等）；
  - spec-only 雙向皆 **0**（spec 無 catalog 外 opcode）。
- **7 項結構完整**：c2s15＝server-manual＋serverCases（auth-handler 第672行）；c2s47＝**clientEvidence CA 行151578-88＋clientAudit sources 錨**（真客戶端建構、僅 spec 表未列）；c2s124/319 同為 server 案例型；s2c55 NoopAck＝server-builder（合成）；s2c131＝game-handler 第154行實發 broadcast；s2c287＝server-builder——**`inSpec:false` 旗標即 catalog 對 spec 差異之自文件**，非漏。
- **報告主張不受影響**：「覆蓋 C2S187/187、S2C245/245」＝雙向掃描基準（非 spec 對齊宣稱）✓；章七「完整242」＝其自身表列數內部一致 ✓。
- **本輪零缺陷**（無修正項）。

---

## 二十四、第十九輪：子碼集與 UDP 集交叉核（2026-12-03）

- **spec 顯式子碼數宣稱 ↔ catalog 分佈：全對 ✓**
  - `C->S 113`＝**16 子碼**（spec 行343）↔ catalog C113=16 ✓
  - `C->S 118`＝**恰4建構**（spec 行342/709）↔ catalog C118=4 ✓
  - `C->S 119`＝**全5組 u16 子指令** ↔ catalog C119=5 ✓
  - `S->C 144`＝**全16子指令 (0x0..0xF)** ↔ catalog S144=16 ✓
  - `C->S 146`＝**6種 sub_op**（spec 行938）↔ catalog C146=6 ✓
  - `udpOp = 0..4`（5組）↔ catalog udpP2p=5（op0-4）✓；probe op2/5＝spec §3.2(2) 獨立探測段 ✓。
- **S126/127＝18 狀態三方合 ✓**：catalog 狀態名（1-18 中文）↔ server 實發 Ex* 碼（1 ExUnlocked、15 ExExceededLimit、17 ExIllegalLucci——room-handler 實碼）↔ spec 註（行2427 `S->C127 [u8(17)] "ExIllegalLucci"` 逐字）。
- **其餘組無矛盾 ✓**：C100=[0,1,2,3,5,255]（spec 行2427-28 含3/2/5＋handler「無專用5分支」註）；S107＝[0,0,1,1] 雙 selector（spec 雙接收函式語境）；C72=[0,1,2]、S137=[0,1,2]、S183=[1,2,3]、S242=[10..17]、C273=[0,1,2,4]、C298=[0,1]、C109=[0,1]——報告對這些組無顯式數量主張、catalog 結構自洽。
- **本輪零缺陷**（無修正項）。

---

## 二十五、第二十輪：env 面與生成器輸出面（2026-12-03）

- **config `BNB_*`＝14 ✓**（ADMIN_PORT/AUTO_REGISTER/BIND_HOST/CHANNEL_PORT/CHANNEL_UDP/CLIENT_ROOT/GATEWAY/GATEWAY_UDP/GUILD/PUBLIC_IP/SQLITE_PATH/STRICT_CHANNEL_HANDOFF/STRICT_PE_CRC/UDP_DATAGRAM_MODE）——C16「共14、scope=config.ts」精確。
- **README 覆蓋 config14＝14/14 ✓**；另多2名＝`BNB_LOGIN_TCP_PORT`、`BNB_MULTISVR_OUTPUT_PATH`——**實存工具相容變數**（`gen-multisvr-ssd.ts` 第8/17行使用＋`config.test.ts` 第83-89行釘測＋README 第112行明註「舊工具相容變數」）——不與 C16 矛盾（scope 異）。
- **生成器輸出面 ✓**：單一管線（讀 spec＋`opcodes.ts`＋CA.exe.c＋`opcode_subcommands.py` → 寫 JSON＋`OPCODE_CATALOG.md`）；**`--check` 同驗兩檔新鮮**（`files={JSON_FILE, DOC_FILE}` 逐字比對），`npm run check` 每次皆跑 → MD 不可能漂。
- **本輪零缺陷**（無修正項）。

---

## 二十六、第二十一輪：CA 宣稱實算與 §5.2 分層核（2026-12-03）

- **CA 宣稱逐位精確 ✓**：函式 banner 全檔數＝**26,982**、位址範圍＝**0x401000..0x7A1B60**——`CLIENT_AUDIT[31]`「26,982 函式、0x401000–0x7A1B60」**逐位吻合**。
- **spec §5.2（十九組 CStage VTable）分層核**：
  - **列數19＝標題 ✓**；`OnTunnel` 共用 `0x52A23C`＝CA `sub_52A23C` 實存 ✓；**`OnPacket` 欄16/19 在 CA**（含類別全名吻合如 `CChatStage::sub_4B0A63`、`CPrepareStage::sub_4DCF07`）。
  - **`主 VTable VA` 欄＝開放觀察（spec 側、報告零涉及）**：19 個 VA 中 CA 可驗者僅 `0x007BEF34`（＝CUserMarketStage，吻合 ✓）；**`0x007B27AC` 衝突**——spec 歸 `CStage` 行，但 CA ctor 體 `*(_DWORD*)this = &vtable__CChatStage`（＋slot43 `CChatStage::vftable`）實證其為 **CChatStage 主 vtable**；餘17個 VA 全檔零命中（(RTTI) 源＝完整 IDB/傾印，**不在工作區**）；`CReplayStage/CRoomStage/CShopStage` 三類名 CA 亦全無（Replay 位址5572CC＝`nullsub_8` 空覆寫可合理）。
  - **影響面**：該欄 VA 僅出現於 §5.2 表內（全 spec 無外部引用）、**報告引用＝0** → 無報告主張受損；修正需 RTTI 源（不可得）→ **記錄為開放觀察、不妄改**。
- **附核 ✓**：catalog `inRegistry=true` s2c＝**242**＝章七標題「242 項」同源 ✓。
- **本輪報告零缺陷**（1 spec 側開放觀察入檔）。

---

## 二十七、第二十二輪：四類全盤點三重交叉（缺失・疑慮・硬編碼・未實作）（2026-12-03）

- **盤點法**：零總覽三軸逐列抽取（A18/B18/C19 編號連續無缺口重號）× 程式面獨立重掃（no-op case 掃描＋停用標記 grep＋README/spec 停用散文）× 測試釘交叉。
- **缺失軸（修正後18）**：A1–A17 狀態全在（第十七~二十一輪抽驗綠）；**❌→✅ 漏列1（第二十二輪）**：獨立 `:3850` 商城埠**直連入場停用**——`shop-social-handler.ts:308`（`C→S38` fail-closed、無附加帳號即忽略、註記「standalone `:3850` … stays unusable」）＋e2e 第5598行釘「can no longer bind `uA` by nickname」＋spec 第958行「直連入場停用」/第1377行/第2636行「直連商城相容性暫時停用」＋README 第19行——**五面在案、報告零提及**（「直連/3850/商城埠/C→S38」掃描 0）→ 補列 **A18**（🔒 安全停用、真實客戶端 flag=0 路徑相容受影響），A 軸頭條 17→18、功能 5→6、總計行同步；section八 功能未實作列同位加列。
- **疑慮軸18＋分歧54 ✓**：B1–B18 列數合（⚠11＋✅7）；B15＝43+11=54、∪15＋史述39 驗算（第七輪）綠；B16 catch18/warn3（第五輪）綠。
- **硬編碼軸19 ✓**：C1–C19 列數合、缺陷0；C3 埠、C12–C16 env14（第二十輪）綠、C18 具名常數（第十二輪）綠。
- **未實作面（程式直掃）**：純 no-op `case` 全集＝**{104,117,337}**＋`36`（disabled-msg 早退）＋`21` 子集停用（聊天/天梯存活）＝與 A1–A5 五功能**精確對合**；`115/116`＝保守 fail-closed 簡化（B15 fail-closed3 在案）；S→C 側「尚未/停用」標記＝**0**（發送面無未實作）；A7 語意未決＝30/140（非未實作）。
- **本輪缺陷1（A 軸漏列）已修**；其餘三軸零缺陷。

---

## 二十八、第二十三輪：可排修項落碼（A15 觀測・A17 雙閘）（2026-12-03）

- **A15 ✅（鎖定表觀測）**：`WorldState.lockoutSnapshot()`（login/register/handoff 三表＝追蹤數＋目前鎖定位址）＋ admin `GET /api/lockouts` 路由（與既有管理面同暴露姿勢：預設停用、`BNB_ADMIN_PORT` 啟用）＋ README 第5行同位加註；admin-routes 新測（10 失敗→鎖定中、1 次→未鎖、CORS/shape）。
- **A17 ✅（雙閘）**：
  - `C→S3`：login-role 閘（CA 證據＝兩呼叫點 `sub_496AA6`（str+u8）/`sub_498367`（str）同居 login 對話框族、與 2/4/11/33 同姿勢）＋**每 probe 計入註冊預算**（10/60s、鎖中回 generic status2、鎖定檢查在 DB 讀之前）——枚舉 oracle 收斂。
  - `C→S27`：6B 徽章分支要求 `primaryAccount`（同 67/69/74/80 讀包姿勢）；1B region 分支保留＝session-local 唯寫無回包（低衝擊記錄不變）。
  - security-observations 新測2：3 號（shop 角色零回包＋login 正例＋第11 probe 鎖定＋鎖中無 0/1 區分）、27 號（登入前零回包＋登入後 S→C33 [777,3]＋region 靜默寫入經 barrier 驗證）。
- **連帶**：handler 增行使 catalog `serverCases` 錨平移（+15/+20）→ 生成器再生（JSON＋MD、counts 187/245 不變）；守衛內容釘 `auth-handler` `1017→1032`（bnb1234 隨 case4 平移 +15）、報告 C17 錨 `auth:1017/1023→1032/1038` 同步；A14/B16 測試數 207→210、頁首基線更新。
- **未動**：spec（2638 行）、A9–A14 實機項、C17/A8 裁量項、A1/A6/A7/A16/B18 分析項（續輪）。
- **A16 ✅（聊天指令審計完成）**：`tryHandleSlashCommand` 全列＝**23 停用**（`/notice`…`/jackpot` 發資產/控局/廣播族，維持 fail-closed）＋**20 啟用**：18 個全 `session.sendPacket` 自發（`/event` `/quest` `/macrocfg` `/shopflags` `/restrict` `/servertime` `/goldflag` `/zzangmode` `/chatline` `/chatkey` `/whisperline` `/guildonly` `/dynres` `/flag123` `/vmprobe` `/help` `/searchid` `/pm`）＋2 個房主閘（`/ladder` `/laddercancel`）；全部過 `primaryAccount` 前置閘——**零資產變更、零跨 session 廣播**（`/pm`/`/zzangmode` 等雖名似廣播、實為自發 S→C）。
- **本輪缺陷0**（行錨平移＝預期連帶、當輪閉環）。

---

## 二十九、第二十四輪：A7 推進（C298 定案・C72 進展）與第四度事故復原（2026-12-03）

- **C298×2 ✅ 語意定案（A7 30→28）**：雙呼叫點 CA 實讀——`sub_47F58F`（CA 第135453行）＝**訊息對話框單發**（str＝`this+9360` 欄位、寫0）；`sub_5E415C`（CA 第450284行）＝**本機帳號清單逐發**（`sub_5D949D` 計數、≤1 單發、多帳號迴圈逐發、寫1）。伺服器維持「按目前帳號讀郵件」＝str 不作身分依據（隱私 fail-closed）；多帳號迴圈的回包預期歸實機相容項（A14 族）。生成器 observation 同步（去「待確認」、補函式錨）→ catalog 再生 ✓。
- **C72×3 △ 進展（維持開放）**：直連路徑 `sub_4AEBD7` 恆送 op=0；`sub_4A40D3`＝**CSpeakerDlg/CNoSpeakerDlg 座席群流程**（`sub_594808` 查表、12 座迴圈、使用者選名）；第2 u8 疑為群組索引（對應伺服器 group 欄）。**阻斷點**：`sub_4B9956` 為 void 但呼叫點以 eax 殘值判 `v2>=0`（反編譯殘影）→ 呼叫鏈參數域未定案 → 觀察文補進展、語意維持「尚未核對」。
- **第四度沙箱再供給事故**：HEAD→`7ce85f0`、`node_modules` 消失、status 目錄化4項——工作檔零受損；fetch＋`reset --mixed 7bce6a5`＋`npm ci` 復原（詳 section六）→ 36 項、210/0/45,192 維持。
- **本輪報告缺陷0**（A7 數字為進展刷新、非矛盾）。

---

## 三十、第二十五輪：B18 機制面突破（掉落算法分歧實證）（2026-12-03）

- **廣域常數掃（五式）**：`9E3779B1`/`85EBCA6B`（hex）、`2654435769`/`-1640531527`、`2246822507`/`-2048144789`（dec）、`rngSeed` 標識——**CA.exe.c 全檔0命中**（重證 B18 舊結論）。
- **客戶端實機制（新證）**：C→S131 兩建包器 `sub_4F1525`（CA 第233002行）/`sub_4F17A1`（第233118行）逐項呼叫 **`sub_585FF0`（第363897行）**＝`if (!sub_59DC29()) return *(this + rand()%100 +13996)`（＋條件：`rand()%100 < sub_43827E(...)` 時改查 `dword_929D70+144448` 特殊向量）——**CRT LCG 序列、每次建包新取、100 項權重表**；與我方逐格 `Math.imul(rngSeed^cellIdx*0x9e3779b1,0x85ebca6b)`＋58% 閾表**不同算法族**。
- **種子面**：`srand` 全檔10處——`timeGetTime()`（439F8C）、`_time64(nullptr)`（4A0B74/4A0CC5 UI 訊息處理）、`dword_970C44+=timeGetTime`（51E1D4 地圖動作隨機選格）、TickCount 等**全為 time 基**；已查面**無「封包種子→srand」链**。`rngSeed` 在規格的實存語境＝`S→C166` 獎勵關（spec 第2508行）。
- **影響面收斂**：伺服器131＝純解析、**零轉播**；自有掉落登記 `match.drops.set`×4（world-state 第984/1472/1631/1712行）；拾取以伺服器記錄為準（spec 第934行）→ 分歧＝視覺/體驗面（B18 原判維持）、無資安面。**仍待追**：顯示側生成（8B spawn 集合的插入路徑）與軟磚版面函式未溯源、S→C 是否覆蓋本地視圖。
- **同輪修正**：`game-handler` case131 註解「deterministic from the shared `rngSeed`」機制歸屬 → 改為 CA 實證措辭（CRT rand 表查、共用種子未證）；安全決策（純解析、不信回報）不變；catalog `serverCases` 錨隨註解平移再生 ✓。
- **本輪報告缺陷0**（B18＝證據升級、狀態維持⚠）。

---

## 三十一、第二十六輪：A7 推進（C117/S149 定案＋進展）（2026-12-03）

- **A7 28→24**（詞集實算基準：`尚未/待確認/待釐清/未專門處理/未完整確認/不能只依/不表示收到`＋`需驗證/未確認/未核實/不能證明`）：
  - **C117 subop0/2 定案收（6→4）**：兩者內容早已定案，僅共用 suffix「尚未實作」釘住 → suffix 改寫為「不處理此封包（case117 return true）；實作狀態歸 A1 開放項」（事實不變、去詞）。
  - **S149 type4×2 定案收（10→8）**：① 兔子 n4——長形子碼4＝捕獲 `[4,id,4,colX,rowY,u32 catcherArg]`、短形 `[4,triggerIdx=持有者席位,4]`（updateRabbitOnStateChange）**以長度可分**、短形到達性歸 A14；② 元件 n4——分派鏈全定案：`sub_4EB0BB`（CA 第227880行）讀型別→比對 vtable+104→vtable+100 解析→讀物件識別→`CRabbitCatchComponent::sub_523BE5`→`CGORabbit::sub_522E6C` 子碼梯級（尾欄＝腳本子碼、表見 builder 註解）；工廠 CA 第238736行。去「不能證明/不能只依」。
- **進展記錄（維持開放）**：
  - **C117 subop1/8/9/10（待確認保留）**：送包器＝`CMapActionObjState::sub_51F5CD`（CA 第274848行，RTTI 轉 CGONpcObject、uid=vtable+160）——1＝`u8 this+16`（≠-1 閘）、9＝`u16 pair(+32,+36)`（雙≠-1）、8＝`(+40,+44)`、10＝`(+48,+52)`（後二者經 `sub_443DAF`（CA 第85326行）＝點對≠(-1,-1) 配置閘）；同函式另本地派 script event14/9/22（非封包）。類別＝地圖腳本動作工廠 case7（CA 第257762行）。業務命名待配置載入路徑。
  - **stage-clear8（詞保留）**：接收器 `CStageClearComponent::sub_50E3F0`（CA 第258584行）梯階**全映射**——0→cb9＋步驟推進 `sub_50D939`（this+27++、取下一動作、timeGetTime 計時）、1/9→cb1＋條件 `sub_50D4A8`（vtable+24≠id 兄弟轉發、prop12 查詢閘）、2→cb8、3→cb14、4→cb4＋`this[95]` 首次閘→cb17＋末動作（`sub_50D4E6==1`）→cb18＋n3∈{3,8} prop3→`this[93/94]` 存2欄、8/10→cb11；狀態 byte＝`sub_696670` **非消耗窺讀**、其後無額外封包欄位。回呼＝`CMapScriptStageClear` vtable+52 以該 u8 分派——**+52 switch 本體未溯源**（vtable 內容不在 decomp）＝開放核心。
- **本輪報告缺陷0**（A7 數字為進展刷新）。

---

## 三十二、第二十七輪：A7 三收兩進（2026-12-03）

- **A7 24→21**：
  - **C100 n5 ✅ 定案**：`sub_558278`（CA 第323801行）＝CExchangeDlg 模態回傳 **3（確認）→ 送5、否則→送2**；`sub_558142`（CA 第323741行）僅 `n3==3` 經 `sub_55CF70` 附加當前槽報價——**5＝交易確認完成通知（無報價欄）**；伺服器 room case5 無專屬分支。測試釘同步升級（「未專門處理」→「無專屬分支」，opcode-catalog.test 第261行）。
  - **第四十六輪反轉修正**：上行「5＝交易確認完成通知、case5 無專屬分支」已依控制面反轉——5＝最終確認（已設專屬分支）、2＝取消；釘改「已設專屬分支」；詳見 section五十一。
  - **S243 ✅ 負面定案**：`sub_484465`（CA 第139656行）＝訊息信箱固定版面——u8 count（==15）、逐筆 [u32, 2×str, 4×u16, u8]、4×u16→`%02d/%02d %02d:%02d` 日期時間、上限20（MsgBoxIsFull）、排序→刷新——**解析層無公會名冊分支**；伺服器同子碼填充等級／勝負＝同位異義資料、不在此路徑按名冊呈現。
  - **S137 n2 ✅ 定案**：檢視發送面值域＝**{0,1}**（game-handler p137 四寫點）；接收端 ≥2 無專屬分支＝值域外通用狀態更新路徑。
- **進展記錄（維持開放）**：
  - **C146 n3（待釐清保留）**：唯一建構 `sub_50977F`（CA 第253766行）**全檔零呼叫點**——a1 無法回溯（間接呼叫不可全排除）。
  - **S137 n0（未核實保留）**：u32 → `sub_4E6AB4`（CA 第223468行）`p_n0xC_3` 參數——0 時回退 `sub_4E099F`（CA 第217433行）預設上下文、否則入 `sub_4E61E3`/`sub_454188`——值語意鏈已映射、業務命名待續。
- **本輪報告缺陷0**。

---

## 三十三、第二十八輪：S107×4 全收（2026-12-03）

- **A7 21→17**（S107 四觀察全定案）：
  - **practice n0（可達性已證）**：room case90 單 byte 廣播**無 gameMode 閘**（room-handler 原始 p107、其後104同步才分 isChatRoom/gameMode15）——練習房 ready→0 時低半位0、單 byte 形**實存可達**；接收端 `sub_697510` 越界安全回退 u16=0（CA 邊界檢查）；應答值真客戶端行為＝A14。C→S86 練習 builder 於席位 open 恆附 u16（1..31）。
  - **practice n1（值域定案）**：檢視發送面低半位值域＝**{0,1}**（closedBit＝`slot.open?0:1`、ready 二值）；≥2 非檢視面產值。
  - **normal-chat n0/n1（寫面定案）**：檢視寫面（closedBit/ready 二值）低半位恆∈{0,1}、**bits1-3 恆0＝非產值**；兩接收函式僅用 bit0、不額外讀 u16；練習分支（0x4D0B76）分離。
- **同步修正**：`room-handler` case90 註解「reachability and the proper response remain unverified」→ 可達性已證（無閘）＋應答值歸 A14——與觀察同語。
- **本輪報告缺陷0**；A7 餘17＝C117×4（配置載入路徑待溯）＋C72×3（反編譯殘影）＋S149×8（vtable+52 switch 未溯源）＋C146×1（零呼叫點）＋S137×1（u32 業務命名）——四類阻斷各有在案機制。

---

## 三十四、第二十九輪：C72×3 反彙編定案（2026-12-03）

- **A7 17→14（C72×3 ✅）——objdump 首用破 decomp 殘影**：
  - **方法突破**：`CA.exe` 原binary在倉＋`/usr/bin/objdump` 可用——`sub_4B9956`（0x4B9956）decomp 標 `void` 為**誤判**，反彙編見 `ret $4` 前 eax 有意留值、呼叫端 `call; test eax,eax; jl skip; push eax`＝**當回傳值用**。
  - **`sub_4B9956` 實義**（0x4B9956）：stage14/20→`*(0x929a74+0x1b58)` 儲存現用索引；帳號數==1→**0**；==2→`CSelectUserDlg`（`sub_4710DE` 設定→DoModal）→結果≥4→**result−4（＝0/1）**、<4→**−1**；>2→**−1**——呼叫端 `jl` 跳過＝**不發包**。
  - **C→S72 字段定案**：建造器唯一＝`sub_4A3E36`（CA 第165678行）`[u8 a1, u8 a8, str]`——**首 u8＝本機帳號索引（非子碼！）**、次 u8＝選取索引（CSpeakerDlg 12座 v10／列表 n13−1）、str＝名稱；直連 `sub_4AEBD7` 恆 a1=0。
  - **與我方映射交集**：我方 `op<=1`→新增、`>=2`→刪除——真實客戶端值域 **{0,1} 恆走新增分支**、刪除分支此建造器不產（防禦性映射留值域外）；次 u8 我方按 `群組${groupIdx}` 標籤儲存（選取索引之業務歸屬＝好友群組 UI，機制面已證選取來源）。
  - 生成器 observation 改寫＋refs 補三 client 錨（004B130F/004B9956/004A3E36）→ catalog 再生 ✓。
- **A7 餘14**＝C117×4（配置載入 decomp 缺口：工廠 `sub_50D5AD` 零呼叫）＋S149×8（vtable+52 switch＝vtable 內容不在 decomp）＋C146×1（`sub_50977F` 零呼叫）＋S137×1（u32 業務命名）——**objdump 工具已驗證可用，後續可再破**。
- **本輪報告缺陷0**。

---

## 三十五、第三十輪：C146 死碼定案與 S149 +52 破案（2026-12-03）

- **A7 14→13（C146×1 ✅ 死碼定案）**：objdump 全binary 掃描 `call 0x50977F`＝**0 命中**（對照 `call 0x4A40D3`＝4 命中、與 decomp 四呼叫點吻合＝掃描有效）——C→S146 subOp3 唯一建構 `sub_50977F` **無任何直接呼叫點＝檢視面死碼**、a1 無回溯對象；第8個146建構＝`CTimebombNondetermined::sub_50BBF1` 寫 subOp1（已映射）；伺服器 case3 偏好席位解讀保留為防禦分支。
- **S149 +52 破案（進展、維持×8）**：vtable 直讀（.rdata 0x7B7BDC）——slot13（+52）＝**0x50D332 `jmp 0x4F6C84`**＝thunk→`CMapScript::sub_4F6C84`：將 (cbId, 物件) **轉發至每個活動子動作之 vtable+44**（子動作 +40≠0 閘）；基類 `CMapAction` +44（0x45BF87）＝`xor eax,eax; ret` **no-op**——回呼語意在**子類覆寫**（子類 +44 覆寫體未讀＝剩餘開放）。偵錯副產品：IDA「CMapActionObjState vftable」址7BA340 尾部接字串池（9 有效槽）＝標注可疑，未作定論。
- **本輪報告缺陷0**；A7 餘13＝C117×4（配置載入 decomp 缺口）＋S149×8（子類覆寫）＋S137×1（u32 命名）——objdump/vtable 直讀兩工具均已驗證。

---

## 三十六、第三十一輪：S149×8 協定面閉環（2026-12-03）

- **A7 13→5（S149 闖關選擇器8條 ✅）**——閉環三支柱：
  1. **接收階梯全映射**（第二十六輪）：sub_50E3F0 各 cb 之 stage 級處理（步階 sub_50D939、條件轉發 sub_50D4A8 prop12 閘、首次閘 cb17、末動作 sub_50D4E6==1→cb18、n3∈{3,8} prop3→this[93/94] 存2欄）。
  2. **+52 分派溯源**（第三十輪）：vtable slot13＝0x50D332 thunk→`sub_4F6C84` 轉發活動子動作 +44、基類 no-op。
  3. **零發包驗證**（本輪）：receiver＋其6 callee（4E272D/50D4A8/50D4E6/50D939/696670/6974B0）＋sub_50D306＋sub_4F6C84＝**packet-hits 全0**——type14 無後續封包副作用；物件額外消耗欄位＝prop sub_4E272D（4/6↔14/15）＋步階（已映射）；子動作 +44/+64 反應＝地圖腳本遊戲邏輯、**非本封包面可觀察項**（範圍界定、非過度宣稱）。
  - 措辭注意：原共用尾句含詞集詞「不表示收到」——改寫同步去詞（「越界窺讀返回0＝無資料、非伺服器值0」語意保留），否則閉環不成立。
- **A7 餘5＝個位數**：C117×4（配置載入 decomp 缺口：工廠零呼叫、字串池索引無解）＋S137×1（u32 業務命名）。
- **本輪報告缺陷0**。

---

## 三十七、第三十二輪：C117×4 schema 定案（2026-12-03）

- **A7 5→1（C117×4 ✅）——配置 schema 真源找到**：
  - **真源**：`mapscript/MapObject/ScriptObject[i]/ActionList[j]/action[k]/@attr0..@attr8`——**9 個通用屬性名（schema 無業務別名）**；載入器 **`sub_512D82`（CA 第263120行）** 逐 attr0..8 讀入動作記錄（260B stride，經 `sub_511F0A` 打包、`sub_512CBD` 附入清單）。
  - **定案措辭**：欄位業務語意＝**@attrN 通用值透傳——業務語意屬地圖編輯側約定、binary 內不存在**（負面定案，同 S243 法）；發送面事實（sub_51F5CD 的 [uid,事件,欄位] 配對、sub_443DAF 閘）全保留。
  - **偵錯鏈**：`sub_50D5AD`（工廠）＝vtable slot3 虛擬（零直接呼叫獲解釋）；`sub_5111E4`＝mapscript/StageInfo XPath 解析（TotalTime/BackMp3 等）——**配置格式＝XML＋XPath 查詢 API（sub_6E1270/6E1C50/6E1970）**。
- **S137 n0 深進展（維持未核實）**：wire u32 → `sub_4E6AB4` → `sub_4E61E3` **p_n0xCa** → `sub_454188` 環緩衝**第4值**（每槽15筆4值組 `[計數-1, 0, 某值, u32]`、15-stride 旗標陣列伴行首閘）——值＝環記錄成分、業務命名待續。
- **本輪報告缺陷0**；A7 餘 **1/140**（僅 S137×1）。

---

## 三十八、第三十三輪：S137×1 環標記定案——A7 歸零（2026-12-03）

- **A7 1→0/140 ✅（S137 n0 ✅）**——證據鏈四環：
  1. **寫面**：wire u32 → `sub_4E6AB4` → `sub_4E61E3` p_n0xCa → `sub_454188` 附入格網路徑環**第4值**（CA 第223667行 p_n0xC_3；每槽15筆4值組、324B）。
  2. **讀面同結構**：+35436 區、stride324（CA 第105088行區）→ `sub_454266` 取出 → **僅作 ≠-1 有效性判斷**（`v13 != -1` 併入 OR 條件）、不區分值語意；後接40×40 格網框（`sub_454516`）碰撞反應。
  3. **上下文角色**：`sub_4E6AB4` 另以0選 `sub_4E099F` 預設上下文（與環值角色分離）。
  4. **我方面**：0／0x0f0f0f0f 均為合法標記（非-1）——值業務＝發送方約定（負面閉環）。
- **A7 軸閉環驗證**：140 表全詞掃＝零（S126/127「等待確認」＝交易狀態名既載不計；187/245 聯集表與抽查表之包級註記不入此軸）。
- **A7 九輪征程**：第十七輪30 → C298×2 → C117/149 批 → C100/S243/S137n2 → S107×4 → C72×3（objdump） → C146（死碼） → S149×8（+52 thunk/vtable 直讀/零發包） → C117×4（XML schema） → **S137（環標記）＝0**。
- **本輪報告缺陷0**。

---

## 三十九、第三十四輪：A6 首批五收（2026-12-03）

- **A6 開放語意 13→8**（KD 文案五項升級，釘詞全保留）：
  - **C21 ✅**：審核完成回填（A16：23 停用＋20 全自發＋2 房主閘、零資產面）。
  - **C114 ✅**：「其餘分支仍待審核」→ **全 decomp C→S114 唯一建構＝0x0050EA21、無其餘發送分支**（短於6 bytes 忽略、不觸發結算——釘詞「結算」保留）。
  - **S107 ✅**：可達性已證回填（sub_697510 越界回退、case90 無閘——釘詞「練習」保留）。
  - **S137 ✅**：欄位用途→環第4值定案回填（第三十三輪——釘詞「才讀 u32」保留）。
  - **S149 ✅**：動態路徑→梯階＋+52 轉發已溯源回填（分派鏈 sub_4EB0BB→sub_523BE5→CGORabbit::sub_522E6C——釘詞「兔子分支」保留）。
- **B15 重算**：開放8＋停用4＋fail-closed3、重疊4（C36/104、C115/116）→ **∪11、史述43**（11＋43＝54 ✓）。
- **釘詞盤點**：KD 測試釘14處（c32/104/337/153/136/137、s153負/243/107/150/137/149、c114/116）——本輪五改全含保留子串。
- **A6 餘8**＝C36（合法密碼變更流程原伺服器面）、C104（第4列未識別）、C115/116（參數＝席位未證）、C137（真實語意待客戶端證據）、S242/244/245（公會路徑他證）——下批主攻。
- **本輪報告缺陷0**。

---

## 四十、第三十五輪：A6 次批三收（2026-12-03）

- **A6 開放語意 8→5**：
  - **C137 ✅ 物件摧毀通知定案**：客戶端唯一建構 `sub_579EE3`（CA 第351874行）＝**[u16 objId, u32 nParam]**——寫面先寫 `*(obj+88)=1` 摧毀旗標、log 字面 **「Destroyed object called destroy again, objId = %d, nParam = %d」**、全已檢視呼叫點 nParam=1；我方「怪物攻擊短形」解讀保守維持、行為改動歸 A14。
  - **C115/116 ✅ 第二欄定案**：＝**腳本事件9參數直傳**（115b：`sub_51C592` case9→`sub_51C412` 直傳、objdump 兩呼叫點實證；116＝`sub_518C4F` 同鏈零直接呼叫）——**CA 面零本地消費、客戶端純發送方 → 席位與否無客戶端側證據可產、原伺服器契約不可考**（不可證性界定）；我方席位＋40px 鄰格閘 fail-closed 維持。
- **七面同步**：CONFLICTS×3、CLIENT_AUDIT wire×2（各2處）、spec 第727行＋第2434行（**2638 行不變**）——「待客戶端證據／玩家席位未證」兩詞掃＝**0**。
- **B15 重算**：開放5＋停用4＋fail-closed3、重疊2（C36/104）→ **∪10、史述44**（10＋44＝54 ✓）。
- **A6 餘5**＝C36（原伺服器合法密碼流程不可考）、C104（第4列未識別）、S242/244/245（公會路徑他證）。
- **本輪報告缺陷0**。

---

## 四十一、第三十六輪：A6 尾批五收——開放語意軸閉環（2026-12-03）

- **A6 開放語意 5→0 ✅（本軸閉環）**：
  - **C36 ✅ 不可考界定**：客戶端 cmd6009 流程已完整（無舊密碼欄、本地雙閘 ID格式＋pwd==confirm）；原服驗證面不可考（無原服）→ 開放項關閉為不可考界定；我方停用（A2）回覆失敗＝唯一可驗證行為。README 第22行同步。
  - **C104 ✅ 四列類別定案**：`sub_4BE3C5` 直傳列索引0..3；ctor 字串鍵 **BangPok/Trick/Lechery/Etc** → this+132/138/144/150（text 資源 dword_929D68 查表）、`sub_4BE7C0` 依序繪製（21px×4 列）——**第4列＝Etc（其他類）**；4列＝**檢舉事由類別**（非動作命令——舊映射關房/重設/警告不符已更正）；停用面（A3）維持、釘詞「停用」保留。
  - **S242 ✅ 階外忽略**：讀點 `sub_4838E8`（CA 第139087行）階梯＝code 10,11,12,13,14,17——**0/1 落階外 no-op 忽略**（家族分派 `sub_484668`、CA 第139759行）；我方0/1公會結果＝客戶端靜默忽略面（分歧在案、行為不改）。
  - **S244/S245 ✅ 值域無關**：讀點 `sub_47F653`/`sub_47F66A`（同家族分派）＝讀 u8（**值丟棄**）→ `sub_47F58F` 重新請求列表——**值域無關、任何發送方相容**。
- **B15 終算**：開放0＋停用4＋fail-closed3、重疊0 → **∪7、史述47**（7＋47＝54 ✓）。
- **兩軸同日閉環**：A7（subcommand 觀察、第三十三輪）＋A6（knownDisagreement 開放語意、本輪）——**可分析兩軸全清**；餘＝A1 腳本事件、A9–A14 實機、A8/[224]/C17 裁量、B18 機制分歧（在案）。
- **本輪報告缺陷0**。

---

## 四十二、第三十七輪：A1 收——C→S117 架構界定（2026-12-03）

- **A1 ✅ 架構界定（非現行缺口）**：
  - **發送面全定**：`CMapActionObjState::sub_51F5CD`（CA 第274849行）＝mapscript 動作執行器——RTTI 轉 CGONpcObject 後依 @attr 設定發 [uid,1,u8]/[uid,9,u16×2]/[uid,8,u16×2]/[uid,10,u16×2]（≠-1／配置閘 sub_443DAF）＋本地派 script event 14/9/22（非封包）；**fire-and-forget、無回應相關**。
  - **接收面全枚舉**：遊戲階段分派 `CGameStage::sub_4F672F`（CA 第237008行）直接處理 **40 個 opcode**（30 個 case＋10 個算術鏈 16/21/23/104/115/125/135–139）——**無 [uid,event] 物件屬性同步 case**；fallback＝listener 副通道（this+18948、非 opcode 註冊、未全枚舉——殘餘記錄）＋ `CSessionStage::sub_4B7DF2`（session 族 103/7/21/48/102）。
  - **跨客戶端一致性四道（我方全實作核）**：移動／攻擊核心、C→S118 subOp2→**S→C181** trap 轉發（game-handler）、C→S119→**S→C149·155** 兔子同步、**S→C125** 時鐘（types.ts）——腳本觸發可由已同步狀態決定性導出；兔子隨機＝119/149 伺服器協調。
  - **原服117 處理不可考**（無原服）→ 維持忽略＝安全（packet-router 釘「do not cause damage」）；實作＝需原服契約＋實機驗證的未來功能，非現行缺陷。
  - **同步面**：obs（「暫不處理」釘保留）、KD[117]、game-handler 註解——三處同輪改；抽樣歷史記錄（第七輪引文）不動。
- **A 軸態**：可分析項全清（A1 本輪、A15/16/17、A7、A6）；餘＝A9–A14 實機、A8／[224]／C17 裁量、B18 機制分歧（在案）。
- **本輪報告缺陷0**。

---

## 四十三、第三十八輪：A1 殘餘收——listener 副通道全枚舉（2026-12-03）

- **A1 證據面全閉（雙通道）**：
  - **副通道本質＝遊戲元件**：遊戲分派 LABEL_13 將未處理 opcode 轉發至監聽列表（this+18948＝byte 75792）每項 vtable+36；註冊链＝`sub_4F516A`（CA 第235993行，按地圖元件表逐項註冊）→ `sub_4F46FE`（CA 第235486行，物件基非 opcode）→ `sub_4F2003` 插入 → `sub_4F8260` 工廠（CA 第238692行）＝**10 元件類**：1 Kart／2 Bula／3 Event2004／4 RabbitCatch／10 Survival／11 Hedgehog／12 Captain／13 Timebomb／14 StageClear／15 Practice（ID 0、5–9 無工廠項；CBonusComponent 另建不入此厂）。
  - **零117 處理（全檔三式掃）**：`case 117`／`== 117`／`- 117` 位移分派＝**零封包面命中**——既有命中全為變數名 n117、Windows 鍵碼 wParam==117、位元組陣列比對（113/117/111/116 串），逐一核為誤中。
  - → **直接 switch（40 opcode）＋元件副通道（10 類）＝客戶端遊戲階段雙通道全枚舉、零117 接收處理**——A1「維持忽略＝安全」證據面閉；殘餘僅非決定性腳本特例（理論層、無實機不可驗、不計開放）。
- **本輪報告缺陷0**。

---

## 四十四、第三十九輪：B18 顯示面覆蓋追蹤收（2026-12-03）

- **掉落顯示 6 道全核**：
  | # | 掉落源 | 伺服器入表 | 伺服器顯示 | 判定 |
  | :--- | :--- | :--- | :--- | :--- |
  | 1 | 軟磚破壞（detonateBombsImmediate、Knuth hash%100<58＋分佈） | ✓ 靜默 | **無** | **唯一分歧面＝客戶端 CRT rand 自顯、其131 報告我方 parse-only 不錄** |
  | 2 | 死亡散落（case132） | ✓ | **S→C171** | 服驅 ✓ |
  | 3 | 投擲（case134） | ✓ | **S→C171** | 服驅 ✓ |
  | 4 | 擊殺散落轉發（kill-relay） | ✓ | relay 原包 | 服驅 ✓ |
  | 5 | 獎金幣（Bonus Stage） | ✓ | **S→C170** | 服驅 ✓ |
  | 6 | 坐騎掉落 | ✓ | **S→C181** | 服驅 ✓ |
- **結論**：顯示面覆蓋＝**5/6 服驅（建構上一致）＋1/6 本地（軟磚）＝B18 分歧的全部可視面**；拾取以伺服器為準（spec 第934行）→ 分歧顯性＝可見物不可拾＋伺服器物不可見（視覺/體驗、無資安——既有結論收窄到單一道）。
- **修徑識別**：軟磚掉落改服廣播對齊（同171/170 模式）——但客戶端本地腳本已自顯、額外服廣播可能雙顯，**行為需真實客戶端驗證 → 歸 A9–A14 實機項**，本輪不代決。
- **B18 狀態維持 ⚠**（機制分歧在案、顯示面已閉、修徑受阻於實機）。
- **本輪報告缺陷0**。

---

## 四十五、第四十輪：spec 同步批六處（2026-12-03）

- **動機**：三十六~三十七輪 closures 後 spec 對應行殘舊（「未識別」「尚未實作」）——全文掃定位六處、行內同步。
- **六處**：
  1. 第695行（`104` 列）：「第4 列未識別」→ **4 列＝檢舉事由類別（BangPok/Trick/Lechery/Etc、第4列＝Etc、舊映射不符已更正）**——釘詞 `| \`104\`` 保位。
  2. 第2573行（104 詳節）：「第4 列語意未識別」→ **已定＝Etc 其他類**——釘詞 CAdminPopupDlg 保位。
  3. 第72行（C36 限制）：「並非已完成客戶端協定」→ **cmd6009 流程已全定（無舊密碼欄、本地雙閘）、原服驗證面不可考**。
  4. 第2434行：「真正腳本事件功能尚未實作」→ **維持不實作（第三十七輪架構界定＝非缺口）**。
  5. 第2630行：同上簡式。
  6. 第708行（`117` 列）：尾綴「第三十七輪架構界定＝非缺口」。
- **紀律**：全行內替換、**行數釘 2638 零增行**（assert 過）；釘詞表兩處（`:695`／`:2573`）字串保位；報告歷史記錄（第二十八輪等引舊句處）不動。
- **本輪報告缺陷0**。

---

## 四十六、第四十一輪：交叉驗證批（2026-12-03）

- **CA 錨全審**：報告全量 `CA 第N行`（28 唯一）＋冒號式（1）逐條 sed 實核——**25 精準、3 偏位、0 誤指**：
  - 改正1：分派簽名 **237009→237008**（`CGameStage::sub_4F672F` 簽名行；237009＝函式體 `{`）。
  - 改正2：註冊者 **235999→235993**（`sub_4F516A` 簽名行；235999＝局部變數宣告）。
  - 改正3：插入包裝 **235484→235486**（`sub_4F46FE` 簽名行；235484＝空行）。
  - 抽核通過例：351874＝`ctor(…,137)`、189254＝`CAdminPopupDlg::sub_4BE9A2`、188867＝banner `004BE3C5`、139087/139759＝banner `004838E8/00484668`、274849＝`CMapActionObjState::sub_51F5CD` 簽名、238692＝`sub_4F8260` 簽名、135453＝banner `0047F58F`、263120＝banner `00512D82`、363897＝banner `00585FF0`、85326＝banner `00443DAF`、223667＝`sub_454188` 附入句。
- **數字重算**：40 opcode（30 case＋10 算術鏈）重數 ✓；10 元件類（工廠1,2,3,4,10,11,12,13,14,15；0、5–9 無項）✓；B15 ∪7＋史述47＝54 ✓；`Destroyed object` 字面 ×1 ✓；this+18948×4＝75792 ✓。
- **面核**：spec 2638 行釘 ✓、釘詞表 :695/:2573 保位 ✓（第四十輪測試綠）、報告標題/section四十一~四十五齊 ✓。
- **本輪報告缺陷＝3（錨偏位，已改）**——無語意級缺陷。

---

## 四十七、第四十二輪：實機驗證手冊產出（2026-12-03）

- **交付**：`REAL_DEVICE_VALIDATION.md`（新檔、未提交）——A9–A14 六實機項轉**逐步驗證計畫**：
  - **一、主線**：A9 strict（compat 等價＋重放/過期拒）、A10 C→S10 負載形狀分流、A11 首包 value=key（證偽路＝UID 需放寬、明確）、A12 S→C135 條件核對、A13 S→C108 短形表現、A14 全鏈六步總驗收。
  - **二、fail-closed 可觀測五項表**：A2/C36（S→C59）、A3（case104 忽略）、A5（23 停用指令）、A18（:3850 拒）、A4（337 忽略）——真機驗「安全邊界無副作用」。
  - **三、分歧觀測**：B18 軟磚錯位率≥20 次統計＋**雙顯風險確認**（修徑受阻點）、A1 腳本地圖跨端狀態一致（理論殘餘）。
  - **四、判定表**：九行一句判準彙總、現態全 ⚠ 待驗。
- **性質**：計畫文件、零代碼變更；真實客戶端到手後按序執行回填。
- **本輪報告缺陷0**。

---

## 四十八、第四十三輪：C17 裁量結案落碼（2026-12-03）

- **使用者裁量＝reject（空密碼改拒）**：
  - **auth-handler case4**：`password` 缺省值 `bnb1234`→`""`；新增拒絕閘（第1036行起）——空/缺密碼直接回 `S→C6 [u8 2]`、不建帳、不進 DB（與 `authenticateOrAutoCreate` 行為對齊）；`registerNewAccount` 呼叫改傳原值（去 `|| "bnb1234"`）。
  - **database registerNewAccount**：守衛擴為 `!cleanId || cleanId.length > 32 || !password`（第590行，行內零平移）；`hashPassword(password || "bnb1234")`→`hashPassword(password)`（第597行行內）——**雙層防護**（handler 拒＋db 拒）。
  - **測試等數改寫**：password-storage「register default password fallback」→「register rejects empty passwords」（3 expects→3 expects、總數45,192 不變）；opcode-catalog 釘重錨 auth-handler 第1032行→第1036行（關鍵字 bnb1234→C17）、database 第597行→第590行（bnb1234→`!password`）。
  - **spec §2.5 同步**（第175行行內、2638 行釘不變）：預設值行為廢止、雙分支一致拒空。
- **釘詞與計數**：報告四.D 錨＝auth-handler 第1036行＋database 第590行（2→2、expect 淨0）；C17 row 舊錨 auth 第1032/1038行＋db 第597行（非關鍵字形、0 匹配）→ 新文無鍵式（0）——**expect 維持 45,192**。
- **e2e 無波**：封包級 C→S4 測試全用顯式密碼（`old_pw_14`）✓。
- **A8/[224] dig 定性（同輪、裁量 dig 選項）**：
  - **寫者**：`sub_5A47A8`（CA 第392075行）＝`*(this+224) = sub_5CFAE0(nullsub_9)`——**RAM .text dword 總和基線**（＝常數④ 0x1F00D138 的執行期值；sub_5CFAE0＝951,296 words 加權總和），存後緊接 `sub_5A3320` 啟動自檢（PE Header 驗證→ErrCAVirus）。
  - **讀者全掃零命中**：① `*(this+224)` 式＝僅寫者；② `dword_92AAEC+896` 位移式＝0；③ `dword_92AAEC[224]` 索引式＝0；④ 雙子模式（+888/+892＝[222/223]）僅 C→S6 發送點（CA 第340360行）——**無 +896 兄弟**；⑤ 其他類 `this+896` 命中＝異類欄位（sub_6B22A0 容器族）。
  - **定性**：anti-tamper 家族的 RAM 基線、**本進程零消費＝行為惰性殘留**（未讀值不可能影響行為）；外部元件（NewPatcher）＝異進程、不涉此記憶體。A8 → **✅（[224] 已定性）**、spec 第48行同步。
- **本輪報告缺陷0**。

---

## 四十九、第四十四輪：三軸三交叉盤點（2026-12-03）

### 交叉一：結構計數（表頭↔列↔總計行）
- **缺失 A＝18 列（A1–A18）**：表頭「6 功能＋2 語意＋7 驗證/實機＋3 治理」＝6+2+7+3=18 ✓（功能＝A1–A5+A18、語意＝A6/A7、驗證實機＝A8–A14、治理＝A15–A17）。
- **疑慮 B＝16 列 18 項**（B11–B13 併列）：表頭「11 設計權衡＋3 已解＋4 已記錄警訊」＝11+3+4=18 ✓（⚠＝B1–B5+B7–B10+B18 共10、✅＝B6+B11–B13+B14–B17 共8；B6 第四十六輪翻 ✅）；另**分歧54 在案**。
- **硬編碼 C＝19 列（C1–C19）**：表頭「7 協定鎖定＋4 刻意固定＋5 可調未開 env＋3 可疑/資料」＝19 ✓。
- 總計行「缺失18（缺陷0）｜疑慮18＋分歧54｜硬編碼19（缺陷0）」↔三表 ✓。

### 交叉二：表明細節段一致性
- **A↔section二**：A9（strict）＝二.2 ✓、A11（短格式 value）＝二.4 ✓、A10/A12/A13＝二.8 需實機清單 ✓；**殘舊2處已修**：二.3「A8 需裁量」→ 已結（第四十三輪）、二.8「裁量：A8」→ 已結。
- **B↔section三**：13 條明細與 B 表⚠項逐一對應（1↔B1、4↔B2、5↔B3、6↔B4、7↔B5、8↔B6、10↔B7、13↔B18；2/3/9/11/12＝已解項留痕）；**B8/B9/B10 無 section三明細**＝其證據在 README/spec 警語＋表列（敘事缺口非盤點缺口，記錄在案）。
- **C↔section四**：四.A/B/C/D 與 C1–C19 對應 ✓；四.D C17 列已第四十三輪改寫（已廢止）✓。

### 交叉三：狀態對實碼抽核（8/8 過）
| 抽核 | 結果 |
| :--- | :--- |
| A2 密碼停用（auth「尚未開放」字面） | ×1 ✓ |
| A3 GM 彈窗停用（room-handler case104） | ×1 ✓ |
| A4 337 停用（shop-social case337） | ×1 ✓ |
| A15 觀測端點（lockoutSnapshot） | admin-handler 第157行 ✓ |
| A1 忽略（game-handler case117→return true） | ✓ |
| B15 分歧數（catalog knownDisagreement） | **54** ✓ |
| C1/C8 常數（keyStr seeds、LEGACY_PASSWORD_PREFIX） | ✓／×2 ✓ |
| A9–A14 手冊（REAL_DEVICE_VALIDATION.md） | 在 ✓ |

### 三軸終態快照（本輪盤點權威列）
- **缺失18＝✅7**（A1 腳本事件架構界定、A6 開放語意0、A7 subcommand0/140、A8 PE雜湊+[224]定性、A15 鎖表端點、A16 指令審計、A17 雙閘）**＋⚠6**（A9 strict／A10 C→S10 idx／A11 短格式 value／A12 S→C135／A13 S→C108／A14 整體——全轉手冊待實機）**＋🔒5**（A2/A3/A4/A5/A18 安全停用）；**❌缺陷0**。
- **疑慮18＝⚠10**（B1 NAT 鎖定 DoS、B2 scrypt 8192、B3 fail-open1024、B4 重入不重驗、B5 compat 不消耗、B7 probe 300/600ms、B8 UDP 自報 UID、B9 admin 無認證、B10 key_str 混淆、B18 掉落算法分歧——顯示面已追、修徑待實機）**＋✅8**（B6 loopback key 已修、B11–B13 已解、B14 死碼、B15 分歧54 分類、B16 程式體質、B17 常數集中）；**另分歧54 在案（開放語意0/停用4/fail-closed3→∪7、史述47）**。
- **硬編碼19＝✅19**（C1–C7 協定鎖定、C8–C11 刻意固定、C12–C16 開 env 已文件化、C17 預設密碼已廢止、C18 計時具名、C19 測試字面）；**❌缺陷0**。

### 本輪修正與缺陷
- 修正＝2（二.3、二.8 A8 殘舊）；**新缺陷0**。

---

## 五十、第四十五輪：A9–A13 靜態榨乾＋A11/A12 落修（2026-12-03）

### 靜態定案（CA.exe.c 深挖五路）
- **A10 ✅**：C→S10 唯三建構＝`sub_563721`:[str]／`sub_567400`:[]／`sub_5B2878`:[str]（str＝帳戶名清單請求、逐帳戶迴圈）——**全 decomp 無 4-byte idx 建構器**（動態 opcode10 變數 feeding ctor＝0、set-opcode10＝0、ctor10 非字面＝0、13/15 亦僅空形）→ 真機不發 idx、我方 idx→S→C7＝防禦死碼；**收窄殘餘**＝選頻動作實際發什麼包 eliciting S→C7（唯 S→C7 接收側四處理器實存：Lobby/Chatting/Session/Exchange 各一）＝ A14 首包抓包單項。
- **A11 ✅ 定案**：短形 value＝`sub_5D92A8`＝**offset95＝UID**（三證對位：404689＝S→C4 解析器第4 u32→5D92B6、全形 5D893D 兩 u32→我方 [uid,key]、shop-social 第297行「never a secret」）；呼叫點映射＝SelectServerStage→全形（帶 CRC dword_92AAEC+888/892）、Lobby/Chatting/Session/Exchange→短形——**選頻重入必走 uid 短形**。
- **A12 ✅ 落修**：S→C135 處理器 `sub_4F2065`＝逐玩家初始化（dur×1000、sudden×1000、seed、逐席 vtable 啟動）；我方 S→C113 **無時長欄**→135＝唯一時長/UDP 中繼源；原觸發（短108）真機不可達（A13）→ 改掛**每 session 首個 C→S111 [] 載入握手**。原服全員 barrier＝不可考——**遊戲服二進位不在工作區**（本輪識別：NMCOSrv.exe＝會話/社交服字串、WFC.exe＝MFC 工具）。
- **A13 ✅ 定案**：全 decomp **唯一 C→S108 發送者 `sub_4E8DC1`**（快取閘、固定 9B、7 欄寫滿、set-opcode108×1、ctor108×0）——**無任何短形/空負載發送者** → 我方 <9B＝防禦死碼；載入就緒真徑＝`C→S 111 []`（0x004EBAA0 載入握手、0B 心跳相容）。
- **A9（收窄、維持⚠）**：四建構全在重連成功後一次性發（無自動重放）、同事件鏈毫秒級（TTL 120s 寬裕）、同連重入建構 sub_5D8879 無呼叫點（strict 忽略重入無害）、strict 只收完整形＝短形重入結構性拒絕（實驗性既有設計）——實機僅餘時序/重試體感。

### 落修（三處代碼）
- **A11 同 IP 離場連續性**：world 新增 `uidHandoffDepartures`＋`UID_HANDOFF_GRACE_MS=60_000`＋`noteHandoffDeparture`（removeSession 行中性改掛、第2686行起）＋`uidHandoffContinuityOk`（第2701行：同 IP 活持有＝FIN 競態可過、60 秒內同 IP 離場可過、跨 IP/無記錄/過期一律拒）；auth-handler 準入閘（第939行）＝token 路徑優先、`value===uid` 才走連續性、其餘 deny 不變；hint 短形分支＝uid 聲明走帳戶記錄取 targetChannel。**新測4例**（同IP准入→channelId=2、無記錄拒、跨IP拒、過期拒）。
- **A12 111 觸發**：game-handler 第561行＝`opcode===111 && !finished && 未發過` → `initSentSessions` 一次性＋135 直送＋136 廣播；types `ActiveMatchState` 加 `initSentSessions?`；短108 路徑不設閘（既有測試可重觸語意原樣保留）。**新測1例**（首握手135、重握手無135 有125、initSentSessions.size=1）。
- **B6**：server 第78行 `remoteAddress || unknown-${sessionId}`（行中性）——缺失位址每 session 唯一鍵。

### 連帶與重錨
- auth-handler +21 行 → catalog `serverCases` 再生（counts **187/245/5/2 不變**）；生成器 opcode6 'server' 文補 uid 連續性（保釘詞「強制驗證 S→C 4 簽發的 session key」「作頻道選擇提示」）、opcode108 'server' 改「無短發送者＝防禦死碼」、opcode111 筆記補握手一次性。
- **C17 釘重錨**：opcode-catalog.test `inventoryLine("auth-handler", 1036)`→**1057**（關鍵字 C17 不變）；報告鍵式引用 `auth-handler` 第1036行→第1057行（match 恆1）。`game-handler` 第776行×2＝歷史錯引自標留痕（存在性解析、不動）。
- 測試 **210→212**、expect **45,192→45,209**（+17＝新測自增、非引用漂移）。

### 使用者裁決（第四十五輪 ask_user，三項全數確認）
- **A11＝維持同 IP 離場連續性**（拒「純雙接受」 uid 無條件放行、拒收緊回純 token）——公 UID 不被任意 IP 接管，同 IP 60 秒窗內相容真機短形重連。
- **A12＝維持 C→S111 [] 一次性觸發**（拒回短108、拒雙觸發並存）——真機載入握手為唯一實存觸發源、每 session 恰一次、重連再發。
- **B 軸＝全部認可結案**（B9 admin 不加認證、B2 維持 scrypt N=8192、其餘知悉面記錄態；B18 修徑待實機）。
- 三裁決與已落碼完全一致 → **零改動**；全套維持 **212/0/45,209**。

### 本輪修正與缺陷
- 修正＝A11 相容缺口1（靜態實證）＋A12 觸發不可達1＋B6 共享鍵1；**新缺陷0**。

## 五十一、第四十六輪：四軸盤點與交換協定對齊修（2026-12-03）

### 軸1 結構盤點（三表）
- A 表18 列＝✅11（A1,A6-A8,A10-A13,A15-A17）＋🔒5（A2-A5,A18）＋⚠2（A9,A14）；B 表16 列18 項；硬編碼＝四子表19 項（A7 協定鎖定＋B4 刻意固定＋C5 可調 env 文件化＋D3 可疑/資料已結）**逐列皆有處置**——軸1 掃描「23行 status 全?」＝掃描器欄位假設不合之誤報（狀態內嵌於文字欄），數值面複核 env15/catch17+5/warn3/TODO0 見下。
- **B6 翻 ✅**：第四十五輪 `server.ts` 第78行行中性修（`unknown-${sessionId}` 每 session 唯一鍵）＋claim 測試在案——行37 狀態、行373 逐字敘文（原殘 `127.0.0.1`）、行741/764 計數（⚠11→10、✅7→8）同步。
- 數值面複核刷新：config env14＋外讀1（`BNB_TW_V` lobby-handler 第241行）＝15、catch（含綁定）17＋無綁定5、warn3、TODO0——與史述 env14/catch18 差異＝計數口徑（config-only）與後續輪次重構，良性面不變。

### 軸2 「尚未/未實作」廣掃（逐處收窄或保留）
- README 5處：第15行 **收窄**（停權三路實核：C→S 2 登入、C→S 31 多帳號補掛＝authenticateOrAutoCreate status4 拒、C→S 6 重入＝handoff 904/928 拒；setBanUntil 零生產 caller＝在線即時踢除不存在）；第28行改述（C→S117＝第三十七輪架構界定維持忽略）；第27/79行 **第二波收窄**（114 審計＋A16 自發族，見下「軸2 續」）；第119行「啟動尚未完成」為行為描述＝誤報。
- spec「尚未」9處：692/2560 **本輪修**（見軸4）、2634 收窄（聊天指令面第二十三輪 A16 已審計＝23 停用＋18 自發＋2 房主閘，餘「其他封包」保留）、619/905/1396 **第二波收窄**（A6/A7 閉環註、單鏈分派實核，見下）；838/2397/2602 ＝真 pending 誠實保留（strict env 閘實機、UDP 解鎖實機、兔子短封包抵達）；另軸4 語意同步 1081/2426/2427/2428（非尚未標記、狀態字節/進房/報價/確認語意改寫，行數釘2638 零增行）。

### 軸3 Wave12 全抽核（10/10 全數實存）
- S→C78＝room-handler 第738/753行；C→S65 十欄＝lobby-handler 第1096-1127行；C→S66→S→C70＝shop-social-handler 第2079行（case66）＋第2091行（S→C70 build）＋types 第760行（builder，lobby 第970行＝C→S68 另一路由）；S→C84＝types 第591/594行；S→C207/237/206＝auth-handler 第286-297行；S→C118/119＝lobby 第143/156行；S→C185＝global-control 第15/55行；C→S323＝shop-social 第1231行；C→S322→213＝shop-social 第1206-1208行＋types 第1392行（S→C213 builder；原錨1386 為前函式收尾 brace，第四十六輪交叉驗證改正）；S→C29＝global-control 第9/32行。
- spec 第2560行標題 stale（「未實作…」前綴）→ 已改「（原未實作項，Wave12 已完成）」；測試釘面「未實作 S」字樣＝零殘留。

### 軸4 C→S100 深挖定案與交換協定對齊修（能修則修）
**CA 定案（三批 dig）**：
- 控制面 `sub_558F41`（CA 第324420行）：3552=Ex_BtEnter、3553=Ex_BtExchange（Button Exchange）、3554=Ex_BtConfirm（Button Confirm）、3555=Ex_BagRock；狀態機 `sub_558918`＝2 編輯（輸入+Confirm 可見）/3 單報價（Confirm 換 Ex_BtCancel 膚）/4 雙報價（＋Exchange 鈕可見）；狀態唯一來源＝S→C126 首位元組（`sub_55C14B`）＋cmd case10 內建 state2，S→C128 不遷狀態（`sub_5578FF` 純報價）。
- **語意反轉定案**：action5＝最終確認（3553→CExchangeDlg「Exchange Confirm Dialog」回3送5）、action2＝取消（3554 狀態3/4 Ex_BtCancel 膚＋對話框退離/60s 逾時皆送2）——我方舊 `CONFIRM:2` 為反轉（真機按取消會成交）、action5 未處理（真機永不能完成交換）。
- `sub_559DCC` cmd 全表1-14/17：6=ExCanceled、10=成功（雙報價負載＋CExchangeSuccessDlg＋state2）、14=ExLucciTax（case1/4/6/7/8/14 含 str、case10 含 sub_55D805×2、case5/9/11/12/13 裸）。

**落修（既有封包/欄位詞彙內、不加新 opcode）**：
- enum：`CANCEL:2`＋`FINAL_CONFIRM:5`（`CONFIRM` 移除）；`ExchangeRoomState` 加 `submittedSlots`（world-state 建室初始化行中性）。
- 進房：lobby case70 `S→C127 [12]` → `S→C126 [2,12]`（狀態2＋ExJoined）。
- submit：`submittedSlots.add` → `S→C126 [state(3/4),4,nick]`（首位元組由 slotIdx 改狀態）；reset(0/1) → `S→C126 [state,7,nick]`＋清提交位。
- **新增 action2 取消分支**：清我的報價＋提交位＋全確認 → 128 清＋`S→C126 [state,6,nick]`（ExCanceled）——安全向（決不觸發成交）。
- action5 最終確認：伙伴存在檢查前移 → 雙方確認 → execute → **補發 `S→C127 [10]`（slot0/slot1 各 [u32 lucci,u8 cnt,cnt×[u32 id,raw16]]）** → 128 清×2 → syncTrader（14/16/197）→129；`submittedSlots.clear`。
- 連動：protocol-catalog-api enum 釘、opcode-catalog v5 釘（「無專屬分支」→「已設專屬分支」）＋測試名、subopcode-observations test17 重寫（無伙伴→127[13] 零成交）、e2e（進房126、state3→取消→重提、state4、action5×2、cmd10→cmd14 雙方）、生成器三檔（opcode_subcommands C2S100 六值重寫＋S2C127 used/錨、generate dict wire/server/evidence×5、obs531/558/name118）→ catalog 再生（187/245/5/2 ✓）。
- spec 同位改6處：692（action 語意）、1081（state 字節）、2426（進房126[2,12]）、2427（submit state）、2428（5=確認/2=取消＋cmd10 前置）、2560（Wave12 標題）——行數釘2638 零增行。

**連動修（位移/型別）**：
- 引用重錨4處：generate-opcode-catalog.py +3 → 引用 415→418、480→483、534→537（測試列＋報告同句同步）；server-e2e +47 → 3657→3704（測試列＋報告兩處）。
- `initSentSessions Set<string>`→`Set<number>`（`sessionId: number` 型別矛盾，A12 面 typecheck 修——bun 測試不型檢故先前未曝）。
- 事故復原：server/node_modules 中途消失（成因未明、磁碟正常）→ `npm ci` 恢復12 包；期間 `npx tsc` 誤裝 tsc@2.0.4 stub（未入專案、無害，`npx tsc` 列為禁項再驗）。

### 軸2 續：靜態審計推進（同輪第二波）
- **C→S114 審計（README 第27行 收窄）**：我方＝room+match 閘＋**新增 `match.finished` 閘**（fail-closed、與 case146 一致）＋解析僅寫觀測快照（零結算零狀態變更，e2e 釘 p1/p2/objects）；客戶端建包點＝`CStageClearComponent::sub_50F105`（CA 第259246行定義、直接呼叫點唯一、虛擬分派）——階段/模式精確條件與149[14] 觸發語意待實機（A14）。114 註解 +6 行 → catalog serverCases 行錨再生。
- **自我模擬封包審計（README 第79行 收窄）**：A16（第二十三輪）已全列審計＝23 停用＋18 自發（全 `session.sendPacket` 自發、零資產面）＋2 房主閘——「尚未全面審核」收窄至遊戲處理/廣播路徑。
- **S→C243 分派掃（spec 第1396行 收窄）**：`sub_5E3AC9`（u16≠246 通用訊息分支，CA 第449967行）→ `sub_484668`（唯一呼叫 CA 第449978行）→ `sub_484465`（唯一呼叫 CA 第139785行）單鏈唯一——已檢視面無第二分派路徑，殘餘＝實機路由。
- **spec 第619/905行 收窄**：A6/A7 缺失軸閉環（子 opcode 分歧項全數定案或不可考界定）→ 兩處「尚未完整驗證」改閉環註（欄位形以 catalog evidence 為準、TCP/UDP 混列注記保留、舊推定表留供歷史對照）。
- **spec 第2634行 收窄**：「交接認證仍有漏洞」→ 已加 S→C4 session key 精確比對＋同 IP 離場連續性准入（A10/A11）；保留「其他封包未全面審核、不對不可信玩家開放」。
- **src「尚未/未實作/unverified」終掃＝6 處全定位零 stale**：auth 第1148行＝C36 一律拒絕分支使用者文案（by design，case36 首行 S→C59「密碼變更功能尚未開放」）、game 第1391/1430行＝115/116 簡化語意與拒信原因（實機面）、room 第1314行＝cmd14 重複扣稅顯示分歧（在案）、world 第1167行＝149[4] 兔子短封包（spec 第2602行 同項）、udp 第203行＝探測效果（手冊 §2）。

### 軸2 續2：第三波收窄（同輪）
- **spec 第1062行**：C→S90 可達性「待驗證」→ 第二十八輪已實證（case90 無 gameMode 閘＋越界安全回退、值域{0,1} bits1-3 恆0、練習房 ready→0 實存可達）——stale 清除；應答值真客戶端行為＝A14。
- **「opcode3/32 無速率限制」stale 舉例四面同步修正**（spec 第835/838行、README 第21行〔測試釘詞「opcode4 註冊已有 login-role 閘」保留〕、生成器 C→S6 server 文字→catalog 再生、報告第244行史述加更正註）——opcode3 **已由註冊預算把關**（A17：count-every-attempt、鎖中先回 generic 不讀庫）、opcode32/47＝純輸入回顯（無庫讀無狀態）；殘餘＝其餘未列入口。
- **spec 第2636行**：「UDP 路徑仍未完成安全審核」→ 已由 endpoint claim 把關（`canClaimUdpUid` fail-closed＋MTUDP/CRC 測試；B8 自報 UID＝知悉態、第四十五輪裁決記錄），整體仍未全面審核。
- **README 第26行**：與 A16 對齊（聊天指令面含18 自發已審計；殘餘＝遊戲處理/廣播封包）。
- **報告 C表 env 行**：14→15（config14＋`BNB_TW_V` lobby-handler 第241行外讀）。
- **第四十六輪「再三」內容交叉驗證批**（新令逐錨實核）：輪43/44/45/46 錨抽核 40+ 處全中——行錨（game:561、types:256/591/594、server:78、world:2686/2701、auth:939/904/928/286-297/1057、lobby:32/143/156/1096-1127、room:738/753、shop-social:22/1206-1208/1231、admin/global-control:9/15/32/55）＋ CA 錨（404689/392075/274849/238692/324420/259246/449967/449978/139785）＋ opcode-catalog.test:261 v5 釘行 均相符。**揪出改正 2 錨**：①C→S66→S→C70 鏈＝**shop-social 第2079/2091行**（原誤掛 lobby 32/966——966 實為 case68 readStr；S→C70 唯二送點＝lobby:970/case68 與 shop-social:2091/case66、builder＝types:760）；②C→S322→213 之 S→C213 builder＝**types 第1392行**（原1386 為前函式收尾 brace）。另 session 記憶「world:2766」系誤記（檔僅2712行、全文無引用，真錨2686/2701 已核）——散文行錨無測試守衛，本輪逐處 sed 實核補面、防錨漂移。

- 測試 **212/0/45,209 → 212/0/45,246**（+37＝e2e 取消/狀態/cmd10 斷言、subopcode 重寫、引用列行號）；第二、三波後維持 **212/0/45,246**；第四十六輪交叉驗證批（新增行錨入守衛抽取）＝**212/0/45,252**；`npm run check` 全綠（typecheck✓ catalog✓ test✓）、`git diff --check` ✓。
