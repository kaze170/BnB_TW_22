# BnB TW v22 Opcode 命名與來源索引

> 自動產生；修改 `server/tools/generate-opcode-catalog.py` 或來源後重建。名稱是工作名稱，不是官方名稱或相容性保證。

## 如何閱讀

- **方向與命名空間不能混用**：C→S、S→C、P2P UDP、伺服器 UDP 探測各自獨立；同一數字不代表同一功能。
- C→S 已抽查者採反編譯呼叫點的工作名稱，其他優先引用規格 §6.1；S→C 優先使用伺服器工作名稱。`待確認` 保留未知用途。這些不是官方名稱，也未逐項實機驗證。
- 規格來源為 `BNB_TW_V22_SERVER_SPEC.md` §6.1/§7.1，來源自身可能過時或互相衝突；原始 CA.exe 需另行核驗。程式位置是靜態搜尋結果，不保證路由可到達或語意正確。
- C→S `清單` 指程式的 CA_EXE_C2S_OPCODES，`相容` 指 SERVER_COMPAT_C2S_OPCODES；它們是現有分類，不代表已證明不屬於客戶端。
- 機器可讀完整資料（含封包欄位、候選函式與來源位置）：`server/src/protocol/opcode-catalog.json`；HTTP：`GET /api/protocol/catalog`。

## 已知差異與限制

- S→C：規格表有 `1, 53, 266` 而程式清單沒有；程式清單有 `55, 131, 287` 而規格表沒有。兩者合併列出，不判定孰對。
- C→S：規格 §6.1 有 `1, 2, 11, 31` 而客戶端清單沒有（`1` 在規格表為 UDP 描述）；客戶端清單有 `47` 而規格表沒有。另列伺服器相容清單。
- C→S 已知差異見下表；未標記差異不表示已核對。
- UDP 預設 compat 先試完整 frame、再試舊 relay header、最後試 raw bind/relay；格式可重疊，CRC 失敗可能落入 raw bind/relay（來源 UID 現受 world.canClaimUdpUid claim 把關，fail-closed，偽來源整包丟棄）。可選 frame-only 關閉 fallback；claim 把關與分流模式無關，位址＋slot 推測仍非驗證，可能影響舊功能。
- UDP 外框：`0x00693100` CRC 含長度 byte、`0x00693D00` 可迭代多 frame；Server 兼收舊 CRC(inner)，但只處理單一 frame。`0x005EC374` 的 8-byte 資料在 frame 內，Server 舊 relay header 在 frame 外，相容性未驗證。UDP 來源 UID 現受同位址 claim 把關；單播目標仍未驗證房間歸屬。
- 既有 `MTUDP_OPCODE_CATALOG` 的名稱／欄位與 `udp-server.ts` 的解析不一致（尤其 op 0）。此索引以伺服器目前的解析路徑命名，仍需真實封包確認。伺服器探測 op 2/5 不屬於 P2P op 2/5。
- 子碼表分開記錄方向、外層 opcode、判別欄位及階段；已列子碼並非全部子碼，無資料不代表沒有。名稱所據（僅伺服器／客戶端局部／兩者）和來源可在 JSON 查詢。
- 部分 C→S 已直接抽查 `CA.exe.c` 特定呼叫點，詳見下節與 JSON `clientAudit`；不代表窮盡全部發送分支，亦不保證伺服器相容或已實機驗證。
- 靜態掃描只收集四空格縮排的 handler `case`、數字字面量 `PacketWriter`、名稱含 `S2C` 的函式，可能漏掉間接分派、其他建構方式或條件分支。

## 客戶端呼叫點直接抽查

欄位只描述列出的函式與條件分支，未涵蓋其他可能使用同 opcode 的呼叫點。行號來自反編譯文字；仍須以實際封包或客戶端核驗。

| ID | 客戶端已檢視的欄位 | 對照目前伺服器 | 反編譯來源 |
|---|---|---|---|
| C2S_000 | 4 × u32，且在 sub_5CDBF2(4) 非零時再寫入第 5 個 u32。 | 依序讀取最多 4 個 u32 並回應快取資料，第 5 個欄位目前不解析。 | CA.exe.c:389973-390042 (0x005A1E40) |
| C2S_002 | u8 數量；每組依條件為 keyStr 帳密，或 u32 長度加 raw；帳密分支另可能附 str、u8；最後 raw(16)、u32。 | 目前僅按每組 keyStr 帳密解析，再讀取末尾 raw(16)、u32；條件分支尚未覆蓋。只在登入角色連線處理，頻道與商城連線忽略（客戶端建包限登入路由）。重複綁定由較新認證連線接管（斷開舊連線，rebindAccountSessions 釋放舊索引與 UDP 端點）。認證失敗受 per-IP 鎖定（60 秒內10 次→鎖60 秒、成功登入清零，常數 LOGIN_*；鎖定期在 scrypt 之前直接回失敗），自動建帳拒絕空密碼。 | CA.exe.c:439541-439643 (0x005D8BD8) |
| C2S_003 | sub_496AA6 為 str、u8；sub_498367 為 str。 | 讀取一個 str，未使用第一路徑所帶的 u8。 | CA.exe.c:153800-153938 (0x00496AA6), CA.exe.c:154900-155040 (0x00498367) |
| C2S_004 | sub_496D15 依旗標寫入 u8 開頭及多組 str/u8；sub_4985CD 寫入 5 個 str 和 u8。不同分支不可合併為單一固定結構。 | 固定讀取 str、str、str、str、u8，與上述分支不一致；尚未證明可互通。 | CA.exe.c:153939-154130 (0x00496D15), CA.exe.c:155041-155210 (0x004985CD) |
| C2S_005 | u8、u32；sub_5CEA88(6) 非零時再寫入 u16。 | 作為可選伺服器名稱字串並回覆 S→C 11，與已檢視的客戶端分支不同。 | CA.exe.c:339254-340092 (0x0056AF39) |
| C2S_006 | 5D8879：u8 count、每項 str/u32；5D893D：u8 count、每項 str/u32/u32，後接 u8/u32/u32；5D8A3F：u8 count、每項 str/u32，後接 u8。5D893D 第一、第二 u32 分別取自 5D92A8/5D92F2，與 566E08 讀取 S→C 4 後以 5D92B6/5D9300 寫入的兩個欄位對應。 | 初次交接（非重入）現在強制驗證 S→C 4 簽發的 session key：完整格式取每項第二個 u32、短形式取每項 value 欄，名字解析（nick 優先、loginId 次之）出的帳號必須通過 verifySessionToken（拒 0、精確比對、不消耗）且未停權，2P 另要求解析出的 UID 互異；短形式 value 欄若為公開 UID（5D92A8／offset95，真機短形建構 sub_5D8A3F 寫入）則改以同 IP 離場連續性准入（60 秒寬限、跨 IP 或無離場記錄一律拒絕），入場後仍走同一斷線與鎖定面；結構不符（count 非 1/2、缺字串或 u32、完整格式缺 9 尾）或驗證失敗一律直接斷線，不查庫、不自動建帳——autoRegister 只影響 opcode 2。符合 5D893D 結構的交接另以 nickname、uid 及 key 作頻道選擇提示（要求同帳且 rec.targetChannelId 一致），短形式在符合已觀察結構且所有提示指向相同目標時用於提示；提示只影響進入哪個頻道，不放行認證。同連線重入不驗 token，僅在頻道選頻階段、無房間、帳號索引與順序不變且未停權時處理（集合不符靜默忽略）。strict PE 錯誤仍於驗證前拒絕，短形式無 PE 欄位照舊通過。預設模式初次交接另有角色與階段閘門：僅頻道連線且 stage=Login 才解析，證據為所有客户端發送點（0x004C55BA 內聯、sub_5D893D 經 0x0056C0C8、sub_5D8A3F 經 0x004B3BF9/0x004B7B3E；sub_5D8879 無文字呼叫點）都在關閉舊 socket、以頻道表重設路由並重連成功（sub_5AC031 -> sub_5D847C -> sub_5D82E1）之後才在非空 socket 檢查下建包。預設模式不消耗、不過期（verify 不 consume）；初次交接驗證失敗另有 per-IP 鎖定（60 秒內10 次失敗→鎖60 秒、成功入場清零，嚴格模式失敗同樣計數）。實驗性嚴格模式只接受完整格式、檢查同批 1P/2P 的 nickname/UID/key 與目標及停權，120 秒內一次性整批消耗；短格式及同連線重入不支援。其他入口中，登入（opcode 2/11/33）失敗已同受 per-IP 鎖定（同規格、成功清零）且自動建帳拒絕空密碼；opcode 4 註冊已有 login-role 閘＋獨立 per-IP 嘗試預算（同 LOGIN_*、每次嘗試計數成功不清零）；opcode 3 存在性查詢已由註冊預算把關（A17：count-every-attempt、鎖中先回 generic 不讀庫）、opcode 32/47 純輸入回顯無庫讀；仍無速率限制者為其餘未列入口。整體仍未驗證實機相容，不可公開部署。 | CA.exe.c:439390-439424 (0x005D8879), CA.exe.c:439425-439465 (0x005D893D), CA.exe.c:439466-439500 (0x005D8A3F), CA.exe.c:335863-336158 (0x00566E08), CA.exe.c:439862-439867 (0x005D92A8), CA.exe.c:439868-439874 (0x005D92B6), CA.exe.c:439887-439892 (0x005D92F2), CA.exe.c:439893-439899 (0x005D9300) |
| C2S_007 | 兩個呼叫點均發送一個 str，內容分別讀取 CA_Crash_info.nfo 與 Crash_CA.dmp.log。 | 被通用分支接收並直接返回，未讀取或保存當機文字。 | CA.exe.c:395982-396016 (0x005A885A), CA.exe.c:432806-432839 (0x005D090B) |
| C2S_008 | 5D06FA：u8(1)、u32 長度、raw(長度)；5D137C：u8(0)、u32。兩路徑均處理 Crash_CA.dmp。 | 不解析當機報告，僅回覆 S→C 9 的時間值；不是完整檔案接收實作。 | CA.exe.c:432708-432755 (0x005D06FA), CA.exe.c:433296-433329 (0x005D137C) |
| C2S_009 | 已檢視的三個呼叫點均寫入一個 u32；數值業務意義待核對。 | 把 u32 視為 sessionKey，回傳頻道清單及人數，非零時另回 S→C 76。 | CA.exe.c:184501-184537 (0x004B94A6), CA.exe.c:335863-336158 (0x00566E08), CA.exe.c:404623-404775 (0x005B21B5) |
| C2S_010 | 563721、5B2878 各寫入 str；567400 發送空負載。S→C 4 處理器（sub_563721/sub_5654E8）成功分支逐世界名發 [10, str] 後 ReqDisconn；str 線格式 [u16 len][bytes]（sub_6956C0 經 vtable+80）。客戶端接收側：S→C 10 清單由 CStage/CWebLoginProc 0x005D42CF 解析、S→C 12 人數由 CSelectServerStage 0x0056AB92 解析；選服階段本身無任何建包（sub_56A1E7..sub_56A9EB 區間零 ctor）。 | 空負載與字串負載（世界名）＝清單請求，回 S→C 10 頻道清單＋S→C 12 人數（與三個呼叫點及 S→C 4 後 [10, str]×N 流程一致）；僅 4-byte 小端索引 ≤0xFFFF 走選頻 → S→C 7（字串首元組落在 u32 byte2 → 值 ≥0x200000，永不誤判為小索引；<4 bytes 一律清單）。選頻不再替換已發出的 key；僅所有記錄均屬該登入連線、或經 C→S 6 交接驗證的頻道連線（記錄 channelSessionId 標記、重新簽發即失效）時更新目標，其他情況仍回成功但不更新。C→S 6 完整格式匹配時可選對頻道，但失敗仍可能放行至預設頻道；頻道連線重選（S→C 75 → C→S 9 → S→C 76 後）已由交接標記支援 retarget，stale 連線仍只回成功不改記錄。 | CA.exe.c:333196-333778 (0x00563721), CA.exe.c:336159-336521 (0x00567400), CA.exe.c:404950-404999 (0x005B2878) |
| C2S_011 | keyStr(seed 0x11223344)、keyStr(seed 0xAABBCCDD)、raw(16)、u32；第一個字串的構造包含 GI=。 | 將兩個字串作本地帳號／密碼使用並可自動建帳；沒有對外 Beanfun token 驗證。只在登入角色連線處理，頻道與商城連線忽略。重複綁定由較新認證連線接管（斷開舊連線，rebindAccountSessions 釋放舊索引與 UDP 端點）。認證失敗受 per-IP 鎖定（60 秒內10 次→鎖60 秒、成功登入清零，常數 LOGIN_*；鎖定期在 scrypt 之前直接回失敗），自動建帳拒絕空密碼。 | CA.exe.c:439256-439321 (0x005D85A0) |
| C2S_012 | u8 狀態；成功時接 5 個 str、2 個 u32，失敗時僅 u8(0)。 | 讀取狀態與最多 5 個 str、2 個 u32 後丟棄資料；未保存或驗證。 | CA.exe.c:196135-196228 (0x004C667A) |
| C2S_013 | 兩個大廳呼叫點均送出空負載。 | 空負載分支移出房間、切換至選單並發送 S→C 75；另有非空的相容分支。 | CA.exe.c:190120-190134 (0x004BF661), CA.exe.c:192014-192029 (0x004C1944) |
| C2S_014 | u32 timeGetTime、u32 全域狀態值；後者是否固定為磁碟 PE CRC 需另行追蹤。 | 讀取兩個 u32，依 strictPeCrc 選擇驗證並回傳 S→C 18。 | CA.exe.c:397933-397963 (0x005AA9CC) |
| C2S_016 | 已檢視的 4A3E36 先送 opcode 72，重設為 16 後寫入一個 str；可能另有其他呼叫點。 | 讀取名稱並回覆玩家查詢結果 S→C 71。 | CA.exe.c:165678-165794 (0x004A3E36) |
| C2S_020 | 兩個 str；寫入目標及文字的語意由 sub_4AD598 的聊天上下文推定。 | 按目標及訊息兩個字串作密語處理；舊規格表的好友清單名稱不符此呼叫點。 | CA.exe.c:173968-174435 (0x004AD598) |
| C2S_021 | 聊天房路徑為 u16/u32/str/u8(1)，備戰室路徑為 u16/u32/str；不代表所有聊天階段分支。 | 讀取 u16/u32/str，再視剩餘長度讀 u8；多個管理測試指令已停用，天梯指令限房主連線，其他指令及封包仍未充分檢查。 | CA.exe.c:180488-181020 (0x004B4F83), CA.exe.c:212633-213139 (0x004DB16C) |
| C2S_027 | u32、u16；圖示 ID／版本的含意來自呼叫上下文，仍屬語意推定。 | 6B 分支以公會 ID／版本處理；另有 1B 地區分支，此呼叫點未證明該分支。 | CA.exe.c:383094-383116 (0x0059A700), CA.exe.c:385674-385796 (0x0059CE8B) |
| C2S_028 | u32、u16；唯一建構 sub_59B5A2，呼叫者 0x59D0D4 於 (int)a3 > v8[18]（收到版本高於本地）時觸發——圖示／公會標記版本比較回報已證。 | 以物品 UID 裝備（僅限擁有者且槽位 ≤12，否則整包忽略）／公會 ID 判斷分支；非擁有且非公會的 id 不再落入裝備分支——setEquipState 先清後寫，外來 id 的 owner-scoped UPDATE 命中0 列會清空裝備並廣播清空結果。公會分支回 S→C 33。與客戶端圖示版本呼叫點的用途可能不同。 | CA.exe.c:384096-384110 (0x0059B5A2), CA.exe.c:385797-385864 (0x0059D0D4) |
| C2S_029 | 兩個 str；第二個字串依 sub_5CDBF2(64) 條件可使用 MD5 處理後的值。 | 當作帳號復原並回 S→C 61；與 NexonClub 對話框呼叫點不一致。 | CA.exe.c:119931-119978 (0x0046BABD), CA.exe.c:120353-120362 (0x0046C265) |
| C2S_031 | u8 count，每項 keyStr(seed 0x11223344)、keyStr(seed 0x44332211)。 | 讀取 1–2 組帳密，驗證成功後補入 session.accounts；停權帳號拒絕。只在登入角色連線處理：建包器 0x005D8494 帶 facade+20 == -1 login 路由守衛（與 2/11 同），且已審 CA.exe.c 全 .text 反編譯（26,982 函式、0x401000–0x7A1B60）無任何呼叫點、& 引用或其他 opcode 31 建構——此建置中為死碼，任何潛在發送亦受 login 路由約束；頻道／商城連線一律忽略。 | CA.exe.c:439212-439255 (0x005D8494) |
| C2S_032 | u8 數量，接著每項 str、u8、u32。 | 當作兩個字串的身分預檢並回 S→C 62，並未處理此 EKey 負載。 | CA.exe.c:329998-330093 (0x0055FB0B) |
| C2S_033 | u8 數量、u8 隨機值，每項 keyStr、keyStr、str、u8。 | 讀數量、隨機值及每組 keyStr 帳密；未消耗各組後面的 str、u8，雙帳號解析可能錯位。只在登入角色連線處理（CLoginStageChina 分派 eKey 挑戰時建構），頻道與商城連線忽略。重複綁定由較新認證連線接管（斷開舊連線，rebindAccountSessions 釋放舊索引與 UDP 端點）。認證失敗受 per-IP 鎖定（60 秒內10 次→鎖60 秒、成功登入清零，常數 LOGIN_*；鎖定期在 scrypt 之前直接回失敗），自動建帳拒絕空密碼。 | CA.exe.c:331392-331533 (0x00561394) |
| C2S_034 | 兩條路徑均為 u8 分支（0 或 1）、str：branch0＝一般 ID（cmd6001、edit+172、DescID/LO_Bt_IDCheck）、branch1＝PT ID（cmd6007、edit+2092、DescPTID/LO_Bt_IDCheckPT）；str＝輸入 ID，送前 sub_5C8E09 本地格式驗證。 | 共用 34–36 的字串解析分支，將首個 u8 當作 str 長度開頭，與已檢視負載不一致。 | CA.exe.c:156450-156570 (0x0049A5CA), CA.exe.c:156571-156691 (0x0049A7F4) |
| C2S_035 | [str ID(edit+172), str pwd(edit+812), str ptId(edit+2092), str echoA, str echoB, u8 gender, str g1, str g2]；echoA/B＝S→C46 status2 所附5串中2串（sub_563359 byte==2、sub_460316 比對後送）；gender＝*(this+1780)==4（cmd6004/6005 二態）；g1/g2＝全域 n0xB_0 field279/285 快取。 | 共用 34–36 的字串解析分支，僅讀取最多 3 個字串（35 前3串對齊 ID/pwd/ptId），未處理剩餘欄位。 | CA.exe.c:156739-156799 (0x0049AB07) |
| C2S_036 | [str pwd(edit+812), str ptId(edit+2092), u8 gender(*(this+1780)==4)]；gate＝ID 格式 sub_5C8E09 ＋ pwd(+812)==confirm(+844)（sub_4847FE，失敗 DescPwdConfirm 不送）。 | 舊實作未經認證即可更新任意密碼；現一律回覆 S→C 59 失敗，不再更新。密碼變更不可用；客戶端 cmd6009 流程已全定（第三十六輪）、原服驗證面不可考。 | CA.exe.c:157228-157460 (0x0049B6E4) |
| C2S_037 | u8(11)、u32(0)；相同函式在另一分支發送 C→S 316。 | 忽略負載，回覆 S→C 36 的商城位址。 | CA.exe.c:285202-285246 (0x00529AFB) |
| C2S_038 | u8 mode、u8 count、每組 str/u32、u8、u32；可由 sub_5AA68F 傳送，另有 C→S 318 分支。 | 解析 mode、count 及 str/u32；不驗證該 u32，也未處理尾端 u8/u32。該字串與 u32 一律不作為身分證據：連線若無已附加帳號則拒絕入場，不依字串綁定帳號；商城入場只接受既有頻道交接帳號，獨立商城埠因此無可用驗證流程，遊戲內 C→S 316/318 直通隧道為支援路徑。商城／自由市場階段生命週期封包（C→S 269/316/317/319/321/324/325/328）同樣要求已附加帳號，未附加帳號的連線不能開啟隧道或偽造 Shop／UserMarket 階段。 | CA.exe.c:285368-285420 (0x00529D8E) |
| C2S_040 | u8(0)，sub_4A29A1 以 sub_57B68E 指定 opcode 40。 | 讀取可選 u8 並回傳 S→C 50；舊規格表將其命名為個人設定變更。 | CA.exe.c:164403-164418 (0x004A29A1), CA.exe.c:164419-164427 (0x004A29EC) |
| C2S_044 | u8、u32、u32；唯一建構 CQuestWnd::sub_551AE2（0x00551AE2，先前註解誤引不存在的 0x0055297E）：u8＝CQuestWnd+304 選擇索引（與 quest 表查表索引同源），u32#1＝查表任務 id（>0 閘），u32#2＝點擊清單槽 n1002-1003（0..19）；客戶端本地標記已領並重整。欄位對應已證。 | 解讀成玩家索引、任務 ID、獎勵位置並執行領取——與客戶端建包欄位對應已證（u8=1P/2P 玩家索引、u32#1=任務 id、u32#2=清單槽，伺服器以 questId 領取、槽位僅由客戶端本地標記）。 | CA.exe.c:317869-318000 (0x00551AE2) |
| C2S_046 | 3 個 str；第二個字串依 sub_5CDBF2(64) 條件可使用 MD5 處理後的值。 | 按三個字串尋找帳號並回 S→C 61；與此呼叫點的欄位數量一致，業務語意尚需驗證。 | CA.exe.c:153133-153186 (0x00495C32), CA.exe.c:153187-153221 (0x00495D4F) |
| C2S_047 | 兩個 str；建構參數由區域變數 n47 指定。 | 按兩個字串處理，並僅以字面值 invalid 判定失敗；不是完整身分驗證。 | CA.exe.c:151482-151604 (0x00493A3F) |
| C2S_072 | u8/u8/str；相同函式隨後以該名稱發送 C→S 16。具體子操作意義須依呼叫參數驗證。 | 讀取兩個 u8 和 str，依首欄增刪好友並回傳清單；子操作語意尚待完整比對。 | CA.exe.c:165678-165794 (0x004A3E36) |
| C2S_100 | 00558142 發送 u8 n3；n3=3 時再呼叫 sub_55CF70 寫報價資料。00558278 依交易對話框回傳值送 5 或 2。控制面（sub_558F41）：3552=Ex_BtEnter（金額輸入）、3553=Ex_BtExchange（交換鈕，狀態4 顯示→對話框）、3554=Ex_BtConfirm（狀態2=報價確認送3、狀態3/4 換 Ex_BtCancel 膚送2）、3555=Ex_BagRock（鎖定）。 | 第四十六輪定案：0/1=重設族（清報價+提交位+確認、S->C 126 狀態回推）、3=提交報價、2=取消（S->C 127 case6 ExCanceled）、5=最終確認（雙方確認原子成交＋S->C 127 case10 成功負載）、255=錯誤；全部狀態遷移經 S->C 126 首位元組（2=編輯/3=單報價/4=雙報價）。 | CA.exe.c:323741-323760 (0x00558142), CA.exe.c:323801-323824 (0x00558278), CA.exe.c:324420-324611 (0x00558F41), CA.exe.c:324108-324419 (0x00558918), CA.exe.c:326189-326302 (0x0055B374) |
| C2S_108 | sub_4E8DC1 經 sub_57B69C 初始化 108，再用虛擬方法 +32/+36 依序寫 tag、16 位欄位、4 個 byte 欄位、16 位欄位；寬度依現有寫入器與參數型別推定，vtable 仍須獨立核對。sub_4EE238 將水球移動參數排入此快取。 | 至少 9 bytes 作移動水球並送 S→C 139；不足 9 bytes 在伺服器中走防禦分支。已檢視 CA decomp 僅找到 sub_4E8DC1 固定 9 bytes 發送路徑（快取閘、寫滿7欄），未找到短形／空負載發送者；這是靜態盤點，不是封包觀測。已檢視 CA decomp 將 C→S 111 []（0x004EBAA0）指向載入握手，但此為靜態推論；伺服器模擬按每 session 首包處理，真實客戶端時序待 A14。 | CA.exe.c:225599-225624 (0x004E8DC1), CA.exe.c:225335-225354 (0x004E8968), CA.exe.c:230439-230486 (0x004EE238), CA.exe.c:225992-226074 (0x004E9399), CA.exe.c:561765-561779 (0x00695DF0) |
| C2S_109 | 五建構點同構 [u16 bombUid, u8 x, u8 y, u16 tail]（6B；sub_695650=writeU16、sub_695630=writeU8，以 C→S 114/116 已定案反推）；tail＝計時量已定：0=即時引爆、非零=延遲 ms（字面 300 或 2*(100-clock)／1200*i/1000-2*clock，共用 dword_929D6C+72 時基）。 | 尾值零／非零分支引爆／落位，缺少完整 u16 時預設零；轉播 S→C 139 時改為固定 mode0通用落地（原把 tail 低位塞 mode＝300→0xC→誤觸滑行 dir8；客戶端 sub_4EC6AE 高半=mode：0..3 落地樣式、>3 滑行 dir=mode-4，低半=slot）。 | CA.exe.c:84764-84870 (0x00443339), CA.exe.c:230439-230486 (0x004EE238), CA.exe.c:89108-89171 (0x0044846F), CA.exe.c:91111-91209 (0x0044B172), CA.exe.c:232562-232923 (0x004F0C84) |
| C2S_114 | 0050F105 對 150 分支呼叫 0050EA21；後者送 u16 p1、u16 p2、u16 count，逐筆寫 2 個 u8＝空格座標對 [colX, rowY]（sub_4E10A1 資格、上限195＝13×15、洗牌）；p1/p2＝事件目標中心像素 (x, y)（sub_50E3F0 n4==4 快取、prop3→sub_45B3E1＝(45B215,45B24D)、÷40即格；條件 v11[1]∈{3,8}＋prop12 連結非空，否則 ctor 初值 (1,1)）。 | 至少 6 bytes 時讀 3 個 u16，逐筆已按 2 個 u8 解析（原按 2 個 u32 與客戶端不一致的分歧已修）；短於 6 bytes 的負載忽略、不再觸發結算；其餘分支審核完成：全 decomp C→S114 唯一建構＝0x0050EA21、無其餘發送分支（第三十四輪）。 | CA.exe.c:259245-259279 (0x0050F105), CA.exe.c:258955-258996 (0x0050EA21) |
| C2S_115 | 005193BA（CGONpcAttackMon：閘 vtable+220、this+119 timeGetTime 冷卻）、0051C412（script event9：sub_51C592/sub_51A290 case9 → vtable+276 攻擊方法族）各寫 u16 物件 uid（vtable+160 getter——證據：類內兩處與 sub_579EE3(dword_96ED48, uid, 1) 同用、另有 !=0 檢查）與 u16 攻擊參數（腳本事件9 參數/呼叫者 n32）；送出後轉攻擊態（+27/+15；態27..30 見 sub_518CA5）。第二欄＝腳本事件9參數直傳（CA面零本地消費、席位無客戶端側證據可產）。 | 在 Game 階段以簡化方式按怪物 ID 與席位處理，要求席位屬於傳送 session 且存在於 match，並要求攻擊者實際位置與怪物同格或相鄰（40px 網格），跨圖偽造命中被拒；席位解讀為保守 fail-closed 簡化（第二欄實為攻擊參數鏈、是否席位未證），事件語意及客戶端相容性未完全證實。 | CA.exe.c:269070-269098 (0x005193BA), CA.exe.c:271977-271999 (0x0051C412) |
| C2S_116 | 00518C4F（CGONpcAttackMon：無閘、無冷卻）寫 u8 物件 uid（vtable+160，同115 getter）與 u16 攻擊參數（同115 參數鏈）；舊規格表欄位次序寫反已更正（現行 u8,u16 正確）。第二欄＝腳本事件9參數直傳（CA面零本地消費、席位無客戶端側證據可產）。 | 在 Game 階段以簡化方式按 u8 怪物 ID 與 u16 席位處理，要求席位屬於傳送 session 且存在於 match，並要求攻擊者實際位置與怪物同格或相鄰（40px 網格），跨圖偽造命中被拒；席位解讀為保守 fail-closed 簡化（第二欄實為攻擊參數鏈、是否席位未證）。舊規格表將欄位次序寫反。 | CA.exe.c:268494-268510 (0x00518C4F) |
| C2S_117 | 0051FFA0、0045B999 發 u16、u16(0)、str；0051F5CD 的 1 後接 u8，8/9/10 後接兩個 u16；0051D5C5 的 2 後接 u32、u16；來源物件完整 32 位欄位等於 6 時再接兩個 u16。其他呼叫點的運算值待驗證。 | Game 階段不處理此封包，不再將事件錯當傷害；真正的腳本事件功能尚未實作。非 Game 階段 room-handler 當巨集文字，尚未證明符合所有客戶端路徑。 | CA.exe.c:105560-105599 (0x0045B999), CA.exe.c:275456-275491 (0x0051FFA0), CA.exe.c:272959-273111 (0x0051D5C5), CA.exe.c:274848-274945 (0x0051F5CD), CA.exe.c:271458-271487 (0x0051BBDA) |
| C2S_297 | 004810F3 發送 3 個 str；由訊息文字長度與錯誤提示上下文推定為訊息提交。 | 以第一字串是否等於目前使用者及第二字串是否為有效目標區分寄信／建立公會；此分流不是客戶端呼叫點已證實的完整用途。 | CA.exe.c:137021-137228 (0x004810F3) |
| C2S_298 | 0047F58F 發送 str、u8(0)；005E415C 發送 str、u8(1)，依本機帳號數可發送多次。 | 帶字串時讀入並忽略該 u8，按目前帳號載入郵件；另將空負載視為公會名冊請求。1 的客戶端語意及該分支相容性待查。 | CA.exe.c:135453-135467 (0x0047F58F), CA.exe.c:450284-450336 (0x005E415C) |
| C2S_299 | 0047FDCB 發送 str、u32，後者從目前選取的列表資料取出；具體 ID 語意依 UI 上下文推定。 | 有足夠剩餘資料時讀 u32 並刪除郵件；否則把首字串作公會名稱並嘗試加入。 | CA.exe.c:135934-135963 (0x0047FDCB) |
| C2S_300 | 0047F5F7 發送一個 str，並清除目前對話框的選取狀態。 | 有字串時清除目前帳號所有郵件；空負載另作退出公會。客戶端欄位的具體身分語意待查。 | CA.exe.c:135468-135483 (0x0047F5F7) |
| C2S_301 | 全 .text 唯一建構＝ctor3 空形，位於 CLobbyStage::sub_4C99DC（大廳 routine，同函式發 C->S 12 與 LoadingChannelInfo）；閘＝sub_5CDBF2(1) 且掃描全域 dword_971BE4 每槽狀態 byte >=7（slot 0/1）。字串形態無任何客戶端建構。已定結構＝公會階段建置（CLobbyStageGuild::sub_4C0E47→sub_4C99DC）時 LocalPlayerFlag 滿格空通知：perm(1) 且 dword_971BE4[lp0/1]≥字面7（S→C123/S→C16/0x4F2F8B 寫入、UI sub_5B3165 閾 perm(12)?1:7）；旗標值域業務名稱未識別。 | 空負載關閉 shopTunnelOpen——大廳情境下該旗標本為 false（等效無副作用），商店情境的crafted關閉僅影響自己（安全方向）；非空字串則更新公會公告，受 updateGuildNotice 的 guildId!==0 且 masterUid===userUid 雙重把關，且無客戶端建構（server-only 面）。 | CA.exe.c:198555-199274 (0x004C99DC) |

## 子 opcode／命令索引（140 個已整理分支）

以下僅列已整理分支；條件與來源限定在所標示的函式／handler，不能推定其他階段和未列值。各方向子碼互不等同；例如 C→S 113 與 S→C 144 不保證鏡像。來源與原始 anchor 一併保存在 JSON。

| 方向與外層 | 判別欄位 | 值 | 工作名稱（依據） | 所檢視的行為與限制 | 來源 |
|---|---|---|---|---|---|
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 0 | 陣亡處理 [server-handler-only] | 讀取 3 個 u8；dropCnt 非零時可讀 u32，更新陣亡狀態。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 1 | 狀態資料轉送 [server-handler-only] | 有 8 bytes 時讀取兩個 u32，否則逐 byte 轉送。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 2 | 受困狀態 [server-handler-only] | 讀取兩個可缺省的 u32，設定受困並輸出兩個 u32。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 3 | 解除受困／護盾 [server-handler-only] | 支援 1 byte 或 2 bytes 輸入，輸出 1 byte。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 4 | 水泡破裂／掉落 [server-handler-only] | 讀取 killer、count 與三 byte 掉落項目；更新狀態。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 5 | 飛鏢操作（伺服器解讀） [server-handler-only] | 伺服器讀取兩個 u8 與兩個 u16 並送 144，另送 145；144 的客戶端接收分支卻是 count 與 count×(u8,u16,u16)，不可視為對稱。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 6 | 強制淘汰 [server-handler-only] | 不讀額外欄位，更新生存狀態並廣播。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 7 | 救援／脫困 [server-handler-only] | 與 8 共用處理，更新受困與針數。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 8 | 救援／脫困 [server-handler-only] | 與 7 共用處理，更新受困與針數。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 9 | 跳躍／位置操作 [server-handler-only] | 讀取三個 u8，更新位置並轉送。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 10 | 狀態效果 A [server-handler-only] | 不解析額外欄位，廣播共同前綴。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 11 | 狀態效果 B [server-handler-only] | 不解析額外欄位，廣播共同前綴。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 12 | 目標救援 [server-handler-only] | 讀取 u8、u32；目標脫困並輸出。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 13 | 護盾到期 [server-handler-only] | 清除伺服器護盾時間，逐 byte 轉送餘下資料。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 14 | 特殊針效果 [server-handler-only] | 讀取兩個 u8，更新受困與護盾並轉送。 | server/src/handlers/game-handler.ts:590-963 |
| C2S_113 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 15 | 救援硬幣效果 [server-handler-only] | 接受短型或三個 u8 開頭的長型，產生簡化回覆。 | server/src/handlers/game-handler.ts:590-963 |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 0 | 玩家陣亡事件 [client-receiver-partial] | 特定角色狀態成立時讀取 3 個 u8；不在此函式直接讀取 seed。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 1 | 角色狀態更新 [client-receiver-partial] | 依角色狀態呼叫 sub_44AF53；其內部欄位未於此表展開。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 2 | 角色狀態觸發 2 [client-receiver-partial] | 此分支直接呼叫角色 vtable +200，無直接尾欄位讀取。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 3 | 角色狀態觸發 3 [client-receiver-partial] | 直接讀取一個 u8，交給角色 vtable +204。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 4 | 水泡破裂／散落 [client-receiver-partial] | 先讀一個 u8，再讀 count，接 count×3 個 u8。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 5 | 多角色座標／狀態事件 [client-receiver-partial] | 讀 u8 count，再依 count 讀 u8、u16、u16；與伺服器的飛鏢輸出格式不同。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 6 | 角色強制狀態事件 [client-receiver-partial] | 直接呼叫 sub_44D9BC，無直接尾欄位讀取。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 7 | 角色救援事件 7 [client-receiver-partial] | 依角色狀態呼叫 vtable +192，無直接尾欄位讀取。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 8 | 角色救援事件 8 [client-receiver-partial] | 依角色狀態呼叫 vtable +176，無直接尾欄位讀取。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 9 | 位置跳躍事件 [client-receiver-partial] | 讀取 3 個 u8，第三個拆成高低半 byte。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 10 | 角色狀態效果 A [client-receiver-partial] | 呼叫 sub_448372，無直接尾欄位讀取。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 11 | 角色狀態效果 B [client-receiver-partial] | 呼叫 sub_4483E9，無直接尾欄位讀取。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 12 | 雙人針效果 [client-receiver-partial] | 先讀 u8 目標；本地玩家條件成立時跳至共用尾段讀 u32。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 13 | 角色狀態解除 [client-receiver-partial] | 呼叫 vtable +204 並傳入 0，無直接尾欄位讀取。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 14 | 角色特效與狀態 [client-receiver-partial] | 直接讀 2 個 u8。 | CA.exe.c:233889-234141 (0x004F267E) |
| S2C_144 | tag byte 高 4 bits（低 4 bits 為 slot；後接 u16/u16） | 15 | 救援硬幣效果 [client-receiver-partial] | 本地玩家時條件性讀 u8，非零再讀 u32；其他角色路徑不讀尾欄位。 | CA.exe.c:233889-234141 (0x004F267E) |
| C2S_118 | 第 2 個 u8（第 1 個為 slot） | 1 | 水球操作 1 [selected-client-sender-and-server] | 先寫 slot、1，再寫 4 個 u8；伺服器按位置、威力與旗標處理。 | CA.exe.c:227077-227099 (0x004EA34D), server/src/handlers/game-handler.ts:355-482 |
| C2S_118 | 第 2 個 u8（第 1 個為 slot） | 2 | NPC 地圖事件 2（非滑行） [selected-client-sender-and-server] | 先寫 slot、2，再寫 a5(type)、a4(rowY)、a3(colX)；唯一建構 sub_4EA457 緊鄰 C→S117 腳本路徑——伺服器登錄 trap 並廣播 S→C181，絕非水球滑行（滑行僅 C→S123/108）。 | CA.exe.c:227120-227141 (0x004EA457), server/src/handlers/game-handler.ts:355-482 |
| C2S_118 | 第 2 個 u8（第 1 個為 slot） | 3 | 特殊水球操作 3 [selected-client-sender-and-server] | 先寫 slot、3，再寫 4 個 u8、u16、2 個 u8；伺服器按特殊水球處理。 | CA.exe.c:227141-227170 (0x004EA4E1), server/src/handlers/game-handler.ts:355-482 |
| C2S_118 | 第 2 個 u8（第 1 個為 slot） | 4 | CGOSealBomb 事件 4（非滑行） [selected-client-sender-and-server] | 先寫 slot、4，再寫 a5(arg)、a4(tileY)、a3(tileX)；唯一建構 sub_4EA3CD（呼叫者 CGOSealBomb::sub_51CD32）——伺服器廣播 S→C180，絕非水球滑行。 | CA.exe.c:227099-227120 (0x004EA3CD), server/src/handlers/game-handler.ts:355-482 |
| C2S_117 | 對戰物件路徑：首個 u16 後的 u16 事件值 | 0 | 腳本文字事件 [selected-client-sender-and-server] | 後接 str；兩個已檢視呼叫點。 Server 在 Game 階段暫不處理此封包（case117 return true）；第三十七輪架構界定（A1 收）：遊戲分派40 opcode 直接接收面無物件屬性同步 case、跨客戶端由已同步觸發道（118→181、119→149·155、S→C125 時鐘）決定性導出——維持忽略＝安全（測試釘）。 | CA.exe.c:105560-105600 (0x0045B999), CA.exe.c:275456-275492 (0x0051FFA0), server/src/handlers/game-handler.ts:1388-1396 |
| C2S_117 | 對戰物件路徑：首個 u16 後的 u16 事件值 | 1 | 地圖物件狀態事件 1 [selected-client-sender-and-server] | 後接 u8；欄位業務語意定案：＝mapscript XML 通用屬性 @attr0..@attr8 透傳（schema `MapObject/ScriptObject[i]/ActionList[j]/action[k]/@attrN`、載入器 sub_512D82（CA 第263120行）逐 attr0..8 讀入動作記錄——schema 無業務別名、語意＝地圖編輯側約定、binary 內不存在）；發送面 sub_51F5CD（CA 第274848行）RTTI 轉 CGONpcObject 後送 [u16 uid(vtable+160), u16(1), u8 this+16]、≠-1 閘；同函式另本地派 script event 14/9/22 非封包。 Server 在 Game 階段暫不處理此封包（case117 return true）；第三十七輪架構界定（A1 收）：遊戲分派40 opcode 直接接收面無物件屬性同步 case、跨客戶端由已同步觸發道（118→181、119→149·155、S→C125 時鐘）決定性導出——維持忽略＝安全（測試釘）。 | CA.exe.c:274848-274946 (0x0051F5CD), server/src/handlers/game-handler.ts:1388-1396 |
| C2S_117 | 對戰物件路徑：首個 u16 後的 u16 事件值 | 2 | 物件動作事件 2 [selected-client-sender-and-server] | 後接 u32、u16；來源物件完整 32 位欄位等於 6 時再接 2 個 u16。 Server 在 Game 階段暫不處理此封包（case117 return true）；第三十七輪架構界定（A1 收）：遊戲分派40 opcode 直接接收面無物件屬性同步 case、跨客戶端由已同步觸發道（118→181、119→149·155、S→C125 時鐘）決定性導出——維持忽略＝安全（測試釘）。 | CA.exe.c:272959-273112 (0x0051D5C5), server/src/handlers/game-handler.ts:1388-1396 |
| C2S_117 | 對戰物件路徑：首個 u16 後的 u16 事件值 | 8 | 地圖物件狀態事件 8 [selected-client-sender-and-server] | 後接 2 個 u16；欄位業務語意定案：＝mapscript @attr 通用屬性值透傳（schema 無業務別名、載入器 sub_512D82（CA 第263120行）——語意屬地圖編輯約定）；發送面同 sub_51F5CD 送 [u16 uid, u16(8), u16 this+40, u16 this+44]，sub_443DAF（CA 第85326行）＝點對≠(-1,-1) 配置閘。 Server 在 Game 階段暫不處理此封包（case117 return true）；第三十七輪架構界定（A1 收）：遊戲分派40 opcode 直接接收面無物件屬性同步 case、跨客戶端由已同步觸發道（118→181、119→149·155、S→C125 時鐘）決定性導出——維持忽略＝安全（測試釘）。 | CA.exe.c:274848-274946 (0x0051F5CD), server/src/handlers/game-handler.ts:1388-1396 |
| C2S_117 | 對戰物件路徑：首個 u16 後的 u16 事件值 | 9 | 地圖物件狀態事件 9 [selected-client-sender-and-server] | 後接 2 個 u16；欄位業務語意定案：＝mapscript @attr 通用屬性值透傳（schema 無業務別名、載入器 sub_512D82（CA 第263120行）——語意屬地圖編輯約定）；發送面同 sub_51F5CD 送 [u16 uid, u16(9), u16 this+32, u16 this+36]、雙≠-1 閘。 Server 在 Game 階段暫不處理此封包（case117 return true）；第三十七輪架構界定（A1 收）：遊戲分派40 opcode 直接接收面無物件屬性同步 case、跨客戶端由已同步觸發道（118→181、119→149·155、S→C125 時鐘）決定性導出——維持忽略＝安全（測試釘）。 | CA.exe.c:274848-274946 (0x0051F5CD), server/src/handlers/game-handler.ts:1388-1396 |
| C2S_117 | 對戰物件路徑：首個 u16 後的 u16 事件值 | 10 | 地圖物件狀態事件 10 [selected-client-sender-and-server] | 後接 2 個 u16；欄位業務語意定案：＝mapscript @attr 通用屬性值透傳（schema 無業務別名、載入器 sub_512D82（CA 第263120行）——語意屬地圖編輯約定）；發送面同 sub_51F5CD 送 [u16 uid, u16(10), u16 this+48, u16 this+52]，sub_443DAF 配置閘。 Server 在 Game 階段暫不處理此封包（case117 return true）；第三十七輪架構界定（A1 收）：遊戲分派40 opcode 直接接收面無物件屬性同步 case、跨客戶端由已同步觸發道（118→181、119→149·155、S→C125 時鐘）決定性導出——維持忽略＝安全（測試釘）。 | CA.exe.c:274848-274946 (0x0051F5CD), server/src/handlers/game-handler.ts:1388-1396 |
| C2S_119 | u16 子碼（width 由既有程式與規格推定，虛擬寫入函式待獨立驗證） | 0 | 兔子捕獲事件 [selected-client-sender-and-server] | 005223AF 送子碼 0 與多個參數；伺服器更新得分並送 149/155。 | CA.exe.c:277652-277676 (0x005223AF), server/src/handlers/game-handler.ts:963-1054 |
| C2S_119 | u16 子碼（width 由既有程式與規格推定，虛擬寫入函式待獨立驗證） | 1 | 兔子落地／狀態事件 [selected-client-sender-and-server] | 005222B5 送子碼 1；伺服器回 149 子碼 2。 | CA.exe.c:277586-277605 (0x005222B5), server/src/handlers/game-handler.ts:963-1054 |
| C2S_119 | u16 子碼（width 由既有程式與規格推定，虛擬寫入函式待獨立驗證） | 2 | 兔子移除事件 [selected-client-sender-and-server] | 0052230E 送子碼 2；伺服器回 149 子碼 7。 | CA.exe.c:277605-277621 (0x0052230E), server/src/handlers/game-handler.ts:963-1054 |
| C2S_119 | u16 子碼（width 由既有程式與規格推定，虛擬寫入函式待獨立驗證） | 3 | 兔子跳躍事件 [selected-client-sender-and-server] | 00522107 送子碼 3 與隨機 pattern；伺服器回 149 子碼 1。 | CA.exe.c:277465-277499 (0x00522107), server/src/handlers/game-handler.ts:963-1054 |
| C2S_119 | u16 子碼（width 由既有程式與規格推定，虛擬寫入函式待獨立驗證） | 4 | 兔子警戒／移動事件 [selected-client-sender-and-server] | 00522252 送子碼 4；伺服器回 149 子碼 3。 | CA.exe.c:277564-277586 (0x00522252), server/src/handlers/game-handler.ts:963-1054 |
| C2S_146 | 第 1 個 u8 | 1 | 未決定狀態計時回報 [selected-client-sender-and-server] | 客戶端在時間差條件 > 20000 時送 1；伺服器啟動輪盤。 | CA.exe.c:255971-255989 (0x0050BBF1), server/src/handlers/game-handler.ts:1996-2047 |
| C2S_146 | 第 1 個 u8 | 2 | 決定中狀態計時回報 [selected-client-sender-and-server] | 客戶端在時間差條件 > 3000 時送 2；伺服器停止輪盤。 | CA.exe.c:255860-255887 (0x0050BA30), server/src/handlers/game-handler.ts:1996-2047 |
| C2S_146 | 第 1 個 u8 | 3 | 定時炸彈參數提交 [selected-client-sender-and-server] | 定案：唯一建構 sub_50977F（CA 第253766行）——objdump 全binary 直接呼叫點＝0（對照 sub_4A40D3＝4 呼叫點驗證掃描有效）＝檢視面死碼、a1 無回溯對象；伺服器 case3 偏好席位＋停輪盤解讀保留為防禦分支。 | CA.exe.c:253765-253780 (0x0050977F), server/src/handlers/game-handler.ts:1996-2047 |
| C2S_146 | 第 1 個 u8 | 4 | 定時炸彈狀態事件 [selected-client-sender-and-server] | 已檢視呼叫點只寫 4；伺服器引爆持有者。 | CA.exe.c:254870-254929 (0x0050AA67), server/src/handlers/game-handler.ts:1996-2047 |
| C2S_146 | 第 1 個 u8 | 5 | 定時炸彈傳遞目標席位（定案） [selected-client-sender-and-server] | 客戶端寫 u32BE *(this+5)＝傳遞目標／新持有者席位 0..7（n7=0..7 迴寫＋sub_5099A2 n7<=7 席位查表；已選目標脫離 sub_50A46F 範圍框時發包）；舊規格「剩餘毫秒」錯。伺服器 passTimebomb 按席位生效。 | CA.exe.c:255628-255685 (0x0050B6D7), server/src/handlers/game-handler.ts:1996-2047 |
| C2S_146 | 第 1 個 u8 | 6 | 定時炸彈字串事件 [selected-client-sender-and-server] | 客戶端寫 str a1；伺服器讀取後不處理。 | CA.exe.c:253806-253821 (0x00509822), server/src/handlers/game-handler.ts:1996-2047 |
| C2S_273 | 第 1 個 u8 | 0 | 購物操作／異動清單 [selected-client-sender-and-server] | 所列客戶端呼叫點寫入子碼與本機玩家值，再呼叫 sub_5816F4；1、4 另附兩個 u8。伺服器依異動項更新裝備，1／4 再處理返回。 | CA.exe.c:295757-295785 (0x0053614A), CA.exe.c:358833-358894 (0x005816F4), server/src/handlers/shop-social-handler.ts:423-506 |
| C2S_273 | 第 1 個 u8 | 1 | 離開商城 [selected-client-sender-and-server] | 所列客戶端呼叫點寫入子碼與本機玩家值，再呼叫 sub_5816F4；1、4 另附兩個 u8。伺服器依異動項更新裝備，1／4 再處理返回。 | CA.exe.c:295813-295842 (0x005363A0), CA.exe.c:358833-358894 (0x005816F4), server/src/handlers/shop-social-handler.ts:423-506 |
| C2S_273 | 第 1 個 u8 | 2 | 套用裝備異動 [selected-client-sender-and-server] | 所列客戶端呼叫點寫入子碼與本機玩家值，再呼叫 sub_5816F4；1、4 另附兩個 u8。伺服器依異動項更新裝備，1／4 再處理返回。 | CA.exe.c:300883-301019 (0x0053C550), CA.exe.c:358833-358894 (0x005816F4), server/src/handlers/shop-social-handler.ts:423-506 |
| C2S_273 | 第 1 個 u8 | 4 | 關閉個人小屋 [selected-client-sender-and-server] | 所列客戶端呼叫點寫入子碼與本機玩家值，再呼叫 sub_5816F4；1、4 另附兩個 u8。伺服器依異動項更新裝備，1／4 再處理返回。 | CA.exe.c:307428-307467 (0x0054467A), CA.exe.c:358833-358894 (0x005816F4), server/src/handlers/shop-social-handler.ts:423-506 |
| C2S_100 | 交易房第 1 個 u8 | 0 | 重設交易（伺服器） [server-handler-only] | 與 1 共用分支，清除報價、提交位與確認狀態；狀態回推經 S->C 126 首位元組（狀態 2/3/4）。 | server/src/handlers/room-handler.ts:1067-1362 |
| C2S_100 | 交易房第 1 個 u8 | 1 | 取消交易鎖定（伺服器） [server-handler-only] | 與 0 共用分支，清除報價、提交位與確認狀態；狀態回推經 S->C 126 首位元組。 | server/src/handlers/room-handler.ts:1067-1362 |
| C2S_100 | 交易房第 1 個 u8 | 2 | 取消交易 [selected-client-sender-and-server] | 定案（第四十六輪）：2＝取消語意——CA 控制 3554「Button Confirm」在狀態 3/4 載 Ex_BtCancel 膚（sub_558918 case3/case4），且 Exchange 對話框退離/60s 逾時（sub_558278 else）亦送 2；伺服器以 S->C 127 case6 "ExCanceled"＋S->C 126 狀態回推應答，絕不觸發成交。 | server/src/handlers/room-handler.ts:1067-1362, CA.exe.c:323801-323825 (0x00558278), CA.exe.c:324108-324420 (0x00558918) |
| C2S_100 | 交易房第 1 個 u8 | 3 | 提交交易報價 [selected-client-sender-and-server] | 客戶端 n3=3 時附加報價資料；伺服器讀取金額、數量和物品資料；應答 S->C 126 首位元組＝狀態 3/4（依提交位計數）。 | server/src/handlers/room-handler.ts:1067-1362, CA.exe.c:323741-323761 (0x00558142), CA.exe.c:326189-326303 (0x0055B374) |
| C2S_100 | 交易房第 1 個 u8 | 5 | 交換確定（FINAL_CONFIRM） [selected-client-sender-and-server] | 定案（第四十六輪）：5＝最終確認——CA 控制 3553「Button Exchange」開 CExchangeDlg（Exchange Confirm Dialog），模態回傳 3 時 sub_558278 送 5；伺服器已設專屬分支（ServerExchangeAction.FINAL_CONFIRM＝雙方確認後原子成交，成功補發 S->C 127 case10 交換成功對話框負載）。 | server/src/handlers/room-handler.ts:1067-1362, CA.exe.c:323801-323825 (0x00558278), CA.exe.c:324420-324612 (0x00558F41) |
| C2S_100 | 交易房第 1 個 u8 | 255 | 錯誤提示（伺服器） [server-handler-only] | 讀可選 u8 並送 S→C 34。 | server/src/handlers/room-handler.ts:1067-1362 |
| C2S_298 | str 後的 u8 | 0 | 訊息／通知請求旗標 0 [selected-client-sender-and-server] | 訊息對話框發送 str 後寫 0（`sub_47F58F`：str＝this+9360 欄位、單次發送）。 伺服器讀取該欄位後不區分，均按目前帳號讀取郵件（str 不作身分依據＝隱私 fail-closed）；客戶端旗標語意已由雙呼叫點定案（第二十四輪）；多帳號迴圈回包預期歸實機相容項。 | CA.exe.c:135453-135468 (0x0047F58F), server/src/handlers/shop-social-handler.ts:1341-1390 |
| C2S_298 | str 後的 u8 | 1 | 訊息／通知請求旗標 1 [selected-client-sender-and-server] | 通知路徑逐帳號發送 str 後寫 1（`sub_5E415C`：`sub_5D949D` 計本機帳號數、≤1 單發、多帳號迴圈逐發）。 伺服器讀取該欄位後不區分，均按目前帳號讀取郵件（str 不作身分依據＝隱私 fail-closed）；客戶端旗標語意已由雙呼叫點定案（第二十四輪）；多帳號迴圈回包預期歸實機相容項。 | CA.exe.c:450284-450337 (0x005E415C), server/src/handlers/shop-social-handler.ts:1341-1390 |
| C2S_072 | 第 1 個 u8 | 0 | 新增好友（伺服器） [selected-client-sender-and-server] | 定案（objdump 反彙編實證）：首 u8 非子碼＝本機帳號索引——`sub_4B9956`（0x4B9956）實回 eax（decomp 誤標 void）：單帳號→0、雙帳號經 CSelectUserDlg 選取（DoModal≥4→result−4＝0/1）、取消或帳號>2→−1（呼叫端 test eax,eax; jl 跳過不發包）、stage14/20→儲存現用索引；直連路徑 `sub_4AEBD7` 恆0。次 u8＝選取索引（CSpeakerDlg 12 座選取 v10／列表 n13−1），str＝名稱。我方0/1→新增、≥2→刪除映射下，真實客戶端值域{0,1}恆走新增分支、刪除分支此建造器不產。 | server/src/handlers/shop-social-handler.ts:1253-1274 |
| C2S_072 | 第 1 個 u8 | 1 | 新增好友（伺服器） [selected-client-sender-and-server] | 定案（objdump 反彙編實證）：首 u8 非子碼＝本機帳號索引——`sub_4B9956`（0x4B9956）實回 eax（decomp 誤標 void）：單帳號→0、雙帳號經 CSelectUserDlg 選取（DoModal≥4→result−4＝0/1）、取消或帳號>2→−1（呼叫端 test eax,eax; jl 跳過不發包）、stage14/20→儲存現用索引；直連路徑 `sub_4AEBD7` 恆0。次 u8＝選取索引（CSpeakerDlg 12 座選取 v10／列表 n13−1），str＝名稱。我方0/1→新增、≥2→刪除映射下，真實客戶端值域{0,1}恆走新增分支、刪除分支此建造器不產。 | server/src/handlers/shop-social-handler.ts:1253-1274 |
| C2S_072 | 第 1 個 u8 | ≥2 | 刪除好友（伺服器；值 2 以上） [selected-client-sender-and-server] | 定案（objdump 反彙編實證）：首 u8 非子碼＝本機帳號索引——`sub_4B9956`（0x4B9956）實回 eax（decomp 誤標 void）：單帳號→0、雙帳號經 CSelectUserDlg 選取（DoModal≥4→result−4＝0/1）、取消或帳號>2→−1（呼叫端 test eax,eax; jl 跳過不發包）、stage14/20→儲存現用索引；直連路徑 `sub_4AEBD7` 恆0。次 u8＝選取索引（CSpeakerDlg 12 座選取 v10／列表 n13−1），str＝名稱。我方0/1→新增、≥2→刪除映射下，真實客戶端值域{0,1}恆走新增分支、刪除分支此建造器不產。 | server/src/handlers/shop-social-handler.ts:1253-1274 |
| S2C_149 | componentType=4、物件 id u16 之後的 u16（僅所檢視兔子物件路徑） | 1 | 兔子跳躍／位置 [client-receiver-and-server-builder-partial] | 接收端讀 3 個 u16，呼叫 sub_52218E。 | CA.exe.c:227880-227904 (0x004EB0BB), CA.exe.c:279206-279241 (0x00523BE5), CA.exe.c:278323-278439 (0x00522E6C), server/src/models/types.ts:2303-2327 |
| S2C_149 | componentType=4、物件 id u16 之後的 u16（僅所檢視兔子物件路徑） | 2 | 兔子狀態 2 [client-receiver-and-server-builder-partial] | 接收端讀 2 個 u16，呼叫 sub_52291D。 | CA.exe.c:227880-227904 (0x004EB0BB), CA.exe.c:279206-279241 (0x00523BE5), CA.exe.c:278323-278439 (0x00522E6C), server/src/models/types.ts:2303-2327 |
| S2C_149 | componentType=4、物件 id u16 之後的 u16（僅所檢視兔子物件路徑） | 3 | 兔子狀態 3 [client-receiver-and-server-builder-partial] | 接收端讀 2 個 u16，切換物件狀態。 | CA.exe.c:227880-227904 (0x004EB0BB), CA.exe.c:279206-279241 (0x00523BE5), CA.exe.c:278323-278439 (0x00522E6C), server/src/models/types.ts:2303-2327 |
| S2C_149 | componentType=4、物件 id u16 之後的 u16（僅所檢視兔子物件路徑） | 4 | 兔子捕獲狀態 [client-receiver-and-server-builder-partial] | 接收端讀 2 個 u16、1 個 u32，切換物件狀態。 長形子碼4＝捕獲 [u16(4), id, u16(4), colX, rowY, u32 catcherArg]；短形 [u16(4), triggerIdx, stateCode=4] 由 world-state updateRabbitOnStateChange 發出（triggerIdx＝持有者席位0..7、無尾欄）——兩形以長度可分，短形到達性＝實機相容項（A14族）。 | CA.exe.c:227880-227904 (0x004EB0BB), CA.exe.c:279206-279241 (0x00523BE5), CA.exe.c:278323-278439 (0x00522E6C), server/src/models/types.ts:2303-2327, CA.exe.c:278323-278439 (0x00522E6C), server/src/models/types.ts:2215-2230, server/src/models/world-state.ts:1130-1192, CA.exe.c:562945-562978 (0x00697510), CA.exe.c:562978-563011 (0x00697580) |
| S2C_149 | componentType=4、物件 id u16 之後的 u16（僅所檢視兔子物件路徑） | 5 | 兔子狀態 5 [client-receiver-and-server-builder-partial] | 接收端讀 2 個 u16。 | CA.exe.c:227880-227904 (0x004EB0BB), CA.exe.c:279206-279241 (0x00523BE5), CA.exe.c:278323-278439 (0x00522E6C), server/src/models/types.ts:2303-2327 |
| S2C_149 | componentType=4、物件 id u16 之後的 u16（僅所檢視兔子物件路徑） | 6 | 兔子狀態 6 [client-receiver-and-server-builder-partial] | 接收端設定狀態欄位，無直接尾欄位讀取。 | CA.exe.c:227880-227904 (0x004EB0BB), CA.exe.c:279206-279241 (0x00523BE5), CA.exe.c:278323-278439 (0x00522E6C), server/src/models/types.ts:2303-2327 |
| S2C_149 | componentType=4、物件 id u16 之後的 u16（僅所檢視兔子物件路徑） | 7 | 兔子移除狀態 [client-receiver-and-server-builder-partial] | 接收端依條件移除／停用物件。 | CA.exe.c:227880-227904 (0x004EB0BB), CA.exe.c:279206-279241 (0x00523BE5), CA.exe.c:278323-278439 (0x00522E6C), server/src/models/types.ts:2303-2327 |
| S2C_149 | CGameStage 元件分派的第一個 u16 | 4 | 兔子捕獲元件分派 [client-component-factory-and-server-builder-partial] | 元件4＝CRabbitCatchComponent（工廠 CA 第238736行）；分派器 sub_4EB0BB（CA 第227880行）讀 u16 型別→清單比對 vtable+104→vtable+100 解析→讀 u16 物件識別→sub_523BE5→CGORabbit::sub_522E6C 子碼梯級（尾欄＝腳本子碼 subOp、表見 builder 註解）。 | CA.exe.c:227880-227904 (0x004EB0BB), CA.exe.c:238691-238779 (0x004F8260), CA.exe.c:279554-279631 (0x0052421A), server/src/models/types.ts:2215-2230 |
| S2C_149 | CGameStage 元件分派的第一個 u16 | 14 | 闖關元件分派 [client-component-factory-and-server-builder-partial] | 元件 14 的所檢視路徑讀取 u8 物件索引、查找物件並呼叫其虛擬解析器；之後從保存的偏移讀狀態 byte，並非獨立順序消費。 | CA.exe.c:227880-227904 (0x004EB0BB), CA.exe.c:238691-238779 (0x004F8260), CA.exe.c:259028-259080 (0x0050ED26), server/src/models/types.ts:2215-2230 |
| S2C_149 | type=14、u8 物件索引後保存偏移處的 u8（僅闖關物件存在時） | 0 | 闖關物件狀態 0／腳本回呼 9 [client-receiver-and-server-builder-partial] | 找到 CMapScriptStageClear 與對應物件後先呼叫物件虛擬解析器，再以 sub_696670 非消耗窺讀保存偏移的 u8（定案：接收器 sub_50E3F0（CA 第258584行）梯階已全映射——0→cb9+步驟推進 sub_50D939、1/9→cb1+條件兄弟轉發 sub_50D4A8（prop12 查詢閘）、2→cb8、3→cb14、4→cb4＋this[95] 首次閘→cb17＋末動作 sub_50D4E6==1→cb18＋n3∈{3,8} prop3→this[93/94] 存2欄、8/10→cb11；回呼分派已溯源：vtable+52 slot13＝0x50D332 thunk→CMapScript::sub_4F6C84——(cbId, 物件) 轉發至每個活動子動作 vtable+44、基類 CMapAction+44＝0x45BF87 no-op、語意在子類覆寫）。觸發回呼 9，另呼叫 sub_50D939。 定案（協定面閉環）：物件額外消耗欄位＝prop sub_4E272D（4/6↔14/15）＋sub_50D939 步階推進（已映射）；接收端全路徑（sub_50E3F0＋6 callee＋sub_50D306＋sub_4F6C84）零發包驗證＝type14 無後續封包副作用；子動作 +44/+64（sub_50D4A8）反應＝地圖腳本遊戲邏輯、非本封包面可觀察項；越界窺讀返回 0＝無資料、非伺服器值 0。 | CA.exe.c:258584-258712 (0x0050E3F0), CA.exe.c:562199-562216 (0x00696670), server/src/models/types.ts:2215-2230 |
| S2C_149 | type=14、u8 物件索引後保存偏移處的 u8（僅闖關物件存在時） | 1 | 闖關物件狀態 1／腳本回呼 1 [client-receiver-and-server-builder-partial] | 找到 CMapScriptStageClear 與對應物件後先呼叫物件虛擬解析器，再以 sub_696670 非消耗窺讀保存偏移的 u8（定案：接收器 sub_50E3F0（CA 第258584行）梯階已全映射——0→cb9+步驟推進 sub_50D939、1/9→cb1+條件兄弟轉發 sub_50D4A8（prop12 查詢閘）、2→cb8、3→cb14、4→cb4＋this[95] 首次閘→cb17＋末動作 sub_50D4E6==1→cb18＋n3∈{3,8} prop3→this[93/94] 存2欄、8/10→cb11；回呼分派已溯源：vtable+52 slot13＝0x50D332 thunk→CMapScript::sub_4F6C84——(cbId, 物件) 轉發至每個活動子動作 vtable+44、基類 CMapAction+44＝0x45BF87 no-op、語意在子類覆寫）。與 9 走共用分支，觸發回呼 1 與條件式 sub_50D4A8。 定案（協定面閉環）：物件額外消耗欄位＝prop sub_4E272D（4/6↔14/15）＋sub_50D939 步階推進（已映射）；接收端全路徑（sub_50E3F0＋6 callee＋sub_50D306＋sub_4F6C84）零發包驗證＝type14 無後續封包副作用；子動作 +44/+64（sub_50D4A8）反應＝地圖腳本遊戲邏輯、非本封包面可觀察項；越界窺讀返回 0＝無資料、非伺服器值 0。 | CA.exe.c:258584-258712 (0x0050E3F0), CA.exe.c:562199-562216 (0x00696670), server/src/models/types.ts:2215-2230 |
| S2C_149 | type=14、u8 物件索引後保存偏移處的 u8（僅闖關物件存在時） | 2 | 闖關物件狀態 2／腳本回呼 8 [client-receiver-and-server-builder-partial] | 找到 CMapScriptStageClear 與對應物件後先呼叫物件虛擬解析器，再以 sub_696670 非消耗窺讀保存偏移的 u8（定案：接收器 sub_50E3F0（CA 第258584行）梯階已全映射——0→cb9+步驟推進 sub_50D939、1/9→cb1+條件兄弟轉發 sub_50D4A8（prop12 查詢閘）、2→cb8、3→cb14、4→cb4＋this[95] 首次閘→cb17＋末動作 sub_50D4E6==1→cb18＋n3∈{3,8} prop3→this[93/94] 存2欄、8/10→cb11；回呼分派已溯源：vtable+52 slot13＝0x50D332 thunk→CMapScript::sub_4F6C84——(cbId, 物件) 轉發至每個活動子動作 vtable+44、基類 CMapAction+44＝0x45BF87 no-op、語意在子類覆寫）。觸發回呼 8。 定案（協定面閉環）：物件額外消耗欄位＝prop sub_4E272D（4/6↔14/15）＋sub_50D939 步階推進（已映射）；接收端全路徑（sub_50E3F0＋6 callee＋sub_50D306＋sub_4F6C84）零發包驗證＝type14 無後續封包副作用；子動作 +44/+64（sub_50D4A8）反應＝地圖腳本遊戲邏輯、非本封包面可觀察項；越界窺讀返回 0＝無資料、非伺服器值 0。 | CA.exe.c:258584-258712 (0x0050E3F0), CA.exe.c:562199-562216 (0x00696670), server/src/models/types.ts:2215-2230 |
| S2C_149 | type=14、u8 物件索引後保存偏移處的 u8（僅闖關物件存在時） | 3 | 闖關物件狀態 3／腳本回呼 14 [client-receiver-and-server-builder-partial] | 找到 CMapScriptStageClear 與對應物件後先呼叫物件虛擬解析器，再以 sub_696670 非消耗窺讀保存偏移的 u8（定案：接收器 sub_50E3F0（CA 第258584行）梯階已全映射——0→cb9+步驟推進 sub_50D939、1/9→cb1+條件兄弟轉發 sub_50D4A8（prop12 查詢閘）、2→cb8、3→cb14、4→cb4＋this[95] 首次閘→cb17＋末動作 sub_50D4E6==1→cb18＋n3∈{3,8} prop3→this[93/94] 存2欄、8/10→cb11；回呼分派已溯源：vtable+52 slot13＝0x50D332 thunk→CMapScript::sub_4F6C84——(cbId, 物件) 轉發至每個活動子動作 vtable+44、基類 CMapAction+44＝0x45BF87 no-op、語意在子類覆寫）。觸發回呼 14。 定案（協定面閉環）：物件額外消耗欄位＝prop sub_4E272D（4/6↔14/15）＋sub_50D939 步階推進（已映射）；接收端全路徑（sub_50E3F0＋6 callee＋sub_50D306＋sub_4F6C84）零發包驗證＝type14 無後續封包副作用；子動作 +44/+64（sub_50D4A8）反應＝地圖腳本遊戲邏輯、非本封包面可觀察項；越界窺讀返回 0＝無資料、非伺服器值 0。 | CA.exe.c:258584-258712 (0x0050E3F0), CA.exe.c:562199-562216 (0x00696670), server/src/models/types.ts:2215-2230 |
| S2C_149 | type=14、u8 物件索引後保存偏移處的 u8（僅闖關物件存在時） | 4 | 闖關物件狀態 4／腳本回呼 4 [client-receiver-and-server-builder-partial] | 找到 CMapScriptStageClear 與對應物件後先呼叫物件虛擬解析器，再以 sub_696670 非消耗窺讀保存偏移的 u8（定案：接收器 sub_50E3F0（CA 第258584行）梯階已全映射——0→cb9+步驟推進 sub_50D939、1/9→cb1+條件兄弟轉發 sub_50D4A8（prop12 查詢閘）、2→cb8、3→cb14、4→cb4＋this[95] 首次閘→cb17＋末動作 sub_50D4E6==1→cb18＋n3∈{3,8} prop3→this[93/94] 存2欄、8/10→cb11；回呼分派已溯源：vtable+52 slot13＝0x50D332 thunk→CMapScript::sub_4F6C84——(cbId, 物件) 轉發至每個活動子動作 vtable+44、基類 CMapAction+44＝0x45BF87 no-op、語意在子類覆寫）。觸發回呼 4，並依狀態與物件類型條件執行回呼 17／18 等。 定案（協定面閉環）：物件額外消耗欄位＝prop sub_4E272D（4/6↔14/15）＋sub_50D939 步階推進（已映射）；接收端全路徑（sub_50E3F0＋6 callee＋sub_50D306＋sub_4F6C84）零發包驗證＝type14 無後續封包副作用；子動作 +44/+64（sub_50D4A8）反應＝地圖腳本遊戲邏輯、非本封包面可觀察項；越界窺讀返回 0＝無資料、非伺服器值 0。 | CA.exe.c:258584-258712 (0x0050E3F0), CA.exe.c:562199-562216 (0x00696670), server/src/models/types.ts:2215-2230 |
| S2C_149 | type=14、u8 物件索引後保存偏移處的 u8（僅闖關物件存在時） | 8 | 闖關物件狀態 8／腳本回呼 11 [client-receiver-and-server-builder-partial] | 找到 CMapScriptStageClear 與對應物件後先呼叫物件虛擬解析器，再以 sub_696670 非消耗窺讀保存偏移的 u8（定案：接收器 sub_50E3F0（CA 第258584行）梯階已全映射——0→cb9+步驟推進 sub_50D939、1/9→cb1+條件兄弟轉發 sub_50D4A8（prop12 查詢閘）、2→cb8、3→cb14、4→cb4＋this[95] 首次閘→cb17＋末動作 sub_50D4E6==1→cb18＋n3∈{3,8} prop3→this[93/94] 存2欄、8/10→cb11；回呼分派已溯源：vtable+52 slot13＝0x50D332 thunk→CMapScript::sub_4F6C84——(cbId, 物件) 轉發至每個活動子動作 vtable+44、基類 CMapAction+44＝0x45BF87 no-op、語意在子類覆寫）。與 10 走共用分支，觸發回呼 11。 定案（協定面閉環）：物件額外消耗欄位＝prop sub_4E272D（4/6↔14/15）＋sub_50D939 步階推進（已映射）；接收端全路徑（sub_50E3F0＋6 callee＋sub_50D306＋sub_4F6C84）零發包驗證＝type14 無後續封包副作用；子動作 +44/+64（sub_50D4A8）反應＝地圖腳本遊戲邏輯、非本封包面可觀察項；越界窺讀返回 0＝無資料、非伺服器值 0。 | CA.exe.c:258584-258712 (0x0050E3F0), CA.exe.c:562199-562216 (0x00696670), server/src/models/types.ts:2215-2230 |
| S2C_149 | type=14、u8 物件索引後保存偏移處的 u8（僅闖關物件存在時） | 9 | 闖關物件狀態 9／腳本回呼 1 [client-receiver-and-server-builder-partial] | 找到 CMapScriptStageClear 與對應物件後先呼叫物件虛擬解析器，再以 sub_696670 非消耗窺讀保存偏移的 u8（定案：接收器 sub_50E3F0（CA 第258584行）梯階已全映射——0→cb9+步驟推進 sub_50D939、1/9→cb1+條件兄弟轉發 sub_50D4A8（prop12 查詢閘）、2→cb8、3→cb14、4→cb4＋this[95] 首次閘→cb17＋末動作 sub_50D4E6==1→cb18＋n3∈{3,8} prop3→this[93/94] 存2欄、8/10→cb11；回呼分派已溯源：vtable+52 slot13＝0x50D332 thunk→CMapScript::sub_4F6C84——(cbId, 物件) 轉發至每個活動子動作 vtable+44、基類 CMapAction+44＝0x45BF87 no-op、語意在子類覆寫）。與 1 走共用分支，觸發回呼 1 與條件式 sub_50D4A8。 定案（協定面閉環）：物件額外消耗欄位＝prop sub_4E272D（4/6↔14/15）＋sub_50D939 步階推進（已映射）；接收端全路徑（sub_50E3F0＋6 callee＋sub_50D306＋sub_4F6C84）零發包驗證＝type14 無後續封包副作用；子動作 +44/+64（sub_50D4A8）反應＝地圖腳本遊戲邏輯、非本封包面可觀察項；越界窺讀返回 0＝無資料、非伺服器值 0。 | CA.exe.c:258584-258712 (0x0050E3F0), CA.exe.c:562199-562216 (0x00696670), server/src/models/types.ts:2215-2230 |
| S2C_149 | type=14、u8 物件索引後保存偏移處的 u8（僅闖關物件存在時） | 10 | 闖關物件狀態 10／腳本回呼 11 [client-receiver-and-server-builder-partial] | 找到 CMapScriptStageClear 與對應物件後先呼叫物件虛擬解析器，再以 sub_696670 非消耗窺讀保存偏移的 u8（定案：接收器 sub_50E3F0（CA 第258584行）梯階已全映射——0→cb9+步驟推進 sub_50D939、1/9→cb1+條件兄弟轉發 sub_50D4A8（prop12 查詢閘）、2→cb8、3→cb14、4→cb4＋this[95] 首次閘→cb17＋末動作 sub_50D4E6==1→cb18＋n3∈{3,8} prop3→this[93/94] 存2欄、8/10→cb11；回呼分派已溯源：vtable+52 slot13＝0x50D332 thunk→CMapScript::sub_4F6C84——(cbId, 物件) 轉發至每個活動子動作 vtable+44、基類 CMapAction+44＝0x45BF87 no-op、語意在子類覆寫）。與 8 走共用分支，觸發回呼 11。 定案（協定面閉環）：物件額外消耗欄位＝prop sub_4E272D（4/6↔14/15）＋sub_50D939 步階推進（已映射）；接收端全路徑（sub_50E3F0＋6 callee＋sub_50D306＋sub_4F6C84）零發包驗證＝type14 無後續封包副作用；子動作 +44/+64（sub_50D4A8）反應＝地圖腳本遊戲邏輯、非本封包面可觀察項；越界窺讀返回 0＝無資料、非伺服器值 0。 | CA.exe.c:258584-258712 (0x0050E3F0), CA.exe.c:562199-562216 (0x00696670), server/src/models/types.ts:2215-2230 |
| S2C_183 | 第 1 個 u32LE | 1 | 輪盤開始 [server-builder-only] | 寫 u32LE(1)。 | server/src/models/types.ts:700-707 |
| S2C_183 | 第 1 個 u32LE | 2 | 輪盤結果 [server-builder-only] | 寫 u32LE(2)、u32LE targetSlot。 | server/src/models/types.ts:700-707 |
| S2C_183 | 第 1 個 u32LE | 3 | 持有者更新 [server-builder-only] | 寫 u32LE(3)、u32LE targetSlot。 | server/src/models/types.ts:700-707 |
| S2C_107 | 練習準備階段首 u8 的低 4 bits（高 4 bits 為席位） | 0 | 練習階段席位狀態 0（附加數值） [client-receiver-and-selected-server] | 定案（我方面可達性已證）：低半位等於 0 時再讀 u16 並呼叫 sub_5A59DF（0x4D0B76）；C→S 86 練習 builder 於席位 open 恆附 u16 等級（1..31）；room case90 單 byte 廣播無 gameMode 閘——練習房 ready→0 時低半位 0、單 byte 形實存可達，接收端 sub_697510 越界安全回退 u16=0（CA 邊界檢查）；應答值之真客戶端行為＝實機相容項（A14 族）。 | CA.exe.c:214006-214185 (0x004DCF07), CA.exe.c:204258-204292 (0x004D0B76), server/src/models/types.ts:1442-1453, server/src/handlers/room-handler.ts:697-738 |
| S2C_107 | 練習準備階段首 u8 的低 4 bits（高 4 bits 為席位） | ≥1 | 練習階段席位狀態非 0 [client-receiver-and-selected-server] | 定案：低半位 1–15 不讀 u16、以最低位更新狀態、整個低半位判 0 分支；檢視發送面低半位值域＝{0,1}（closedBit＝slot.open?0:1、ready 二值）——≥2 非檢視面產值、接收端按最低位通用處理。 | CA.exe.c:214006-214185 (0x004DCF07), CA.exe.c:204258-204292 (0x004D0B76), server/src/models/types.ts:1442-1453, server/src/handlers/room-handler.ts:697-738 |
| S2C_107 | 一般準備／聊天階段首 u8 的最低 bit（高 4 bits 為席位） | 0 | 一般準備／聊天階段席位狀態位 0 [client-receiver-and-selected-server] | 定案：兩個已檢視接收函式（0x4D2888/0x4B22AE）用最低位更新席位資料、均不額外讀 u16；檢視寫面（closedBit/ready 二值）低半位恆∈{0,1}、bits1-3 恆0＝非產值；練習階段由 0x4D0B76 另行處理（分支分離）。 | CA.exe.c:205988-206003 (0x004D2888), CA.exe.c:178220-178235 (0x004B22AE), CA.exe.c:181526-181678 (0x004B6418), server/src/models/types.ts:1442-1453, server/src/handlers/room-handler.ts:697-738 |
| S2C_107 | 一般準備／聊天階段首 u8 的最低 bit（高 4 bits 為席位） | 1 | 一般準備／聊天階段席位狀態位 1 [client-receiver-and-selected-server] | 定案：兩個已檢視接收函式（0x4D2888/0x4B22AE）用最低位更新席位資料、均不額外讀 u16；檢視寫面（closedBit/ready 二值）低半位恆∈{0,1}、bits1-3 恆0＝非產值；練習階段由 0x4D0B76 另行處理（分支分離）。 | CA.exe.c:205988-206003 (0x004D2888), CA.exe.c:178220-178235 (0x004B22AE), CA.exe.c:181526-181678 (0x004B6418), server/src/models/types.ts:1442-1453, server/src/handlers/room-handler.ts:697-738 |
| C2S_109 | u16 bomb ID、兩個 u8 之後的 u16（伺服器分支） | 0 | 水球狀態 0（伺服器立即引爆路徑） [selected-client-sender-and-server] | 客戶端 00443339 與 004F0C84 發送 0；伺服器發 S→C 137/0，有水球時觸發立即引爆。尾欄缺少 2 bytes 時伺服器也預設為 0，與實際收到 0 不同。 | CA.exe.c:84764-84871 (0x00443339), CA.exe.c:232562-232924 (0x004F0C84), server/src/handlers/game-handler.ts:301-355 |
| C2S_109 | u16 bomb ID、兩個 u8 之後的 u16（伺服器分支） | ≥1 | 水球狀態非零（伺服器位置更新路徑） [selected-client-sender-and-server] | 伺服器將所有非零值視為同一分支，更新已有水球位置並發 S→C 137/1；另把尾欄低 4 bits 放入 S→C 139 tag 高位。004EE238 寫 300，0044846F 與 0044B172 寫計算值；不可斷言此 u16 是有限的子命令枚舉或已證明相容。 | CA.exe.c:230439-230487 (0x004EE238), CA.exe.c:89108-89172 (0x0044846F), CA.exe.c:91111-91210 (0x0044B172), server/src/handlers/game-handler.ts:301-355 |
| S2C_137 | CGameStage 清單逐筆 u16 ID 後的 u8 | 0 | 水球狀態 0（附加 u32） [client-receiver-and-selected-server] | 接收端每筆讀 u16 和 u8；值 0 再讀 u32，並在物件可用時呼叫 sub_4E6AB4。伺服器 C→S 109 的零值路徑輸出 0 與 0x0f0f0f0f；定案：u32＝物件格網路徑環（每槽15筆4值組、324B 結構）第4值——寫面 sub_4E61E3／sub_4E099F 經 sub_454188 附入（CA 第223667行 p_n0xC_3）；讀面同結構（+35436 區、stride324）經 sub_454266 取出後僅作 ≠-1 有效性判斷（CA 第105088行區）不區分值語意；sub_4E6AB4 另以0選 sub_4E099F（CA 第217433行）預設上下文——我方0/0x0f0f0f0f 均合法標記（非-1）、值業務＝發送方約定。 | CA.exe.c:237007-237222 (0x004F672F), CA.exe.c:229196-229294 (0x004EC8CB), server/src/handlers/game-handler.ts:301-355 |
| S2C_137 | CGameStage 清單逐筆 u16 ID 後的 u8 | 1 | 水球狀態 1 [client-receiver-and-selected-server] | 接收端不讀附加 u32；物件可用時執行位置與狀態更新。伺服器 C→S 109 非零路徑輸出 1。 | CA.exe.c:237007-237222 (0x004F672F), CA.exe.c:229196-229294 (0x004EC8CB), server/src/handlers/game-handler.ts:301-355 |
| S2C_137 | CGameStage 清單逐筆 u16 ID 後的 u8 | ≥2 | 其他水球狀態值（已檢視接收端） [client-receiver-partial] | 定案：檢視發送面值域＝{0,1}（game-handler p137 四寫點 writeU8(0)×1、writeU8(1)×3）；接收端 ≥2 無專屬分支、走共同物件查找與狀態檢查＝值域外通用狀態更新路徑（檢視面未產值）。 | CA.exe.c:237007-237222 (0x004F672F), CA.exe.c:229196-229294 (0x004EC8CB) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 1 | 交易解鎖 [client-receiver-partial] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 2 | 請對方解鎖 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 3 | 等待解鎖 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 4 | 交易內容確認 [client-receiver-and-selected-server] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B), server/src/handlers/room-handler.ts:1067-1362 |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 5 | 等待確認 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 6 | 交易取消 [client-receiver-and-selected-server] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B), server/src/handlers/room-handler.ts:1067-1362 |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 7 | 交易重設 [client-receiver-and-selected-server] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B), server/src/handlers/room-handler.ts:1067-1362 |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 8 | 對方按下交易 [client-receiver-partial] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 9 | 等待交易 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 10 | 交易成功對話框 [client-receiver-partial] | 直接讀取：依角色數呼叫 sub_55D805；內部結構未展開；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 11 | 交易者離開 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 12 | 交易者加入 [client-receiver-and-selected-server] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B), server/src/handlers/lobby-handler.ts:824-965 |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 13 | 交易錯誤重設 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 14 | 交易稅結果 [client-receiver-partial] | 直接讀取：str、u32、u32；僅描述交易舞台該接收分支，不排除其他階段用途。 客戶端以第 1 個 u32 減第 2 個 u32 作顯示參數。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 15 | 交易數量超限 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 16 | 物品已持有 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 17 | 交易金額錯誤 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_126 | 交易舞台先讀 u8，再讀子碼 u8 | 18 | 對方背包已滿 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), CA.exe.c:326954-326964 (0x0055C14B) |
| S2C_127 | 交易舞台的子碼 u8 | 1 | 交易解鎖 [client-receiver-and-selected-server] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), server/src/handlers/room-handler.ts:1046-1067 |
| S2C_127 | 交易舞台的子碼 u8 | 2 | 請對方解鎖 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_127 | 交易舞台的子碼 u8 | 3 | 等待解鎖 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_127 | 交易舞台的子碼 u8 | 4 | 交易內容確認 [client-receiver-partial] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_127 | 交易舞台的子碼 u8 | 5 | 等待確認 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_127 | 交易舞台的子碼 u8 | 6 | 交易取消 [client-receiver-partial] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_127 | 交易舞台的子碼 u8 | 7 | 交易重設 [client-receiver-partial] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_127 | 交易舞台的子碼 u8 | 8 | 對方按下交易 [client-receiver-and-selected-server] | 直接讀取：str；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), server/src/handlers/room-handler.ts:1067-1362 |
| S2C_127 | 交易舞台的子碼 u8 | 9 | 等待交易 [client-receiver-and-selected-server] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), server/src/handlers/room-handler.ts:1067-1362 |
| S2C_127 | 交易舞台的子碼 u8 | 10 | 交易成功對話框 [client-receiver-and-selected-server] | 直接讀取：依角色數呼叫 sub_55D805；內部結構未展開；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), server/src/handlers/room-handler.ts:1067-1362 |
| S2C_127 | 交易舞台的子碼 u8 | 11 | 交易者離開 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_127 | 交易舞台的子碼 u8 | 12 | 交易者加入 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_127 | 交易舞台的子碼 u8 | 13 | 交易錯誤重設 [client-receiver-and-selected-server] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), server/src/handlers/room-handler.ts:1067-1362 |
| S2C_127 | 交易舞台的子碼 u8 | 14 | 交易稅結果 [client-receiver-and-selected-server] | 直接讀取：str、u32、u32；僅描述交易舞台該接收分支，不排除其他階段用途。 客戶端以第 1 個 u32 減第 2 個 u32 作顯示參數。 伺服器先送已扣稅淨額，再送稅額，顯示可能重複扣稅。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), server/src/handlers/room-handler.ts:1067-1362, CA.exe.c:325133-325745 (0x00559DCC), server/src/handlers/room-handler.ts:1067-1362, server/src/db/database.ts:1519-1623 |
| S2C_127 | 交易舞台的子碼 u8 | 15 | 交易數量超限 [client-receiver-and-selected-server] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), server/src/handlers/room-handler.ts:1067-1362 |
| S2C_127 | 交易舞台的子碼 u8 | 16 | 物品已持有 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_127 | 交易舞台的子碼 u8 | 17 | 交易金額錯誤 [client-receiver-and-selected-server] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC), server/src/handlers/room-handler.ts:1067-1362 |
| S2C_127 | 交易舞台的子碼 u8 | 18 | 對方背包已滿 [client-receiver-partial] | 直接讀取：無直接欄位讀取；僅描述交易舞台該接收分支，不排除其他階段用途。 | CA.exe.c:327241-327365 (0x0055C714), CA.exe.c:325133-325745 (0x00559DCC) |
| S2C_242 | 訊息對話框路徑第 1 個 u8 | 10 | 訊息發送成功 [client-receiver-and-selected-server] | 接收端使用連續減法分支；名稱取自本分支文字資源鍵。伺服器也把 0/1 用於公會結果，不代表此訊息對話框會處理它們。 | CA.exe.c:139759-139794 (0x00484668), CA.exe.c:139087-139440 (0x004838E8), server/src/handlers/shop-social-handler.ts:1274-1341 |
| S2C_242 | 訊息對話框路徑第 1 個 u8 | 11 | 收件 ID 錯誤 [client-receiver-partial] | 接收端使用連續減法分支；名稱取自本分支文字資源鍵。伺服器也把 0/1 用於公會結果，不代表此訊息對話框會處理它們。 | CA.exe.c:139759-139794 (0x00484668), CA.exe.c:139087-139440 (0x004838E8) |
| S2C_242 | 訊息對話框路徑第 1 個 u8 | 12 | 不能傳訊給自己 [client-receiver-partial] | 接收端使用連續減法分支；名稱取自本分支文字資源鍵。伺服器也把 0/1 用於公會結果，不代表此訊息對話框會處理它們。 | CA.exe.c:139759-139794 (0x00484668), CA.exe.c:139087-139440 (0x004838E8) |
| S2C_242 | 訊息對話框路徑第 1 個 u8 | 13 | 訊息長度錯誤 [client-receiver-partial] | 接收端使用連續減法分支；名稱取自本分支文字資源鍵。伺服器也把 0/1 用於公會結果，不代表此訊息對話框會處理它們。 | CA.exe.c:139759-139794 (0x00484668), CA.exe.c:139087-139440 (0x004838E8) |
| S2C_242 | 訊息對話框路徑第 1 個 u8 | 14 | 收件者信箱已滿 [client-receiver-and-selected-server] | 接收端使用連續減法分支；名稱取自本分支文字資源鍵。伺服器也把 0/1 用於公會結果，不代表此訊息對話框會處理它們。 | CA.exe.c:139759-139794 (0x00484668), CA.exe.c:139087-139440 (0x004838E8), server/src/handlers/shop-social-handler.ts:1274-1341 |
| S2C_242 | 訊息對話框路徑第 1 個 u8 | 17 | 金額不足 [client-receiver-partial] | 接收端使用連續減法分支；名稱取自本分支文字資源鍵。伺服器也把 0/1 用於公會結果，不代表此訊息對話框會處理它們。 | CA.exe.c:139759-139794 (0x00484668), CA.exe.c:139087-139440 (0x004838E8) |
| S2C_243 | 訊息對話框路徑第 1 個 u8 | 15 | 訊息信箱清單 [client-receiver-and-selected-server] | 定案（負面）：接收路徑 sub_484465（CA 第139656行）＝訊息信箱固定版面——讀 u8 count（==15 分支）、逐筆 [u32, 2×str, 4×u16, u8]、4×u16→%02d/%02d %02d:%02d 日期時間顯示、上限20（超限 MsgBoxIsFull）、sub_48441F 排序後 sub_47FC69 刷新——解析層無公會名冊分支；伺服器同子碼填充等級／勝負＝同位異義資料、不在此路徑按名冊呈現。 | CA.exe.c:139759-139794 (0x00484668), CA.exe.c:139656-139759 (0x00484465), server/src/handlers/shop-social-handler.ts:1341-1390 |

## C→S（187 個聯集項目）

| ID | 工作名稱（來源） | 清單 | 靜態 handler 位置 | 已知差異 |
|---|---|---|---|---|
| C2S_000 | 客戶端快取雜湊同步（TCP） [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:360 | 所檢視的客戶端呼叫點條件性寫入第 5 個 u32，伺服器只解析 4 個。 |
| C2S_001 | TCP 無已知建包點（CSendPacket* ctor 全家族＋set-opcode 路徑掃描為空；連線期握手或經 CSendPacketConnect 無文字呼叫點）；§6.1 的 op1＝UDP P2P 移動 0x004E9554 另列；伺服器併入心跳族 no-op。 [spec-server-curated] | 相容, §6.1 | server/src/handlers/auth-handler.ts:1207 | 規格 §6.1 的 1 是 UDP；伺服器 TCP case 1 僅作通用保持連線處理。 |
| C2S_002 | 主登入／同機多帳號認證 [client-decompiled-partial] | 相容, §6.1 | server/src/handlers/auth-handler.ts:417 | 客戶端有條件式非帳密／OTP 欄位，伺服器目前只解析帳密分支。 |
| C2S_003 | 帳號 ID 檢查／對話框查詢 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1006 | 一條客戶端路徑附帶 u8，伺服器僅讀取 str。 |
| C2S_004 | 新帳號／使用者對話框提交 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1035 | 客戶端依分支寫入多種結構，伺服器按固定格式讀取。現限 login-role 連線（同 2/11/33 家族）＋獨立 per-IP 嘗試預算（數值同 LOGIN_*、每次嘗試計數成功不清零、獨立表；鎖定在 scrypt/DB 前回 status2）。 |
| C2S_005 | 伺服器／頻道切換請求 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1074 | 規格表：重連／憑證；auth-handler：伺服器資訊請求。 |
| C2S_006 | 連線帳號／頻道交接 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:742 | — |
| C2S_007 | 客戶端當機文字資訊通報 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1208 | — |
| C2S_008 | 客戶端當機檔案通報 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1209 | — |
| C2S_009 | 伺服器／頻道資料請求 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:641 | — |
| C2S_010 | 世界／頻道清單請求與頻道選擇 [client-decompiled-partial] | 清單 | server/src/handlers/auth-handler.ts:670 | — |
| C2S_011 | Beanfun Web 憑證登入 [client-decompiled-partial] | 相容, §6.1 | server/src/handlers/auth-handler.ts:472 | — |
| C2S_012 | 客戶端系統資訊收集結果 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1210 | — |
| C2S_013 | 大廳返回頻道選單 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:671 | — |
| C2S_014 | 客戶端心跳與數值回報 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:622 | — |
| C2S_015 | 頻道選擇／導向（伺服器） [server-manual] | 相容 | server/src/handlers/auth-handler.ts:672 | — |
| C2S_016 | 玩家名稱查詢（好友操作後） [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:2029 | — |
| C2S_018 | **本 build 無已知 TCP 建包點**（ctor 全家族＋set-opcode 路徑掃描為空）；伺服器併入心跳族 no-op。注意 S->C 18 為心跳回應（回 C->S 14），方向不同。 [spec-6.1] | 相容, §6.1 | server/src/handlers/auth-handler.ts:1211 | — |
| C2S_020 | 聊天對象／訊息提交 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:2054 | CA.exe.c 的已檢視呼叫點為聊天上下文的兩個 str；舊規格表稱好友清單刷新。 |
| C2S_021 | 聊天文字提交 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:473 | 多個未認證管理聊天指令已停用，天梯指令限房主連線；審核已完成（A16：23 停用＋20 全自發＋2 房主閘、零資產面）。 |
| C2S_022 | 角色表情符號 (Emotion) 觸發廣播（共 7 處呼叫點） [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:516 | — |
| C2S_027 | 動態公會圖示資料請求 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1088 | CA.exe.c 直接呼叫點屬動態公會圖示；舊規格表稱消耗品。伺服器 1B 分支未由該呼叫點驗證。 |
| C2S_028 | 動態圖示資料版本回報 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/room-handler.ts:790 | CA.exe.c 的已檢視呼叫點屬動態圖示版本分支；舊規格表稱裝備，伺服器另分流裝備／公會圖示。 |
| C2S_029 | NexonClub 對話框提交 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1107 | CA.exe.c 的已檢視呼叫點為 NexonClub 兩字串提交；舊規格稱廣播，伺服器作帳號復原。 |
| C2S_031 | 同機多帳號憑證提交 [client-decompiled-partial] | 相容, §6.1 | server/src/handlers/auth-handler.ts:523 | — |
| C2S_032 | CEKeyDlg 動態密碼挑戰回覆 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1126 | CA.exe.c 發送 EKey 回覆；舊版規格 §6.1 欄位與反編譯結果不一致；現已修正。auth-handler：姓名／序號預檢，尚非 EKey 處理。 |
| C2S_033 | CEKeyDlg 動態密碼登入提交 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:581 | CA.exe.c 發送 EKey 回覆；舊版規格 §6.1 欄位與反編譯結果不一致；現已修正。auth-handler：帳密登入。 |
| C2S_034 | 新使用者對話框 ID／PT ID 可用性檢查 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1153 | 已定案＝新使用者註冊彈窗 ID 可用性檢查：[u8 branch, str id]（0=一般ID/1=PT ID，cmd6001/6007、本地格式驗證先於送包）；伺服器共用35解析首 u8 誤當 str 長度（known-divergence）。 |
| C2S_035 | 新使用者／PT 對話框提交 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1154 | 已定案＝註冊提交 [id, pwd, ptId, echoA, echoB, gender, g1, g2]；觸發＝S→C46 status2+5str（sub_5654E8→sub_563359），echo 為伺服器串回傳、gender=cmd6004/6005 二態、g1/g2=n0xB_0 快取；伺服器僅讀前3串。 |
| C2S_036 | 新使用者／PT 對話框密碼提交（cmd6009） [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1147 | 已定案＝cmd6009 [pwd(edit+812), ptId(edit+2092), gender]，gate＝ID 格式＋pwd==confirm（DescPwdConfirm）——客戶端合法流程已完整（無舊密碼欄、本地雙閘）；原伺服器驗證面不可考（無原服）、我方停用（A2 鎖定）回覆失敗＝唯一可驗證行為。 |
| C2S_037 | 獨立商城連線請求（舊路徑） [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:963 | — |
| C2S_038 | 商城連線身分資料 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:290 | — |
| C2S_040 | 權限管理器初始化 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1171 | CA.exe.c 的已檢視呼叫點為權限管理器初始化；舊規格稱個人設定變更。 |
| C2S_044 | 任務視窗選擇／操作 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1187 | CA.exe.c 唯一建構 CQuestWnd::sub_551AE2（任務視窗領取），欄位對應已證（玩家索引／任務 id／清單槽 0..19）；先前註解曾誤引不存在的 0x0055297E，舊規格曾稱道具交換／合成。 |
| C2S_046 | 找回密碼對話框提交 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/auth-handler.ts:1108 | CA.exe.c 找回密碼對話框的已檢視呼叫點有 3 個字串；舊規格稱活動序號且記為 4 個字串。 |
| C2S_047 | 實名／序號檢查對話框提交 [client-decompiled-partial] | 清單 | server/src/handlers/auth-handler.ts:1135 | — |
| C2S_064 | 查詢指定頻道詳細資訊 [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:1139 | — |
| C2S_065 | 個人小屋 (MyRoom) 裝潢與個人檔案儲存 (0x5495CD) [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:1100 | — |
| C2S_066 | 查詢玩家詳細個人檔案（觸發伺服器回傳 S->C 70 PUserInfoResult） [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:2079 | — |
| C2S_067 | 大廳分頁請求 / 房間區段捲動 ([u16 page_idx, u32 filter_mask]) [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:539 | — |
| C2S_068 | 進入/重整指定玩家之個人小屋與背包資料 [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:965 | — |
| C2S_069 | 點擊玩家 UID 查詢簡要狀態 ([u32 uid]) [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:1003 | — |
| C2S_070 | 密語 (/w) 或尋找玩家位置 ([u8 cmd_type, str target_id]) [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:824 | — |
| C2S_071 | 大廳模式篩選分頁切換 [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:1034 | — |
| C2S_072 | 好友操作與群組設定 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1253 | — |
| C2S_073 | 角色穿戴部位批次變更 [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:1161 | — |
| C2S_074 | P2P / NAT 連線輔助狀態回報 [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:1176 | — |
| C2S_075 | 建立遊戲房間（含房名 str、密碼 str、席位陣列，4 種變體詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:582 | — |
| C2S_076 | 加入指定房間（含密碼房與單機雙人席位請求，詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:677 | — |
| C2S_077 | 觀戰進房 / 隊伍批次進房請求 [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:1189 | — |
| C2S_078 | 快速配對 (Quick Join) 請求 [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:775 | 規格表：快速配對；程式註解及 room-handler：離開房間／返回大廳。 |
| C2S_079 | 條件篩選進房 / 建立特殊配對房（詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:711 | — |
| C2S_080 | 懸停/點擊房號查詢房間內成員預覽 ([u16 room_no] -> S->C 65) [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:1057 | — |
| C2S_081 | 大廳批次邀請 / 快速組隊請求（詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/lobby-handler.ts:795 | — |
| C2S_082 | 商城 / 自由市場物品詳情查詢 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1014 | — |
| C2S_083 | 離開當前階段返回上一層 (LeaveStage) [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:411 | — |
| C2S_084 | 備戰室房主修改房名與房間密碼 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:439 | — |
| C2S_086 | 備戰室開關席位格子（開放/封閉）或強制踢出玩家 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:498 | — |
| C2S_087 | 備戰室房主更換地圖 ([u16 map_id, (u32 sub_mode)]) [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:606 | — |
| C2S_088 | 備戰室更換角色編號（0..9 對應 C00..C09，10 為隨機 C10） [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:633 | — |
| C2S_089 | 備戰室更換隊伍顏色 ([u8 local_idx, u8 team_color]) [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:675 | — |
| C2S_090 | 備戰室切換準備狀態 (Ready / Cancel Ready) [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:697 | — |
| C2S_091 | 備戰室轉移房主 / 邀請回覆 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:817 | — |
| C2S_092 | 備戰室橫幅 / 任務難度設定 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:1375 | — |
| C2S_093 | 備戰室指定特殊規則旗標 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:906 | — |
| C2S_094 | 房間內指令 / 房主開始遊戲或隊伍訊息 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:928 | — |
| C2S_095 | 備戰室/對戰快捷巨集動作或音效廣播 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:952 | — |
| C2S_096 | 備戰室 AI 陪練 / 障礙物配置變更 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:1455 | — |
| C2S_097 | 公會/好友批次名單同步 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:993 | — |
| C2S_098 | 觀戰席切換請求 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:1429 | — |
| C2S_099 | 備戰室穿戴特效/功能道具組同步（詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:738 | — |
| C2S_100 | 交易舞台動作提交 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/room-handler.ts:1067 | 第四十六輪定案：5＝交換確定（FINAL_CONFIRM 專屬分支）、2＝取消（ExCanceled 應答）——原「2 作最終確認」判讀已依控制面（Ex_BtConfirm/Ex_BtExchange/Ex_BtCancel 膚）反轉修正。 |
| C2S_101 | 交換階段對話或取消交易原因 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:1046 | — |
| C2S_103 | 個人小屋拜訪權限切換 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:1009 | — |
| C2S_104 | **客戶端語意已定＝CAdminPopupDlg「Admin Popup Dlg」房間清單 GM 彈窗**（decomp：房間清單點擊 sub_4C126E 取條目 (u16@+44 dispIdx, +68 roomUid) 開窗，sub_4BE663 4 列自繪 y=0/21/42/63、control514 游標命中列＝cmd **0..3**、單一發送點；helper 校準 sub_695650=u16/sub_695670=u32/sub_695630=u8）。**4 列＝檢舉事由類別（第三十六輪定案）**：ctor 字串鍵 **BangPok/Trick/Lechery/Etc**→this+132/138/144/150（text 資源 dword_929D68 查表、sub_4BE7C0 依序繪製）——**第4 列＝Etc 其他類**，舊映射關房/重設/警告與字串鍵不符已更正；未驗證 GM 權限，現一律停用（fail-closed，packet-router pin） [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:1516 | 客戶端 CAdminPopupDlg「Admin Popup Dlg」房間清單 GM 彈窗已定：[u16 dispIdx, u32 roomUid, u8 cmd]；cmd＝4 列檢舉事由類別（ctor 字串鍵 BangPok/Trick/Lechery/Etc→this+132/138/144/150、text 資源 dword_929D68 查表、sub_4BE7C0 依序繪製——第4 列＝Etc 其他類；舊映射關房/重設/警告不符已更正）；未驗證 GM 權限，現停用所有 C→S 104（fail-closed）。 |
| C2S_105 | 系統檢舉不當言行封包 (0x476AD6) [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:1491 | — |
| C2S_106 | 動態圖示快取 (fxdynimginfo) 重新請求 [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:1362 | — |
| C2S_107 | **放置水球 (PlaceBomb, 0x4E8AEF)**（詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:226 | — |
| C2S_108 | 水球移動事件（選定客戶端快取路徑）／伺服器載入就緒分支 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/game-handler.ts:190 | 舊規格將 4E8DC1 誤記為空的載入就緒；該函式實際寫入多個欄位。伺服器以長度分流短封包載入就緒與水球移動。 |
| C2S_109 | 水球位置／狀態回報 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/game-handler.ts:301 | tail 已定＝計時量（0=即時引爆、非零=延遲 ms）；伺服器零／非零分支，轉播 S→C 139 固定 mode0 落地（原 tail 低位塞 mode 已修——300→0xC 誤觸滑行 dir8）。 |
| C2S_110 | 離開對戰返回備戰室請求 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:482 | 規格表：離開對戰；game-handler 依內容另處理推方塊。 |
| C2S_111 | 對戰開始計時器同步確認 (GameStartAck) [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:530 | 規格表：開始確認；game-handler 依內容另處理場地道具。已檢視 CA decomp 將空形（<3B）指向載入握手；伺服器模擬於每 session 首個空形送 S→C 135+136（initSentSessions 一次性），後續維持 S→C 125 心跳。這是靜態推論＋伺服器模擬，不是現場封包觀測；真實客戶端時序待 A14。 |
| C2S_112 | 對戰每秒幀同步心跳 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:531 | 規格表：心跳；game-handler 依內容另處理地圖磚塊事件。 |
| C2S_113 | **對戰核心玩家動作多工封包（子動作碼和方向性差異詳見來源索引；不可假定與 S->C 144 鏡像對稱）** [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:590 | 不要假定與 S→C 144 完全對稱：例如子碼 5 的伺服器輸出與客戶端接收格式不同。 |
| C2S_114 | 闖關元件物件清單回報（已檢視呼叫點） [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/game-handler.ts:1919 | 已定案：清單每筆＝[u8 colX, u8 rowY] 空格座標對（sub_4E10A1 資格：無阻擋/無格實體/格容器空；sub_4E1AE4 雙層掃描、步長 15*row+col 與 630*row+42*col 證外層col/內層row；上限195＝13×15 全格；sub_4E13BB 洗牌）；伺服器原按 u32×2 讀（讀不到真對或四對黏一）已改為 u8 對。p1/p2＝word186/188(+372/+376)＝事件目標物件中心像素(x,y)（sub_50E3F0 n4==4 快取、prop3→sub_45B3E1、÷40即格；v11[1]∈{3,8}＋prop12 連結非空才寫入，否則初值(1,1)）。短於6 bytes忽略、不觸發結算；其餘分支審核完成：全 decomp C→S114 唯一建構＝0x0050EA21（本清單路徑）、無其餘發送分支。 |
| C2S_115 | NPC 攻擊事件 115（選定客戶端路徑） [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/game-handler.ts:1396 | 已定案：格式 [u16 uid(vtable+160), u16 攻擊參數]（005193BA/0051C412；CGONpcAttackMon 攻擊事件、script event9 參數鏈、轉攻擊態27..30＋冷卻）；第二欄定案＝腳本事件9參數直傳（sub_51C592 case9→sub_51C412、CA 面零本地消費——客戶端純發送方、席位與否無客戶端側證據可產、原伺服器契約不可考）；我方按席位＋40px 鄰格閘保守解讀維持（fail-closed）。 |
| C2S_116 | NPC 攻擊事件 116（選定客戶端路徑） [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/game-handler.ts:1397 | 已定案：格式 [u8 uid(vtable+160), u16 攻擊參數]（00518C4F；同115 參數鏈，無閘無冷卻）；舊規格表次序相反已更正；第二欄定案＝事件參數直傳（CA 面零本地消費、純發送方無客戶端側證據可產）；我方保守解讀維持（fail-closed）。 |
| C2S_117 | NPC／地圖腳本物件事件（選定客戶端路徑）／伺服器非對戰巨集 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/game-handler.ts:1388, server/src/handlers/room-handler.ts:1030 | 已檢視客戶端對戰物件事件的第二個 u16 有 0/1/2/8/9/10；第三十七輪架構界定（A1 收）：發送面 fire-and-forget（CMapActionObjState 本地效果自派）、遊戲分派40 opcode 無物件屬性接收 case、跨客戶端由已同步觸發道（118→181、119→149·155、S→C125 時鐘）決定性導出——維持忽略＝安全（測試釘）；非 Game 階段另按巨集處理。 |
| C2S_118 | 水球子動作：1 放彈→S->C 138、2 NPC 地圖事件→S->C 181、3 引信→S->C 138、4 CGOSealBomb→S->C 180；**非**受困(Trapped)/死亡(Die)/救援(Save)上報（舊標籤已更正——那些走 C->S 113） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:355 | 舊規格將 4EA3CD 與 4EA457 的子碼對調；選定呼叫點分別寫 4 與 2。已定案：2＝NPC 地圖事件（sub_4EA457，緊鄰 C→S117 腳本）→ S→C181＋trap；4＝CGOSealBomb 事件（sub_4EA3CD，呼叫者 sub_51CD32）→ S→C180；全 decomp 恰4個建構、無滑行建構——滑行僅 C→S123/108。第三位元組＝bombUid 時不得誤判滑行（uid 與 tile 座標撞擊會瞬移水球＋誤廣播139，已修＋回歸）。 |
| C2S_119 | 劇本模式 (Scenario) 關卡觸發器完成 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:963 | — |
| C2S_120 | 平手 (Draw) / 時間歸零同步請求（僅限伺服器時鐘已到期才結算） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1054 | — |
| C2S_121 | 使用快捷欄消耗道具（針、盾牌、雷達、飛鏢等） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1090 | — |
| C2S_122 | 觸發特殊道具字串事件 (0x44E413) [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1176 | — |
| C2S_123 | 搭乘坐騎 / 受擊脫離坐騎（貓頭鷹、烏龜、飛碟、坦克等） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1190 | — |
| C2S_124 | 對戰飛鏢事件（伺服器） [server-manual] | 相容 | server/src/handlers/game-handler.ts:1242 | — |
| C2S_125 | 傳送門 / 水管移動或彈簧跳躍事件 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1267 | — |
| C2S_126 | 復活模式 (ReBirth) 重生請求 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1297 | — |
| C2S_127 | 結束單人練習關卡 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1317 | — |
| C2S_128 | 推動可移動方塊 (MovableBox) [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1345 | — |
| C2S_129 | 寶藏/搶包模式 (CBulaComponent) 拾取寶物 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1843 | — |
| C2S_130 | 寶藏/搶包模式交付得分 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1854 | — |
| C2S_131 | 水柱破磚／物型回報；伺服器純解析、不依回報清磚或建 drop（詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1424 | — |
| C2S_132 | 場內批次拋出道具（玩家死亡爆裝 / 寶箱噴發，詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1445 | — |
| C2S_133 | 場內金幣 (Lucci) 拾取結算上報 (0x50CC40) [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1580 | — |
| C2S_134 | 觀戰者結算同步確認 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1482 | — |
| C2S_135 | 對戰防作弊記憶體能力值摘要上報 (0x4EA8FA) [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:576 | — |
| C2S_136 | CNetSyncMan 22B 同步遙測上報：伺服器 ≥20B 純解析不扣血，短形落入怪物傷害解讀（同 115/116 閘）——舊表「抓兔子狀態雜湊」標籤與伺服器行為不符 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1664 | CA.exe.c 0x00578D66 為 CNetSyncMan 22B 同步遙測：≥20B 負載伺服器純解析、絕不扣血；短形（如 u16 uid）落入與 115/116 相同的怪物傷害解讀（本人席位＋40px 鄰格閘）。舊規格表「抓兔子狀態雜湊」標籤與已檢視伺服器行為不符。 |
| C2S_137 | 伺服器解讀為怪物攻擊短形（同 115/116 閘）——舊表「特殊模式分數/獎勵事件」標籤不符；已定案＝物件摧毀通知 [u16 objId, u32 nParam]（sub_579EE3、log「Destroyed object called destroy again」、nParam 全呼叫點=1）——我方保守解讀維持、行為改動歸 A14 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1665 | 已定案（客戶端唯一建構 sub_579EE3、CA 第351874行）：＝物件摧毀通知 [u16 objId, u32 nParam]——寫面先寫 *(obj+88)=1 摧毀旗標、log 字面「Destroyed object called destroy again, objId = %d, nParam = %d」、全已檢視呼叫點 nParam=1；我方現行解讀＝怪物攻擊短形（同 115/116 閘：本人席位＋鄰格）保守維持——語意核定完成、行為改動歸 A14 實機評估。 |
| C2S_138 | Bula 塗地／領地格回報；伺服器要求本人活躍席並回 S->C 178，座位閘不驗證格位的實際來源 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1666 | — |
| C2S_139 | Bula 圈地／獎勵回報；伺服器要求本人活躍席並回 S->C 179 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1667 | — |
| C2S_140 | Bula 全滿／最終 tally 結算請求；伺服器按目前領地 tally 計分，限活躍參賽 session [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1668 | — |
| C2S_141 | 怪物魂／蛋掉落回報或場內道具拾取（兩種負載分支不可混為一種 schema） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1518 | — |
| C2S_142 | 坐騎解除／刺蝟彈出坐騎道具至地面（伺服器廣播 S->C 181） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1550 | — |
| C2S_143 | 寵物 (Pet) 技能觸發上報 (0x587967) [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1865 | — |
| C2S_144 | 生存模式 (CSurvivalComponent) / 闖關模式 (CStageClearComponent) 立即重生請求 ("SomeoneResurecction" -> 回應 S->C 156 + 157 + 159) [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1620 | — |
| C2S_145 | 生存模式縮圈/淘汰確認 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1657 | — |
| C2S_146 | 定時炸彈模式 (CTimebombComponent) 6 種控制子封包（詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1996 | 子碼 5 已定案：u32 *(this+5)＝傳遞目標／新持有者席位 0..7（n7=0..7 迴寫 this+5、sub_5099A2 n7<=7 席位查表與持有者 this+4 同鏈；建包條件＝已選目標脫離 sub_50A46F（持有者狀態 2/3＋64×28 範圍框）→ 發 [5, 目標席位]；首次選框內席位不發包）；舊規格「剩餘毫秒」錯。wire u32=BE；passTimebomb 按席位生效（players.get、150ms 防彈跳）。 |
| C2S_147 | UDP P2P 連線逾時 / RTT 診斷回報 (CUDPPeerMan) [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1974 | — |
| C2S_148 | 遊戲內中繼狀態更新 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1897 | — |
| C2S_149 | 請求伺服器切換為 UDP Relay 中繼模式 [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1985 | — |
| C2S_150 | 結算畫面結束返回備戰室確認 (ReturnToRoom) [spec-6.1] | 清單, §6.1 | server/src/handlers/room-handler.ts:412 | — |
| C2S_153 | 回應 S->C 266 之隊伍過關/復活狀態回報 (0x50E705) [spec-6.1] | 清單, §6.1 | server/src/handlers/game-handler.ts:1960 | 純解析 ACK：任何長度皆不寫入對局狀態、不觸發結算；過關與淘汰結算全由伺服器權威路徑（怪物清空、超時、完賽等）負責。 |
| C2S_255 | **本 build 無已知 TCP 建包點**（同 1/18 掃描）；伺服器併入心跳族 no-op（keepalive）。 [spec-6.1] | 相容, §6.1 | server/src/handlers/auth-handler.ts:1212 | — |
| C2S_261 | 客戶端熱鍵與偏好設定同步請求 [spec-6.1] | 清單, §6.1 | server/src/handlers/auth-handler.ts:977 | — |
| C2S_269 | 進入商城查詢樂豆點數 (Cash) 與保管箱 (SEND_SHOP) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:355 | — |
| C2S_270 | **商城單一商品購買請求 (CShopStageNew -> 回應 S->C 199 [u8(0), raw(8) VariantTime] 0x0058EBFE)** [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:538 | — |
| C2S_271 | **背包持有道具刪除請求 ("SureToDelete" -> 回應 S->C 202 [u8(2), u32 deleted_uid, u32(0)] 0x00547038)** [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:573 | — |
| C2S_273 | 商城試穿 / 預覽與離開商城 (sub_op = 1 -> S->C 13) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:423 | — |
| C2S_274 | 商城/個人小屋單一紙娃娃欄位穿脫 (-> S->C 78 + 196) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:404 | — |
| C2S_275 | **對話框氣泡道具自訂文字刻印 (CShopTextDlg -> 寫入 UserItem.memo +108)** [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:663 | — |
| C2S_276 | 查詢商城購物車 (SEND_SHOP) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:330 | — |
| C2S_277 | 查詢商城持有道具欄 (SEND_SHOP) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:365 | — |
| C2S_278 | 查詢商城收禮紀錄 (SEND_SHOP) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:339 | — |
| C2S_279 | **商城贈送禮物結帳 -> 回應 S->C 238 [str target, u32 shop_id, raw(8) nowVT, u8(0\|23), raw(8) expVT] (0x00537B1C)** [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:682 | — |
| C2S_280 | **商城優惠序號兌換 ("UseItemCoupon" -> 回應 S->C 204 0x0053A6F1；嚴禁回傳開啟網頁之 S->C 201)** [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:506 | — |
| C2S_281 | 離開商城通知 (SEND_SHOP) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:347 | — |
| C2S_282 | 請求更新動態地圖清單 (fxdynmapinfo.ssd -> 回應 S->C 205) [spec-6.1] | 清單, §6.1 | server/src/handlers/auth-handler.ts:409 | — |
| C2S_283 | **背包道具 50% Lucci 折價回收 ("SureToSellThis" -> 回應 S->C 212 [u8(0), str name, u32 uid, u32(0), u32 refund] 0x00546D3F)** [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:628 | — |
| C2S_284 | CNexonClubDlg 俱樂部綁定 / 變更請求 (0x4BCB70) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:2119 | — |
| C2S_285 | 商城 VIP / 套餐清單查詢 (SEND_SHOP) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:373 | — |
| C2S_286 | 優惠券欄位 / 禮盒開啟請求 (CCouponSlotWnd 0x005B621F) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:2105 | — |
| C2S_288 | 商城購物車多筆批次結帳（隨後伴隨 C->S 337 ["/sc", "UpdateFxItem"] 稽核通知） [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:734 | — |
| C2S_289 | CMyPageDialogBase 開啟個人頁面查詢 (-> S->C 224 + 248) 或全服大聲公廣播 (-> S->C 77) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1956 | — |
| C2S_290 | 個人資訊視窗 (CUserInfoDlg) 查詢目標 3D 紙娃娃與勝敗場次 -> 回應 S->C 221 (0x0053E0E5) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1873 | — |
| C2S_292 | CMyPageDialog 儲存玩家自訂自我介紹文字（持久化於 accounts.bio_text，連動 C->S 293 -> S->C 222） [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1918 | — |
| C2S_293 | 個人資訊視窗 (CUserInfoDlg) 查詢目標自介 / 公會與情侶簽名 -> 回應 S->C 222 (0x0053EC90) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1935 | — |
| C2S_294 | 大廳頻道公告重新查詢 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:2141 | — |
| C2S_295 | 商城推薦商品分頁請求 (SEND_SHOP) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:366 | — |
| C2S_296 | 查詢離線訊息 / 郵件匣 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1657 | — |
| C2S_297 | 訊息對話框文字提交 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1274 | 已檢視客戶端為訊息文字提交；伺服器依字串與目標另分流建立公會。 |
| C2S_298 | 訊息／通知資料請求 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1341 | 客戶端有 str/u8(0) 及 str/u8(1) 兩種；伺服器忽略後者旗標，另將空負載作公會名冊。 |
| C2S_299 | 訊息對話框項目操作 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1390 | 所檢視呼叫點為訊息列表 str/u32 操作；伺服器另有公會加入分支。 |
| C2S_300 | 訊息對話框批次操作 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1433 | 所檢視呼叫點為訊息對話框 str 操作；伺服器另有空負載退出公會分支。 |
| C2S_301 | 大廳條件式空通知 [client-decompiled-partial] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1464 | 已定結構＝公會階段建置（sub_4C0E47→sub_4C99DC）時 LocalPlayerFlag 滿格空通知：dword_971BE4[lp0/1]（S→C123 cnt×[lpIdx,statusVal]、S→C16 首二欄、0x4F2F8B 寫入；UI sub_5B3165 閾 perm(12)?1:7）≥字面7 且 perm(1)；旗標值域業務名稱未識別；伺服器按關閉商城隧道處理。 |
| C2S_302 | 情侶系統狀態查詢 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1479 | — |
| C2S_303 | 商城活動簽到 / 頁面請求 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1672 | — |
| C2S_304 | 情侶戒指求婚 / 紀念日留言操作 (0x5BA82D) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1500 | — |
| C2S_305 | 情侶求婚申請回覆（接受 / 拒絕） [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1531 | — |
| C2S_306 | 解除情侶關係請求 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1618 | — |
| C2S_307 | **幸運抽獎卡翻牌 ("RollingGachaponCard%d" -> 回應 S->C 255 0x0053BBD8 SmartStream 單筆獎品 + 4 組卡池展示)** [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:781 | — |
| C2S_308 | 關閉幸運抽獎卡 / 樂爆轉蛋視窗通知 (SEND_SHOP) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:850 | — |
| C2S_309 | **商城組合包 / 時效道具續期購買 (-> S->C 199 [u8(0), raw(8) VariantTime])** [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:539 | — |
| C2S_310 | 商城禮物盒清理通知 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:2162 | — |
| C2S_311 | 開啟任務日誌 "OnShowQuest" -> 回應 S->C 248 (0x00551D3C, 28B QuestRecord[] 依 questId 遞減排序) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1681 | — |
| C2S_312 | 樂爆轉蛋機 (CGachaponDlg / "BasketDlgDefault00") 投券抽獎 -> 回應 S->C 257 (SmartStream 單筆 ShopItem) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1699 | — |
| C2S_313 | 樂爆轉蛋機 (CGachaponDlg) 查詢卡池清單 -> 回應 S->C 258 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1805 | — |
| C2S_314 | 樂爆轉蛋機 (CGachaponDlg) 查詢首頁預覽大獎 -> 回應 S->C 259 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1806 | — |
| C2S_315 | 樂爆轉蛋機 (CGachaponDlg) 切換指定卡池預覽獎項 -> 回應 S->C 259 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1807 | — |
| C2S_316 | 開啟遊戲內商城隧道請求（台灣版 perm(16)==1，觸發伺服器回傳 S->C 0） [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:874 | — |
| C2S_317 | 關閉遊戲內商城隧道通知 (0x529A40) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:894 | — |
| C2S_318 | 商城隧道封包外層容器（承載所有 SEND_SHOP 封包，詳見 6.2） [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:909 | — |
| C2S_319 | 進入自由市場（伺服器） [server-manual] | 相容 | server/src/handlers/shop-social-handler.ts:1908 | — |
| C2S_320 | 自由市場快速上架 / 憑證提交 (0x4BB408 -> 回應 S->C 273) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1041 | — |
| C2S_321 | 進入自由市場 (CUserMarketStage 0x00574380) -> 回應 S->C 270 + 271 + 272 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:940 | — |
| C2S_322 | 查詢自由市場離線售出結算摘要 -> 回應 S->C 282 (0x004BAD83) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1208 | — |
| C2S_323 | 查詢自由市場未領取銷售收益明細 -> 回應 S->C 282 (0x004BAD83) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1231 | — |
| C2S_324 | 進入/離開自由市場狀態同步 (0x5722B3) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:941 | — |
| C2S_325 | 自由市場分類瀏覽翻頁請求 (0x570B4D -> 回應 S->C 272) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:972 | — |
| C2S_326 | 自由市場登錄販售商品 (CRegisterItemDlg -> 回應 S->C 273 [u16 err, u32 item_uid]) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1042 | — |
| C2S_327 | 自由市場取消上架 / 取回商品 (0x56EE29 -> 回應 S->C 274 + 277 + 280) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1151 | — |
| C2S_328 | 自由市場關鍵字/賣家搜尋商品 (0x56EF5B -> 回應 S->C 275) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:998 | — |
| C2S_329 | 自由市場領取已售出 Lucci 款項 (CChangeLucciDlg -> 回應 S->C 276 [u16 err, u32 new_lucci, u32 remain]) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1078 | — |
| C2S_330 | 自由市場一口價購買商品 (0x577C7E -> 買家 S->C 277 + 280、賣家 S->C 279 + 271) [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:1107 | — |
| C2S_332 | 全域狀態校驗回應 (0x4B8F3F) [spec-6.1] | 清單, §6.1 | server/src/handlers/auth-handler.ts:990 | — |
| C2S_333 | 動態 Shellcode 虛擬機執行結果上報（回應 S->C 284） [spec-6.1] | 清單, §6.1 | server/src/handlers/auth-handler.ts:998 | — |
| C2S_337 | GM 處分視窗提交；Server 現一律忽略 337，包含商城稽核形式，合法處分暫停 [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:2025 | 舊伺服器以預設為 1 的 vipFlag 當 GM 權限，處分分支可封鎖其他玩家；現一律忽略 337，包含原本已忽略的商城稽核形式。 |
| C2S_338 | 離開階段附加通知（僅 perm(32)!=0 時發送；台灣版 perm(32)==0 不觸發） [spec-6.1] | 清單, §6.1 | server/src/handlers/shop-social-handler.ts:2169 | — |

## S→C（245 個聯集項目）

| ID | 工作名稱（來源） | 清單 | 客戶端規格路由 | 靜態 builder／寫入位置 | 已知差異 |
|---|---|---|---|---|---|
| S2C_000 | 商城隧道握手 [server-manual] | 清單, §7.1 | ShopTunnel(vt+180), CStage:VSLOT+180(0x4B9CE2) | server/src/handlers/shop-social-handler.ts:883 | — |
| S2C_001 | multisvr.ssd 同步 [server-manual] | §7.1 | SyncInit(0x5A1E40) | server/src/handlers/auth-handler.ts:387 | — |
| S2C_002 | csysstr.ssd 同步 [server-manual] | 清單, §7.1 | SyncInit(0x5A1E40) | server/src/handlers/auth-handler.ts:377 | — |
| S2C_004 | LoginSuccess [server-builder-name] | 清單, §7.1 | CLoginStageChina:0x563721 ; CLoginStage:0x567400 ; CWebLoginProc:0x5B2878 | sendLoginSuccessS2C4 @ server/src/handlers/auth-handler.ts:54 | — |
| S2C_005 | CheckLoginIdResult [server-builder-name] | 清單, §7.1 | CLoginStageChina:0x5628E2 ; CLoginStage:0x566975 | buildCheckLoginIdResultPacketS2C5 @ server/src/models/types.ts:2029 | — |
| S2C_006 | RegisterAccountResult [server-builder-name] | 清單, §7.1 | CLoginStageChina:0x562B2C ; CLoginStage:0x5690F0 | buildRegisterAccountResultPacketS2C6 @ server/src/models/types.ts:2042 | — |
| S2C_007 | 頻道伺服器導向 [server-manual] | 清單, §7.1 | CChattingStage:0x4B3BF9 ; CSessionStage:0x4B7B3E ; CLobbyStage:0x4C55BA ; CExchangeStage:0x4B7B3E ; CSelectServerStage:0x56C0C8 | server/src/handlers/auth-handler.ts:731 | — |
| S2C_009 | 伺服器時間／保持連線回應（伺服器） [server-manual] | 清單, §7.1 | CStage:0x4B8D42 | server/src/handlers/auth-handler.ts:1214 | — |
| S2C_010 | 頻道清單 [server-manual] | 清單, §7.1 | CStage:0x5D42CF ; CWebLoginProc:0x5D42CF | server/src/handlers/auth-handler.ts:39 | — |
| S2C_011 | LoginServerInfo [server-builder-name] | 清單, §7.1 | CLoginStageChina:0x56442A ; CLoginStage:0x567B0F ; CWebLoginProc:0x5B2978 | buildLoginServerInfoPacketS2C11 @ server/src/models/types.ts:2053 | — |
| S2C_012 | 頻道人數 [server-manual] | 清單, §7.1 | CStage:0x5D4139 ; CLoginStageChina:0x5623C3 ; CLoginStage:0x565E9A ; CSelectServerStage:0x56AB92 ; CWebLoginProc:0x5B2576 | server/src/handlers/auth-handler.ts:46 | — |
| S2C_013 | 進入大廳 [server-manual] | 清單, §7.1 | CStage:VSLOT+192(0x4B96B1) | server/src/handlers/auth-handler.ts:219, server/src/handlers/shop-social-handler.ts:494 | — |
| S2C_014 | NoopAck [server-builder-name] | 清單, §7.1 | CStage:VSLOT+200() | buildNoopAckPacketS2C14 @ server/src/models/types.ts:2413 | — |
| S2C_015 | GuildUserOnlyPopup [server-builder-name] | 清單, §7.1 | CLobbyStage:0x4C5DE7 ; CSelectServerStage:0x56C786 | buildGuildUserOnlyPopupPacketS2C15 @ server/src/models/types.ts:1497 | — |
| S2C_016 | 玩家與裝備資料同步 [server-manual] | 清單, §7.1 | CStage:0x4BB82A | server/src/admin/admin-handler.ts:279, server/src/handlers/auth-handler.ts:179, server/src/handlers/auth-handler.ts:548 | — |
| S2C_017 | 進入商城 [server-manual] | 清單, §7.1 | CStage:0x4B96E5 | server/src/handlers/shop-social-handler.ts:318, server/src/handlers/shop-social-handler.ts:358 | — |
| S2C_018 | 心跳回應 [server-manual] | 清單, §7.1 | CStage:INLINE@0x4BDBF5 | server/src/handlers/auth-handler.ts:633 | — |
| S2C_019 | LocalPlayerProfileSync [server-builder-name] | 清單, §7.1 | CStage:VSLOT+220(0x4BA3BA) | buildLocalPlayerProfileSyncPacketS2C19 @ server/src/models/types.ts:1506 | — |
| S2C_020 | TopGuildEmblemCache [server-builder-name] | 清單, §7.1 | CStage:0x4B9D2B | buildTopGuildEmblemCachePacketS2C20 @ server/src/models/types.ts:1536 | — |
| S2C_021 | 聊天訊息 [server-manual] | 清單, §7.1 | CChatStage:0x4B070C ; CSessionStage:0x4B719E ; CGameStage:0x4F4D49 ; CExchangeStage:0x4B719E | server/src/handlers/lobby-handler.ts:77, server/src/handlers/lobby-handler.ts:491, server/src/handlers/lobby-handler.ts:500 | — |
| S2C_022 | LadderDisconnectAlert [server-builder-name] | 清單, §7.1 | CStage:VSLOT+212(0x4BB98F) | buildLadderDisconnectAlertPacketS2C22 @ server/src/models/types.ts:1554 | — |
| S2C_023 | 密語訊息 [server-manual] | 清單, §7.1 | CChatStage:0x4A8727 ; CGameStage:0x4F4F4B | server/src/handlers/lobby-handler.ts:835, server/src/handlers/shop-social-handler.ts:2062 | — |
| S2C_024 | 密語失敗／目標狀態 [server-manual] | 清單, §7.1 | CChatStage:0x4AE106 | server/src/handlers/lobby-handler.ts:840, server/src/handlers/shop-social-handler.ts:2067 | — |
| S2C_025 | 房間邀請 [server-manual] | 清單, §7.1 | CLobbyStage:0x4C7D37 | server/src/handlers/lobby-handler.ts:1041 | — |
| S2C_026 | ChatStageKeyedNotice [server-builder-name] | 清單, §7.1 | CChatStage:0x4AC937 | buildChatStageKeyedNoticePacketS2C26 @ server/src/models/types.ts:1572 | — |
| S2C_027 | ChatGoldFlagNotice [server-builder-name] | 清單, §7.1 | CChatStage:0x4AC9BE | buildChatGoldFlagNoticePacketS2C27 @ server/src/models/types.ts:1586 | — |
| S2C_028 | ChatConsoleLine [server-builder-name] | 清單, §7.1 | CChatStage:0x4AA81D | buildChatConsoleLinePacketS2C28 @ server/src/models/types.ts:1600 | — |
| S2C_029 | EventNoticePopup [server-builder-name] | 清單, §7.1 | CLobbyStage:0x4C5EB3 | buildEventNoticePopupPacketS2C29 @ server/src/models/types.ts:1179 | — |
| S2C_031 | 對戰系統訊息（伺服器） [server-manual] | 清單, §7.1 | CChatStage:0x4AE20E | server/src/models/world-state.ts:1762 | — |
| S2C_032 | 系統公告 [server-manual] | 清單, §7.1 | CStage:VSLOT+224(0x4BBAE1) ; CLobbyStage:VSLOT+224(0x4C5CD4) | server/src/models/world-state.ts:459, server/src/models/world-state.ts:472 | — |
| S2C_033 | DynamicResourceBlob / GuildEmblemDynI16 [server-builder-name] | 清單, §7.1 | CStage:VSLOT+216(0x4B8D5F) | buildDynamicResourceBlobPacketS2C33 @ server/src/models/types.ts:1610, buildGuildEmblemDynI16PacketS2C33 @ server/src/models/types.ts:2396 | — |
| S2C_034 | ExchangeErrorNotice [server-builder-name] | 清單, §7.1 | CExchangeStage:0x55B6DB ; CGlobalSub_46C2AD:0x46BBB1 | buildExchangeErrorNoticePacketS2C34 @ server/src/models/types.ts:1627 | — |
| S2C_040 | MaintenanceNotice [server-builder-name] | 清單, §7.1 | CLoginStageChina:0x5643A0 | buildMaintenanceNoticePacketS2C40 @ server/src/models/types.ts:2424 | — |
| S2C_041 | EKeyChallenge [server-builder-name] | 清單, §7.1 | CLoginSub_5616A5:0x55FB0B | buildEKeyChallengePacketS2C41 @ server/src/models/types.ts:2441 | — |
| S2C_042 | EKeyVerifyResult [server-builder-name] | 清單, §7.1 | CLoginSub_5616A5:0x561394 | buildEKeyVerifyResultPacketS2C42 @ server/src/models/types.ts:2459 | — |
| S2C_043 | EKeyError [server-builder-name] | 清單, §7.1 | CLoginSub_5616A5:0x561689 | buildEKeyErrorPacketS2C43 @ server/src/models/types.ts:2479 | — |
| S2C_044 | IdCheckStatus [server-builder-name] | 清單, §7.1 | CLoginStageChina:0x562D42 | buildIdCheckStatusPacketS2C44 @ server/src/models/types.ts:2489 | — |
| S2C_045 | RegisterStatus [server-builder-name] | 清單, §7.1 | CLoginStageChina:0x562F8E | buildRegisterStatusPacketS2C45 @ server/src/models/types.ts:2499 | — |
| S2C_046 | CredentialRecoveryResult [server-builder-name] | 清單, §7.1 | CLoginStageChina:0x563359 | buildCredentialRecoveryResultPacketS2C46 @ server/src/models/types.ts:2512 | — |
| S2C_048 | RoomUiUnlock [server-builder-name] | 清單, §7.1 | CChattingStage:VSLOT+228(0x4B1331) ; CSessionStage:VSLOT+228(0x4B71A3) ; CLobbyStage:VSLOT+228(0x4C1314) ; CPrepareStage:VSLOT+228(0x4D1878) | buildRoomUiUnlockPacketS2C48 @ server/src/models/types.ts:1637 | — |
| S2C_049 | WhisperEchoLine [server-builder-name] | 清單, §7.1 | CChatStage:0x4ABB7B | buildWhisperEchoLinePacketS2C49 @ server/src/models/types.ts:1645 | — |
| S2C_050 | PermissionManSync [server-builder-name] | 清單, §7.1 | CStage:0x4A27CB | buildPermissionManSyncPacketS2C50 @ server/src/models/types.ts:2081 | — |
| S2C_052 | SelectServerBonusSync [server-builder-name] | 清單, §7.1 | CSelectServerStage:0x4B9D05 | buildSelectServerBonusSyncPacketS2C52 @ server/src/models/types.ts:2098 | — |
| S2C_053 | filterstr.ssd 同步 [server-manual] | §7.1 | SyncInit(0x5A1E40) | server/src/handlers/auth-handler.ts:397 | — |
| S2C_055 | NoopAck [server-builder-name] | 清單 | — | buildNoopAckPacketS2C55 @ server/src/models/types.ts:2416 | — |
| S2C_057 | ServerScheduleReport [server-builder-name] | 清單, §7.1 | CChatStage:0x4A9D9E | buildServerScheduleReportPacketS2C57 @ server/src/models/types.ts:1656 | — |
| S2C_058 | GachaponJackpotBroadcast [server-builder-name] | 清單, §7.1 | CChatStage:0x4A8537 | buildGachaponJackpotBroadcastPacketS2C58 @ server/src/models/types.ts:1690 | — |
| S2C_059 | LoginAccountDialogNotice [server-builder-name] | 清單, §7.1 | CLoginStage:0x565F02 | buildLoginAccountDialogNoticePacketS2C59 @ server/src/models/types.ts:2112 | — |
| S2C_060 | 離線郵件清單 [server-manual] | 清單, §7.1 | CStage:0x5D9F0B | server/src/handlers/shop-social-handler.ts:1660 | — |
| S2C_061 | LoginFindPasswordResult [server-builder-name] | 清單, §7.1 | CLoginStage:0x567CCD | buildLoginFindPasswordResultPacketS2C61 @ server/src/models/types.ts:2129 | — |
| S2C_062 | CheckSsnResult [server-builder-name] | 清單, §7.1 | CLoginSub_4944F3:0x494079 | buildCheckSsnResultPacketS2C62 @ server/src/models/types.ts:2147 | — |
| S2C_063 | CatalogAndInventoryUserItemMan [server-builder-name] | 清單, §7.1 | CStage:0x4B9654 ; CWebLoginProc:0x598BEC | buildCatalogAndInventoryUserItemManPacketS2C63 @ server/src/models/types.ts:2159 | — |
| S2C_065 | GuildCacheInfo [server-builder-name] | 清單, §7.1 | CStage:0x4B976C | buildGuildCacheInfoPacketS2C65 @ server/src/models/types.ts:1091 | — |
| S2C_066 | FriendRoster [server-builder-name] | 清單, §7.1 | CStage:0x4A51B5 | sendFriendRosterS2C66 @ server/src/handlers/shop-social-handler.ts:45 | — |
| S2C_067 | LobbyBusyUnlock [server-builder-name] | 清單, §7.1 | CLobbyStage:0x4C192A | buildLobbyBusyUnlockPacketS2C67 @ server/src/models/types.ts:1708 | — |
| S2C_069 | 大廳等候玩家分頁 [server-manual] | 清單, §7.1 | CStage:0x4A5114 | server/src/handlers/lobby-handler.ts:1023, server/src/handlers/lobby-handler.ts:1147 | — |
| S2C_070 | UserInfoResult [server-builder-name] | 清單, §7.1 | CPacketFactory_92E710:PUserInfoResult | buildUserInfoResultPacketS2C70 @ server/src/models/types.ts:760 | — |
| S2C_071 | FindUser [server-builder-name] | 清單, §7.1 | CChatStage:0x4ACB63 ; CShopSub_54055D:0x5403BB ; CShopSub_54D634:0x54D47F | buildFindUserPacketS2C71 @ server/src/models/types.ts:715 | — |
| S2C_073 | 交易邀請／回覆 [server-manual] | 清單, §7.1 | CChatStage:VSLOT+320(0x4AF840) | server/src/handlers/lobby-handler.ts:851, server/src/handlers/lobby-handler.ts:858, server/src/handlers/lobby-handler.ts:869 | — |
| S2C_075 | 返回伺服器選單／到期道具資訊 [server-manual] | 清單, §7.1 | CStage:0x4B94A6 | server/src/handlers/auth-handler.ts:680 | — |
| S2C_076 | 頻道清單與連線資料 [server-manual] | 清單, §7.1 | CStage:0x4B945F | server/src/handlers/auth-handler.ts:646 | — |
| S2C_077 | 大聲公／公告 [server-manual] | 清單, §7.1 | CChatStage:0x4A9245 | server/src/models/world-state.ts:543 | — |
| S2C_078 | EquippedSlots [server-builder-name] | 清單, §7.1 | CStage:0x4B990D | buildEquippedSlotsPacketS2C78or262 @ server/src/models/types.ts:1161 | — |
| S2C_079 | 建立房間結果 [server-manual] | 清單, §7.1 | CLobbyStage:0x4C3F09 | server/src/handlers/lobby-handler.ts:447, server/src/handlers/lobby-handler.ts:645, server/src/handlers/lobby-handler.ts:657 | — |
| S2C_080 | 加入房間結果 [server-manual] | 清單, §7.1 | CLobbyStage:0x4C77C2 | server/src/handlers/lobby-handler.ts:329, server/src/handlers/lobby-handler.ts:335, server/src/handlers/lobby-handler.ts:344 | — |
| S2C_081 | 練習房建立結果 [server-manual] | 清單, §7.1 | CLobbyStage:0x4C4635 | server/src/handlers/lobby-handler.ts:812 | — |
| S2C_082 | 頻道房間清單 [server-manual] | 清單, §7.1 | CLobbyStage:VSLOT+340(0x4BF7E1,0x4C1E57) | server/src/models/types.ts:610 | — |
| S2C_083 | RoomDetail [server-builder-name] | 清單, §7.1 | CLobbyStage:0x4C3DEB | buildRoomDetailPacketS2C83 @ server/src/models/types.ts:665 | — |
| S2C_084 | 聊天房間列表項目 [server-manual] | 清單, §7.1 | CLobbyStage:VSLOT+344(0x4BF831,0x4C1E90) | server/src/models/types.ts:597 | — |
| S2C_085 | 房間預覽 [server-manual] | 清單, §7.1 | CLobbyStage:VSLOT+348(0x4BF881,0x4C3ED0) | server/src/handlers/lobby-handler.ts:1078 | — |
| S2C_086 | 房間從列表移除 [server-manual] | 清單, §7.1 | CLobbyStage:0x4C2722 | server/src/models/world-state.ts:819, server/src/models/world-state.ts:841, server/src/models/world-state.ts:2619 | — |
| S2C_087 | PrepareStageGuild [server-builder-name] | 清單, §7.1 | CPrepareStageGuild:0x4CF9D8 | buildPrepareStageGuildPacketS2C87 @ server/src/handlers/lobby-handler.ts:52 | — |
| S2C_088 | 公會房建立結果 [server-manual] | 清單, §7.1 | CLobbyStage:0x4C4B28 | server/src/handlers/lobby-handler.ts:717, server/src/handlers/lobby-handler.ts:743 | — |
| S2C_089 | 本機玩家天梯分數 [server-manual] | 清單, §7.1 | CStage:0x4B992F | server/src/handlers/lobby-handler.ts:1181 | — |
| S2C_093 | 房間設定變更 [server-manual] | 清單, §7.1 | CPrepareStage:0x4DA6E0 | server/src/handlers/room-handler.ts:464 | — |
| S2C_099 | 離開房間／階段轉換 [server-manual] | 清單, §7.1 | CStage:0x4B9D81 ; CShopStageNew:0x536E2E ; CUserMarketStage:0x57271B | server/src/admin/room-control.ts:348, server/src/handlers/room-handler.ts:425, server/src/handlers/room-handler.ts:587 | — |
| S2C_102 | 房間玩家資料 [server-manual] | 清單, §7.1 | CChattingStage:VSLOT+328(0x4B89E4) ; CSessionStage:VSLOT+328(0x4B71EE,0x4B89E4) ; CExchangeStage:VSLOT+328(0x4B89E4) | server/src/models/types.ts:635 | — |
| S2C_103 | 房間玩家離開／房主狀態 [server-manual] | 清單, §7.1 | CChattingStage:VSLOT+336(0x4B2CD1) ; CSessionStage:VSLOT+336(0x4B789B) ; CShopStageNew:0x53660B ; CExchangeStage:VSLOT+336(0x55948F) | server/src/handlers/room-handler.ts:572, server/src/models/world-state.ts:872 | — |
| S2C_104 | RoomSlotSync [server-builder-name] | 清單, §7.1 | CChattingStage:VSLOT+352(0x4B45B9) ; CPrepareStagePractice:VSLOT+352(0x4D0980) ; CPrepareStage:VSLOT+352(0x4D9D08) ; CGameStage:0x4EAA5E ; CExchangeStage:VSLOT+352(0x5587CA) | buildRoomSlotSyncPacketS2C104 @ server/src/models/types.ts:1412 | — |
| S2C_105 | 房間席位隊伍／狀態 [server-manual] | 清單, §7.1 | CChattingStage:0x4B2138 ; CPrepareStage:0x4D4434 ; CExchangeStage:0x4B858E | server/src/handlers/room-handler.ts:666, server/src/handlers/room-handler.ts:1443 | — |
| S2C_106 | 角色變更結果 [server-manual] | 清單, §7.1 | CChattingStage:VSLOT+340(0x4B21E6) ; CPrepareStagePractice:VSLOT+340(0x4D089D) ; CPrepareStage:VSLOT+340(0x4D35DA) ; CExchangeStage:VSLOT+340(0x557D5E) | server/src/handlers/room-handler.ts:688 | — |
| S2C_107 | RoomSlotOpenToggle [server-builder-name] | 清單, §7.1 | CChattingStage:0x4B22AE ; CPrepareStagePractice:VSLOT+356(0x4D0B76) ; CPrepareStage:VSLOT+356(0x4D2888) | buildRoomSlotOpenTogglePacketS2C107 @ server/src/models/types.ts:1442 | 練習階段低半位為 0 時客戶端額外讀 u16（sub_697510 越界安全回退 u16=0）；伺服器 C→S 90 單 byte 無 gameMode 閘、可達性已證（第二十八輪）——練習房 ready→0 實存可達、應答值真客戶端行為＝A14。一般準備與聊天階段解析不同。 |
| S2C_108 | PracticeHandicap [server-builder-name] | 清單, §7.1 | CPrepareStagePractice:0x4D05C1 | buildPracticeHandicapPacketS2C108 @ server/src/models/types.ts:1459 | — |
| S2C_109 | 房間地圖／佈景變更 [server-manual] | 清單, §7.1 | CChattingStage:0x4B20F6 ; CPrepareStage:0x4D27E4 | server/src/handlers/lobby-handler.ts:265, server/src/handlers/room-handler.ts:614, server/src/handlers/room-handler.ts:625 | — |
| S2C_110 | 投票踢人請求 [server-manual] | 清單, §7.1 | CChattingStage:0x4B3310 ; CPrepareStage:0x4D54B1 | server/src/handlers/room-handler.ts:891 | — |
| S2C_111 | 投票踢人結果／狀態 [server-manual] | 清單, §7.1 | CChattingStage:0x4B5F62 ; CPrepareStage:0x4DCA51 | server/src/handlers/room-handler.ts:842, server/src/handlers/room-handler.ts:865, server/src/handlers/room-handler.ts:873 | — |
| S2C_112 | 房間開始／準備錯誤 [server-manual] | 清單, §7.1 | CPrepareStage:0x4D9F26 | server/src/handlers/room-handler.ts:127, server/src/handlers/room-handler.ts:919 | — |
| S2C_113 | StartMatch [server-builder-name] | 清單, §7.1 | CPrepareStage:0x4D9F8A | buildStartMatchPacketS2C113 @ server/src/handlers/room-handler.ts:38 | — |
| S2C_114 | 房間名稱更新 [server-manual] | 清單, §7.1 | CChattingStage:0x4B3509 ; CPrepareStage:0x4D56AA ; CExchangeStage:0x559947 | server/src/admin/room-control.ts:274, server/src/handlers/lobby-handler.ts:275, server/src/handlers/room-handler.ts:475 | — |
| S2C_115 | 聊天房座位／姿勢更新 [server-manual] | 清單, §7.1 | CChattingStage:0x4B17D9 ; CPrepareStage:0x4D2190 ; CGameStage:0x4EA184 ; CExchangeStage:0x557A68 | server/src/handlers/lobby-handler.ts:284, server/src/handlers/room-handler.ts:966, server/src/handlers/room-handler.ts:981 | — |
| S2C_116 | HostAfkWarning [server-builder-name] | 清單, §7.1 | CChattingStage:0x4B359C ; CPrepareStage:0x4D573D ; CShopStageNew:0x538951 ; CExchangeStage:0x5599DA | buildHostAfkWarningPacketS2C116 @ server/src/models/types.ts:1200 | — |
| S2C_117 | 聊天室房主離開（可能依階段變化） [server-manual] | 清單, §7.1 | CChattingStage:0x4B3B1F ; CPrepareStage:0x4D620D | server/src/models/world-state.ts:830 | — |
| S2C_118 | LadderWait [server-builder-name] | 清單, §7.1 | CPrepareStage:0x4D62E7 | buildLadderWaitPacketS2C118 @ server/src/models/types.ts:1211 | — |
| S2C_119 | LadderCancel [server-builder-name] | 清單, §7.1 | CPrepareStage:0x4D639F | buildLadderCancelPacketS2C119 @ server/src/models/types.ts:1216 | — |
| S2C_120 | 怪物擊殺獎勵通知（子類型） [server-manual] | 清單, §7.1 | CChatStage:0x4AA868 | server/src/models/world-state.ts:1218 | — |
| S2C_121 | 席位裝備資料同步 [server-manual] | 清單, §7.1 | CChattingStage:0x4B4780 | server/src/handlers/room-handler.ts:763, server/src/handlers/shop-social-handler.ts:458 | — |
| S2C_122 | 玩家表情 [server-manual] | 清單, §7.1 | CStage:0x4BB3AE | server/src/handlers/game-handler.ts:1181, server/src/handlers/lobby-handler.ts:522 | — |
| S2C_123 | LocalPlayerFlagSync [server-builder-name] | 清單, §7.1 | CStage:0x4B956B | buildLocalPlayerFlagSyncPacketS2C123 @ server/src/models/types.ts:1716 | — |
| S2C_124 | ItemRestrict [server-builder-name] | 清單, §7.1 | CPrepareStage:0x4D645F | buildItemRestrictPacketS2C124 @ server/src/models/types.ts:1221 | — |
| S2C_125 | GameSlotHeartbeat [server-builder-name] | 清單, §7.1 | CGameStage:INLINE@0x4F672F | buildGameSlotHeartbeatPacketS2C125 @ server/src/models/types.ts:2198 | — |
| S2C_126 | 交易狀態（狀態字節＋子碼） [server-manual] | 清單, §7.1 | CExchangeStage:0x55C14B | server/src/handlers/lobby-handler.ts:951, server/src/handlers/room-handler.ts:1149, server/src/handlers/room-handler.ts:1172 | 交易舞台 S->C 126 首位元組＝交換狀態（sub_55C14B 交 sub_558918：2=編輯/3=單報價在/4=雙報價在），其後 sub_559DCC 讀子碼分派；狀態遷移唯一來源＝126 首位元組（cmd case10 內建 state2）；不可推廣到其他階段。 |
| S2C_127 | 交易狀態通知 [server-manual] | 清單, §7.1 | CExchangeStage:0x559DCC | server/src/handlers/room-handler.ts:1059, server/src/handlers/room-handler.ts:1090, server/src/handlers/room-handler.ts:1098 | 交易舞台按狀態子碼處理，準備室等其他階段可能另有不同格式；子碼 14 的金額語意仍有差異。 |
| S2C_128 | 交易中的金幣與物品 [server-manual] | 清單, §7.1 | CExchangeStage:0x5578FF | server/src/handlers/room-handler.ts:1135, server/src/handlers/room-handler.ts:1163, server/src/handlers/room-handler.ts:1192 | — |
| S2C_129 | ExchangeAccessories [server-builder-name] | 清單, §7.1 | CExchangeStage:0x55AA90 | buildExchangeAccessoriesPacketS2C129 @ server/src/models/types.ts:1732 | — |
| S2C_130 | 交易密碼／身分驗證結果 [server-manual] | 清單, §7.1 | CExchangeStage:0x55B611 | server/src/handlers/room-handler.ts:1054 | — |
| S2C_131 | 活動禮物／獲勝通知 [server-manual] | 清單 | — | server/src/handlers/game-handler.ts:154 | — |
| S2C_133 | SessionSlotStats [server-builder-name] | 清單, §7.1 | CSessionStage:0x4B722D | buildSessionSlotStatsPacketS2C133 @ server/src/models/types.ts:1744 | — |
| S2C_134 | SuperRoomFlag [server-builder-name] | 清單, §7.1 | CSessionStage:INLINE@0x4B7DF2 | buildSuperRoomFlagPacketS2C134 @ server/src/models/types.ts:2289 | — |
| S2C_135 | GameInit [server-builder-name] | 清單, §7.1 | CGameStage:0x4F2065 | buildGameInitPacketS2C135 @ server/src/handlers/room-handler.ts:98 | — |
| S2C_136 | StageLoadedReady [server-builder-name] | 清單, §7.1 | CGameStage:0x4EA206 | buildStageLoadedReadyPacketS2C136 @ server/src/models/types.ts:1228 | — |
| S2C_137 | 水球狀態／引爆 [server-manual] | 清單, §7.1 | CGameStage:0x4EC8CB | server/src/handlers/game-handler.ts:316, server/src/handlers/game-handler.ts:331 | CGameStage 逐筆狀態為 0 時才讀 u32；u32＝格網路徑環第4值、讀面僅 ≠-1 有效性判斷（第三十三輪定案）——0/0x0f0f0f0f 均合法標記、值業務＝發送方約定。 |
| S2C_138 | 放置水球 [server-manual] | 清單, §7.1 | CGameStage:0x4EC331 | server/src/handlers/game-handler.ts:275, server/src/handlers/game-handler.ts:416, server/src/models/world-state.ts:2082 | — |
| S2C_139 | 移動／踢水球 [server-manual] | 清單, §7.1 | CGameStage:0x4EC6AE | server/src/handlers/game-handler.ts:208, server/src/handlers/game-handler.ts:345, server/src/handlers/game-handler.ts:1224 | — |
| S2C_140 | 地圖方塊移動 [server-manual] | 清單, §7.1 | CGameStage | server/src/handlers/game-handler.ts:505, server/src/handlers/game-handler.ts:1123 | — |
| S2C_141 | applyFieldItemPickupAndBroadcast [server-builder-name] | 清單, §7.1 | CGameStage | applyFieldItemPickupAndBroadcastS2C141 @ server/src/handlers/game-handler.ts:70 | — |
| S2C_142 | 地圖效果／坐騎事件 [server-manual] | 清單, §7.1 | CGameStage | server/src/handlers/game-handler.ts:125, server/src/handlers/game-handler.ts:546, server/src/handlers/game-handler.ts:1233 | — |
| S2C_144 | 對戰玩家狀態事件 [server-manual] | 清單, §7.1 | CPracticeComponent:0x506182, CGameStage | server/src/handlers/game-handler.ts:135, server/src/handlers/game-handler.ts:625, server/src/handlers/game-handler.ts:636 | — |
| S2C_145 | 飛鏢事件 [server-manual] | 清單, §7.1 | CGameStage | server/src/handlers/game-handler.ts:835, server/src/handlers/game-handler.ts:1065, server/src/handlers/game-handler.ts:1253 | — |
| S2C_146 | 地圖陷阱事件 [server-manual] | 清單, §7.1 | CPracticeComponent:0x505E8C, CGameStage | server/src/handlers/game-handler.ts:1150 | — |
| S2C_148 | 對戰結果 [server-manual] | 清單, §7.1 | CGameStage:VSLOT+344 | server/src/models/world-state.ts:2397 | — |
| S2C_149 | GameComponentScript / RabbitNpcScript [server-builder-name] | 清單, §7.1 | CGameStage | buildGameComponentScriptPacketS2C149 @ server/src/models/types.ts:2215, buildRabbitNpcScriptPacketS2C149 @ server/src/models/types.ts:2303 | 元件 4 的通用 builder 可能只送 [4,id,4]；若物件解析進入兔子分支 4，還會讀 2 個 u16、1 個 u32（兔子/元件分派鏈 sub_4EB0BB→sub_523BE5→CGORabbit::sub_522E6C 已定案）。元件 14 在物件解析後窺讀保存偏移的 u8；動態路徑已溯源（接收梯階＋+52 轉發、第三十一輪），相容性＝A14。 |
| S2C_150 | 關卡同步請求 [server-manual] | 清單, §7.1 | CStageClearComponent:0x50F105 -> 0x50EA21 | server/src/models/world-state.ts:1955 | 已檢視的闖關元件分派 150 後呼叫 50EA21 發 C→S 114，回報逐筆 2 個 u8；伺服器解析已由按逐筆 2 個 u32 修正為 u8 對（與客戶端一致），並非結果面板明細。 |
| S2C_151 | ClusterDrop [server-builder-name] | 清單, §7.1 | CGameStage | buildClusterDropPacketS2C151 @ server/src/models/types.ts:1238 | — |
| S2C_152 | 生存模式擊殺／死亡統計 [server-manual] | 清單, §7.1 | CSurvivalComponent:0x507072 | server/src/models/world-state.ts:1110 | — |
| S2C_153 | ReturnToPrepare [server-builder-name] | 清單, §7.1 | CGameStage:0x4F2D1A | buildReturnToPreparePacketS2C153 @ server/src/models/types.ts:1107 | — |
| S2C_154 | 突死落下障礙物 [server-manual] | 清單, §7.1 | CGameStage | server/src/models/world-state.ts:2236 | — |
| S2C_155 | 兔子模式計數 [server-manual] | 清單, §7.1 | CRabbitCatchComponent:INLINE@0x523C6A | server/src/handlers/game-handler.ts:995, server/src/handlers/room-handler.ts:363, server/src/models/world-state.ts:1158 | — |
| S2C_156 | 重生位置 [server-manual] | 清單, §7.1 | CGameStage | server/src/handlers/game-handler.ts:1285, server/src/handlers/game-handler.ts:1636, server/src/models/world-state.ts:2155 | — |
| S2C_157 | 玩家重生 [server-manual] | 清單, §7.1 | CGameStage | server/src/handlers/game-handler.ts:1290, server/src/handlers/game-handler.ts:1308, server/src/handlers/game-handler.ts:1641 | — |
| S2C_158 | 玩家變幽靈 [server-manual] | 清單, §7.1 | CGameStage | server/src/models/world-state.ts:1653 | — |
| S2C_159 | 生存模式剩餘生命／重生時間 [server-manual] | 清單, §7.1 | CSurvivalComponent:0x50676D | server/src/handlers/game-handler.ts:1646, server/src/models/world-state.ts:1118 | — |
| S2C_160 | 關卡完成／評級 [server-manual] | 清單, §7.1 | CStageClearComponent:0x50EFA6 | server/src/handlers/game-handler.ts:1810, server/src/models/world-state.ts:1229 | — |
| S2C_161 | 關卡玩家獎勵 [server-manual] | 清單, §7.1 | CStageClearComponent:0x50EDF7 | server/src/handlers/game-handler.ts:1817, server/src/models/world-state.ts:1236 | — |
| S2C_164 | KartStandings [server-builder-name] | 清單, §7.1 | CGameStage | buildKartStandingsPacketS2C164 @ server/src/models/types.ts:1127 | — |
| S2C_165 | 取得金幣袋 [server-manual] | 清單, §7.1 | CPrepareStage:0x4D2C53, CGameStage | server/src/handlers/game-handler.ts:1603 | — |
| S2C_166 | StageTransition [server-builder-name] | 清單, §7.1 | CGameStage | buildStageTransitionPacketS2C166 @ server/src/models/types.ts:866 | — |
| S2C_167 | BonusCoinStage [server-builder-name] | 清單, §7.1 | CGameStage | buildBonusCoinStagePacketS2C167 @ server/src/models/types.ts:1267 | — |
| S2C_168 | NextStageTransition [server-builder-name] | 清單, §7.1 | CGameStage | buildNextStageTransitionPacketS2C168 @ server/src/models/types.ts:1287 | — |
| S2C_169 | AirplaneSupplyDrop [server-builder-name] | 清單, §7.1 | CGameStage | buildAirplaneSupplyDropPacketS2C169 @ server/src/models/types.ts:985 | — |
| S2C_170 | 金幣袋狀態 [server-manual] | 清單, §7.1 | CGameStage | server/src/models/world-state.ts:1478 | — |
| S2C_171 | 場地道具投擲／散落 [server-manual] | 清單, §7.1 | CPracticeComponent:0x5060C4, CGameStage | server/src/handlers/game-handler.ts:1466, server/src/handlers/game-handler.ts:1505 | — |
| S2C_173 | FloorRleSync [server-builder-name] | 清單, §7.1 | CGameStage | buildFloorRleSyncPacketS2C173 @ server/src/models/types.ts:1304 | — |
| S2C_174 | MatchTimerSync [server-builder-name] | 清單, §7.1 | CGameStage | buildMatchTimerSyncPacketS2C174 @ server/src/models/types.ts:1324 | — |
| S2C_175 | NetSyncSpawnObject [server-builder-name] | 清單, §7.1 | CNetSyncMan:INLINE@0x57B430 | buildNetSyncSpawnObjectPacketS2C175 @ server/src/models/types.ts:2237 | — |
| S2C_176 | P2P 備援狀態 [server-manual] | 清單, §7.1 | CNetSyncMan:INLINE@0x57B430 | server/src/handlers/game-handler.ts:1988 | — |
| S2C_177 | P2P 延遲 [server-manual] | 清單, §7.1 | CNetSyncMan:INLINE@0x57B430 | server/src/handlers/game-handler.ts:1978 | — |
| S2C_178 | Bula 領地更新 [server-manual] | 清單, §7.1 | CBulaComponent:0x4F88AD | server/src/handlers/game-handler.ts:1695, server/src/handlers/room-handler.ts:375 | — |
| S2C_179 | Bula 模式事件 [server-manual] | 清單, §7.1 | CBulaComponent:0x4F93D6 | server/src/handlers/game-handler.ts:1738, server/src/models/world-state.ts:1072 | — |
| S2C_180 | 地圖物件事件 [server-manual] | 清單, §7.1 | CGameStage | server/src/handlers/game-handler.ts:467 | — |
| S2C_181 | 場地道具／坐騎事件 [server-manual] | 清單, §7.1 | CPracticeComponent:0x50602D, CGameStage | server/src/handlers/game-handler.ts:459, server/src/handlers/game-handler.ts:1534, server/src/handlers/game-handler.ts:1569 | — |
| S2C_182 | 遊戲心跳探測 [server-manual] | 清單, §7.1 | CGameStage | server/src/admin/room-control.ts:55 | — |
| S2C_183 | Timebomb [server-builder-name] | 清單, §7.1 | CPacketFactory_92E710:PTimebombServer | buildTimebombPacketS2C183 @ server/src/models/types.ts:700 | — |
| S2C_184 | 房間管理狀態 [server-manual] | 清單, §7.1 | CChattingStage:0x4B2BF3 ; CPrepareStage:0x4D6E1B, CGameStage | server/src/admin/room-control.ts:44, server/src/admin/room-control.ts:334 | — |
| S2C_185 | UserRestrictNotice [server-builder-name] | 清單, §7.1 | CStage:VSLOT+296(0x4BC508) ; CChattingStage:VSLOT+296(0x4B4041) | buildUserRestrictNoticePacketS2C185 @ server/src/models/types.ts:1335 | — |
| S2C_186 | LocalPlayerPointSync [server-builder-name] | 清單, §7.1 | CStage:0x4B93FD | buildLocalPlayerPointSyncPacketS2C186 @ server/src/models/types.ts:1760 | — |
| S2C_187 | CaptainSlotAssign [server-builder-name] | 清單, §7.1 | CSessionStage:0x4B72A9 | buildCaptainSlotAssignPacketS2C187 @ server/src/models/types.ts:1774 | — |
| S2C_188 | AvatarStorageSync [server-builder-name] | 清單, §7.1 | CStage:0x4B9DAB | buildAvatarStorageSyncPacketS2C188 @ server/src/models/types.ts:1785 | — |
| S2C_189 | fxdynimginfo.ssd 同步 [server-manual] | 清單, §7.1 | SyncInit(0x5A1E40), CStage:0x49E093 | server/src/handlers/auth-handler.ts:367 | — |
| S2C_190 | 網路品質警告／移出 [server-manual] | 清單, §7.1 | CGameStage | server/src/models/world-state.ts:1974 | — |
| S2C_191 | 防作弊警告／移出 [server-manual] | 清單, §7.1 | CChatStage:0x4AD3CA, CGameStage | server/src/models/world-state.ts:1978 | — |
| S2C_193 | fxstock.ini 同步 [server-manual] | 清單, §7.1 | CStage:0x4B95B0 | server/src/handlers/shop-social-handler.ts:332 | — |
| S2C_194 | 商城背包清單 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:175 | — |
| S2C_196 | 穿戴部位同步 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:194 | — |
| S2C_197 | 背包物品同步 [server-manual] | 清單, §7.1 | CStage | server/src/admin/admin-handler.ts:302, server/src/handlers/room-handler.ts:1343, server/src/handlers/shop-social-handler.ts:256 | — |
| S2C_198 | 角色變更 [server-manual] | 清單, §7.1 | CShopStageNew:0x53885C ; CMyRoom_549E03:0x546BE3 | server/src/handlers/room-handler.ts:1021 | — |
| S2C_199 | 商城續期結果 [server-manual] | 清單, §7.1 | CShopStageNew:0x5382EA ; CMyRoom_549E03:0x5493D8 ; CQuestSub_5C279C:0x5BEE4D | server/src/handlers/shop-social-handler.ts:559, server/src/handlers/shop-social-handler.ts:613, server/src/handlers/shop-social-handler.ts:767 | — |
| S2C_200 | stringtable.ini 同步 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:340 | — |
| S2C_201 | BillingBrowser [server-builder-name] | 清單, §7.1 | CShopStageNew:0x58C8EA ; CMyRoom_549E03:0x58C8EA | buildBillingBrowserPacketS2C201 @ server/src/models/types.ts:2532 | — |
| S2C_202 | 道具刪除結果 [server-manual] | 清單, §7.1 | CMyRoom_549E03:0x547038 | server/src/handlers/shop-social-handler.ts:582 | — |
| S2C_203 | 禮物保管箱 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:215 | — |
| S2C_204 | 序號兌換結果 [server-manual] | 清單, §7.1 | CShopStageNew:0x53A6F1 | server/src/handlers/shop-social-handler.ts:515 | — |
| S2C_205 | fxdynmapinfo.ssd 同步 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/auth-handler.ts:410 | — |
| S2C_206 | DynamicQuestCatalog [server-builder-name] | 清單, §7.1 | CStage | buildDynamicQuestCatalogPacketS2C206 @ server/src/models/types.ts:1349 | — |
| S2C_207 | ChannelMacroConfig [server-builder-name] | 清單, §7.1 | CStage | buildChannelMacroConfigPacketS2C207 @ server/src/models/types.ts:1369 | — |
| S2C_210 | packagemap.ini 同步 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:348 | — |
| S2C_211 | DualStockCatalog [server-builder-name] | 清單, §7.1 | CStage | buildDualStockCatalogPacketS2C211 @ server/src/models/types.ts:1820 | — |
| S2C_212 | 道具回售結果 [server-manual] | 清單, §7.1 | CMyRoom_549E03:0x546D3F | server/src/handlers/shop-social-handler.ts:640 | — |
| S2C_213 | ClubChanged [server-builder-name] | 清單, §7.1 | CStage:VSLOT+240 | buildClubChangedPacketS2C213 @ server/src/models/types.ts:1392 | — |
| S2C_214 | 金幣獎勵通知 [server-manual] | 清單, §7.1 | CShopStageNew:0x5396F0 | server/src/handlers/game-handler.ts:1610, server/src/handlers/shop-social-handler.ts:382 | — |
| S2C_215 | PetDeleteSync [server-builder-name] | 清單, §7.1 | CShopStageNew | buildPetDeleteSyncPacketS2C215 @ server/src/models/types.ts:2261 | — |
| S2C_220 | UserPagePaperdoll [server-builder-name] | 清單, §7.1 | CShopSub_5447F0:0x544049 | buildUserPagePaperdollPacketS2C220 @ server/src/models/types.ts:1850 | — |
| S2C_221 | 玩家屬性／外觀 [server-manual] | 清單, §7.1 | CShopSub_54055D:0x53E0E5 | server/src/handlers/shop-social-handler.ts:1882 | — |
| S2C_222 | 個人介紹／簽名 [server-manual] | 清單, §7.1 | CShopSub_54055D:0x53EC90 | server/src/handlers/shop-social-handler.ts:1926, server/src/handlers/shop-social-handler.ts:1947 | — |
| S2C_224 | ShopLoginResult [server-builder-name] | 清單, §7.1 | CMyRoom_549E03:0x5493B7, CStage | sendShopLoginResultS2C224 @ server/src/handlers/shop-social-handler.ts:136 | — |
| S2C_226 | ZzangBadge [server-builder-name] | 清單, §7.1 | CChatStage:0x4A83B3 | buildZzangBadgePacketS2C226 @ server/src/models/types.ts:1064 | — |
| S2C_227 | ZzangChangeError [server-builder-name] | 清單, §7.1 | CChatStage:0x4A7C9F | buildZzangChangeErrorPacketS2C227 @ server/src/models/types.ts:1874 | — |
| S2C_228 | ZzangModeResult [server-builder-name] | 清單, §7.1 | CChatStage:0x4A7DA0 | buildZzangModeResultPacketS2C228to230 @ server/src/models/types.ts:1885 | — |
| S2C_229 | ZzangModeResult [server-builder-name] | 清單, §7.1 | CChatStage:0x4A7F72 | buildZzangModeResultPacketS2C228to230 @ server/src/models/types.ts:1885 | — |
| S2C_230 | ZzangModeResult [server-builder-name] | 清單, §7.1 | CChatStage:0x4A8144 | buildZzangModeResultPacketS2C228to230 @ server/src/models/types.ts:1885 | — |
| S2C_231 | 房間設定同步 [server-manual] | 清單, §7.1 | CPrepareStage:0x4D3FD6 | server/src/handlers/room-handler.ts:480, server/src/handlers/room-handler.ts:998 | — |
| S2C_232 | 現金餘額 [server-manual] | 清單, §7.1 | CStage:VSLOT+248 | server/src/admin/admin-handler.ts:296, server/src/handlers/auth-handler.ts:198, server/src/handlers/auth-handler.ts:565 | — |
| S2C_233 | SchoolZzangResult [server-builder-name] | 清單, §7.1 | CChatStage:0x4A8CBB | buildSchoolZzangResultPacketS2C233 @ server/src/models/types.ts:1900 | — |
| S2C_234 | ZzangRoomUpdate [server-builder-name] | 清單, §7.1 | CChatStage:0x4A84B5 | buildZzangRoomUpdatePacketS2C234 @ server/src/models/types.ts:1080 | — |
| S2C_235 | 紅利／里程點數 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/auth-handler.ts:203, server/src/handlers/auth-handler.ts:570, server/src/handlers/shop-social-handler.ts:230 | — |
| S2C_237 | ShopFlagTable [server-builder-name] | 清單, §7.1 | CStage | buildShopFlagTablePacketS2C237 @ server/src/models/types.ts:1473 | — |
| S2C_238 | 禮物購買結果 [server-manual] | 清單, §7.1 | CShopStageNew:0x537B1C | server/src/handlers/shop-social-handler.ts:692 | — |
| S2C_239 | 公會頻道功能開啟 [server-manual] | 清單, §7.1 | CLobbyStage:0x4C12AD | server/src/handlers/auth-handler.ts:280 | — |
| S2C_240 | BestFriendCards [server-builder-name] | 清單, §7.1 | CStage | buildBestFriendCardsPacketS2C240 @ server/src/models/types.ts:1917 | 舊規格 §7.2 稱情侶狀態；已檢視 4A522B 為計數與逐筆名片解析，伺服器輸出好友名片。 |
| S2C_241 | GradeNotice [server-builder-name] | 清單, §7.1 | CLobbyStage:0x4C5FB4 | buildGradeNoticePacketS2C241 @ server/src/models/types.ts:931 | — |
| S2C_242 | 寄信／建立公會結果 [server-manual] | 清單, §7.1 | 訊息對話框 0x484668:0x4838E8 | server/src/handlers/shop-social-handler.ts:1289, server/src/handlers/shop-social-handler.ts:1317 | 定案：讀點 sub_4838E8（CA 第139087行）階梯＝code 10,11,12,13,14,17——0/1 落階外 no-op 忽略（家族分派 sub_484668、CA 第139759行）；我方 0/1 公會結果＝客戶端靜默忽略面（分歧在案、行為不改）。 |
| S2C_243 | 郵件／公會成員清單 [server-manual] | 清單, §7.1 | 訊息對話框 0x484668:0x484465 | server/src/handlers/shop-social-handler.ts:1322, server/src/handlers/shop-social-handler.ts:1349, server/src/handlers/shop-social-handler.ts:1370 | 訊息對話框子碼 15 的 u8 count 和日期欄位與舊規格的公會/u16 count 描述不同；伺服器也用同子碼輸出公會資料。 |
| S2C_244 | 刪除郵件／加入公會結果 [server-manual] | 清單, §7.1 | 訊息對話框 0x484668:0x47F653 | server/src/handlers/shop-social-handler.ts:1396, server/src/handlers/shop-social-handler.ts:1407, server/src/handlers/shop-social-handler.ts:1472 | 定案：讀點 sub_47F653（sub_484668 家族分派）＝讀 u8（值丟棄）→ sub_47F58F 重新請求列表——值域無關、任何發送方相容；伺服器公會結果用法安全。 |
| S2C_245 | 清空郵件／退出公會結果 [server-manual] | 清單, §7.1 | 訊息對話框 0x484668:0x47F66A | server/src/handlers/shop-social-handler.ts:1438, server/src/handlers/shop-social-handler.ts:1449 | 定案：讀點 sub_47F66A（sub_484668 家族分派）＝讀 u8（值丟棄）→ sub_47F58F 重新請求列表——值域無關、任何發送方相容；伺服器公會結果用法安全。 |
| S2C_246 | 未讀郵件通知 [server-manual] | 清單, §7.1 | CNMSub_5E3AC9:0x5E369D | server/src/handlers/auth-handler.ts:254, server/src/handlers/shop-social-handler.ts:1304 | — |
| S2C_248 | QuestLog [server-builder-name] | 清單, §7.1 | CRankSub_552332:INLINE@0x552332, CStage | sendQuestLogPacketS2C248 @ server/src/handlers/shop-social-handler.ts:82 | — |
| S2C_249 | ColoredNotice [server-builder-name] | 清單, §7.1 | CChatStage:0x4A743C | buildColoredNoticePacketS2C249 @ server/src/models/types.ts:1008 | — |
| S2C_250 | 情侶資料 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:1484 | — |
| S2C_251 | 情侶邀請 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:1513 | — |
| S2C_252 | 情侶建立結果 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:1582, server/src/handlers/shop-social-handler.ts:1590 | — |
| S2C_253 | 情侶狀態／邀請結果 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:1523, server/src/handlers/shop-social-handler.ts:1608, server/src/handlers/shop-social-handler.ts:1645 | — |
| S2C_254 | 解除情侶結果 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:1633 | — |
| S2C_255 | 轉蛋卡片結果 [server-manual] | 清單, §7.1 | CShopStageNew:0x53BBD8 | server/src/handlers/shop-social-handler.ts:787, server/src/handlers/shop-social-handler.ts:799, server/src/handlers/shop-social-handler.ts:834 | — |
| S2C_256 | CouplePartnerCardSync / CouplePartnerCard [server-builder-name] | 清單, §7.1 | CStage | sendCouplePartnerCardSyncS2C256 @ server/src/handlers/shop-social-handler.ts:66, buildCouplePartnerCardPacketS2C256 @ server/src/models/types.ts:896 | — |
| S2C_257 | 轉蛋購買結果 [server-manual] | 清單, §7.1 | CQuestSub_5C279C:0x5C23DB | server/src/handlers/shop-social-handler.ts:1709, server/src/handlers/shop-social-handler.ts:1725, server/src/handlers/shop-social-handler.ts:1761 | — |
| S2C_258 | 任務／轉蛋清單 [server-manual] | 清單, §7.1 | CQuestSub_5C279C:0x5C261E | server/src/handlers/shop-social-handler.ts:1789, server/src/handlers/shop-social-handler.ts:1813 | — |
| S2C_259 | 獎勵領取／轉蛋預覽 [server-manual] | 清單, §7.1 | CQuestSub_5C279C:0x5C0289 | server/src/handlers/shop-social-handler.ts:1837, server/src/handlers/shop-social-handler.ts:1854 | — |
| S2C_260 | StageLocalRefresh [server-builder-name] | 清單, §7.1 | CStage:VSLOT+300(u8) | buildStageLocalRefreshPacketS2C260 @ server/src/models/types.ts:1944 | — |
| S2C_261 | 商城進入結果 [server-manual] | 清單, §7.1 | CChattingStage:0x4B9E08 ; CLobbyStage:0x4C133B ; CPrepareStage:0x4D18EA ; CUserMarketStage:0x57224C | server/src/handlers/auth-handler.ts:983 | — |
| S2C_262 | EquippedSlots [server-builder-name] | 清單, §7.1 | CMyRoom_549E03:0x54466F | buildEquippedSlotsPacketS2C78or262 @ server/src/models/types.ts:1161 | — |
| S2C_263 | 頻道商城模式／快取雜湊 [server-manual] | 清單, §7.1 | CLobbyStage:INLINE@0x4C86A2 | server/src/handlers/auth-handler.ts:224 | — |
| S2C_264 | ChatBonusGaugeNotice [server-builder-name] | 清單, §7.1 | CChatStage:INLINE@0x4B0A63 | buildChatBonusGaugeNoticePacketS2C264 @ server/src/models/types.ts:2271 | — |
| S2C_265 | SecurityEchoChallenge [server-builder-name] | 清單, §7.1 | CStage | buildSecurityEchoChallengePacketS2C265 @ server/src/models/types.ts:1954 | — |
| S2C_266 | 關卡最終完成通知（伺服器） [server-manual] | §7.1 | CStageClearComponent:0x50E705 | server/src/handlers/game-handler.ts:1829 | — |
| S2C_267 | GameIdList [server-builder-name] | 清單, §7.1 | CChatStage:INLINE@0x4B0A63 | buildGameIdListPacketS2C267 @ server/src/models/types.ts:1041 | — |
| S2C_268 | PetInventorySync [server-builder-name] | 清單, §7.1 | CStage | buildPetInventorySyncPacketS2C268 @ server/src/models/types.ts:1970 | — |
| S2C_269 | 進入自由市場 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:1235, server/src/handlers/shop-social-handler.ts:1911 | — |
| S2C_270 | 市場可上架數量 [server-manual] | 清單, §7.1 | CUserMarketStage:0x5725C0 | server/src/handlers/shop-social-handler.ts:955, server/src/handlers/shop-social-handler.ts:1068, server/src/handlers/shop-social-handler.ts:1198 | — |
| S2C_271 | 市場待領金額 [server-manual] | 清單, §7.1 | CUserMarketStage:0x5725A4 | server/src/handlers/shop-social-handler.ts:959, server/src/handlers/shop-social-handler.ts:1095, server/src/handlers/shop-social-handler.ts:1140 | — |
| S2C_272 | 市場商品列表 [server-manual] | 清單, §7.1 | CUserMarketStage:0x57226C | server/src/handlers/shop-social-handler.ts:965, server/src/handlers/shop-social-handler.ts:991 | — |
| S2C_273 | 市場上架結果 [server-manual] | 清單, §7.1 | CUserMarketStage:0x5734F0 | server/src/handlers/shop-social-handler.ts:1062 | — |
| S2C_274 | 市場撤銷上架結果 [server-manual] | 清單, §7.1 | CUserMarketStage:0x5736F5 | server/src/handlers/shop-social-handler.ts:1175 | — |
| S2C_275 | 市場搜尋結果 [server-manual] | 清單, §7.1 | CUserMarketStage:0x57175A | server/src/handlers/shop-social-handler.ts:1006 | — |
| S2C_276 | 市場收益提領結果 [server-manual] | 清單, §7.1 | CUserMarketStage:0x57388F | server/src/handlers/shop-social-handler.ts:1089 | — |
| S2C_277 | 市場購買／背包回復結果 [server-manual] | 清單, §7.1 | CUserMarketStage:0x573991 | server/src/handlers/shop-social-handler.ts:1113, server/src/handlers/shop-social-handler.ts:1181 | — |
| S2C_278 | MarketExpiredNotice [server-builder-name] | 清單, §7.1 | CLobbyStage:0x4C5863 ; CShopStageNew:0x539A17 ; CUserMarketStage:0x539A17 | buildMarketExpiredNoticePacketS2C278 @ server/src/models/types.ts:1024 | — |
| S2C_279 | 市場商品售出通知 [server-manual] | 清單, §7.1 | CLobbyStage:0x4C5AF3 ; CShopStageNew:0x539C8B ; CUserMarketStage:0x539C8B | server/src/handlers/shop-social-handler.ts:1132 | — |
| S2C_280 | 市場商品移除清單 [server-manual] | 清單, §7.1 | CUserMarketStage:0x572277 | server/src/handlers/shop-social-handler.ts:1121, server/src/handlers/shop-social-handler.ts:1189 | — |
| S2C_281 | 地區探測請求 [server-manual] | 清單, §7.1 | CStage | server/src/admin/global-control.ts:137 | — |
| S2C_282 | 市場待結算清單 [server-manual] | 清單, §7.1 | CStage | server/src/handlers/shop-social-handler.ts:1219, server/src/handlers/shop-social-handler.ts:1240 | — |
| S2C_283 | DynamicVmProbe [server-builder-name] | 清單, §7.1 | CStage | buildDynamicVmProbePacketS2C283 @ server/src/models/types.ts:1991 | — |
| S2C_284 | 防作弊探測請求 [server-manual] | 清單, §7.1 | CStage | server/src/admin/global-control.ts:139 | — |
| S2C_286 | ChatChannelGreeting [server-builder-name] | 清單, §7.1 | CChatStage:0x5D9F21 | buildChatChannelGreetingPacketS2C286 @ server/src/models/types.ts:2333 | — |
| S2C_287 | NexonClubModal [server-builder-name] | 清單 | — | buildNexonClubModalPacketS2C287 @ server/src/models/types.ts:2542 | — |
| S2C_288 | 無限道具開關 [server-manual] | 清單, §7.1 | CChatStage:0x4A6D37 | server/src/admin/global-control.ts:93 | — |
| S2C_289 | NexonModuleState [server-builder-name] | 清單, §7.1 | CStage | buildNexonModuleStatePacketS2C289 @ server/src/models/types.ts:2011 | — |

## MTUDP：P2P 內層（`u16 BE`）

| ID | 工作名稱 | 原始碼 |
|---|---|---|
| P2P_00_MovementPackedOrCoordinates | P2P 移動座標（封包支援兩種解析路徑） | server/src/net/udp-server.ts:parseCGameStageUdpMovement |
| P2P_01_MovementFrame | P2P 移動座標幀 | server/src/net/udp-server.ts:parseCGameStageUdpMovement |
| P2P_02_ActionPosition | P2P 動作／座標幀 | server/src/net/udp-server.ts:parseCGameStageUdpMovement |
| P2P_03_PackedMovementHistory | P2P 壓縮移動／路徑歷史 | server/src/net/udp-server.ts:parseCGameStageUdpMovement |
| P2P_04_NetSyncObject | P2P 物件同步／中繼 | server/src/net/udp-server.ts:parseCGameStageUdpMovement |

## MTUDP：伺服器探測（獨立命名空間）

| ID | 工作名稱 | 原始碼 |
|---|---|---|
| UDP_PROBE_02 | 伺服器延遲／登入探測回顯 | server/src/net/udp-server.ts:handleDatagram |
| UDP_PROBE_05 | 伺服器天梯解鎖探測回顯 | server/src/net/udp-server.ts:handleDatagram |
