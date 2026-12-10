# 台灣爆爆王 BnB Taiwan v22 伺服器模擬器 (`CA.exe` `CNation=8`)

基於對台灣版 `CA.exe` (Protocol v22, `CNation=8`) 逆向工程與客戶端封包檔 (`Fx.idx/.idd`, `CharTE.idx/.idd`, `EmoTE.idx/.idd`, `*.ssd`) 實作的實驗性伺服器模擬器；協定、相容性和安全性仍有未完成項目。採用 **TypeScript 7 + Bun 1.4.5 + SQLite (`bun:sqlite` WAL)** 架構。

> **安全警告：僅供隔離環境使用。** HTTP GM 控制台及管理 API 預設停用；若以 `BNB_ADMIN_PORT` 啟用，會監聽 `BNB_BIND_HOST`（預設 `0.0.0.0`），沒有身分驗證並允許跨來源存取。任何能連線的人都能使用管理功能。請勿直接暴露於公網；部署前須加上存取控制、TLS 與網路隔離。鎖定觀測：`GET /api/lockouts` 回傳登入失敗／註冊嘗試／交接失敗三張表的追蹤數與目前鎖定中來源位址（僅管理埠可達）。
> 預設相容模式的頻道交接 C→S 6 初次入場現在**要求 S→C 4 簽發的 session key**（完整格式取每項第二個 u32、短格式取每項 value 欄，精確比對、拒 0、不消耗；短格式 value 為公開 UID 時改走同 IP 離場連續性准入——60 秒寬限、跨 IP 或無離場記錄拒，見下段）：結構不符（count 非 1/2、缺字串或 u32、完整格式缺 9 尾）、名字解析不到帳號、key 驗證失敗、停權或 2P UID 重複一律直接斷線，且初次交接不再自動建帳（`BNB_AUTO_REGISTER` 只影響登入分支，且**拒絕以空密碼自動建帳**——不建帳、回無效憑證）。選頻提示與同連線重入仍各自維持原本的局部檢查；真實客戶端相容性未驗證。
> 在預設相容模式中，已檢視客戶端 `0x005D893D` 分別從 S→C 4 的 UID 位置與後續 session-key 位置取值；Server 以完整格式中的 nickname、UID 和第二個 u32 作**選頻提示**，2P 必須兩筆一致才選取該頻道——提示只決定進哪個頻道，入場由上述 key 驗證把關。短格式僅在符合已觀察的結構且所有帳號提示目標一致時採用提示。反編譯定案：短格式的 u32 取自 UID 欄（`5D92A8`＝offset95 公開 UID、404689＝S→C 4 第4 u32 對位）——伺服器對該欄的 uid 聲明改以**同 IP 離場連續性**准入（60 秒寬限、跨 IP 或無離場記錄一律拒絕），session key 路徑與其拒絕面不變；真實客戶端整鏈相容性仍待實機。模擬器及部分 E2E 使用完整格式的 uid+key 欄位次序，其餘舊測試仍使用舊模擬形狀。
> token 現使用密碼學隨機數產生非零 32 位值，精確比對拒絕零；選頻只更新由該登入連線核發、或經 C→S 6 交接驗證的頻道連線（記錄 `channelSessionId` 標記、登入重簽即失效）所屬的記錄，不再悄悄替換已傳出的 key。C→S 6 初次交接現在強制此比對（見上），但 **verify 本身不消耗、不過期**；初次交接的驗證失敗另有 per-IP 鎖定（同來源60 秒內失敗10 次即鎖60 秒、成功入場清零，常數 `HANDOFF_*` 於 `world-state.ts`，嚴格模式失敗同樣計數；失敗表以1024 個來源位址為上限，超限先清過期項、仍滿則 fail-open 清空鎖定狀態）；登入（opcode2/11/33）失敗**同受 per-IP 鎖定**（同規格10 次/60 秒→鎖60 秒、成功清零，常數 `LOGIN_*` 與交接預算分開、鎖定期在 scrypt 之前直接回失敗）；選頻提示不匹配只退回預設頻道，不影響已通過的入場；短格式與被截斷的完整格式可能無法區分，結構不符一律斷線；記錄不屬於該選頻連線（既非核發連線亦無交接標記，例如 stale 連線）時選頻仍回成功但不更新目標。
> C→S 10 依客戶端證據分兩種語意：空負載與字串負載（世界名，線格式 `[u16 len][bytes]`）是**世界／頻道清單請求**，回 S→C 10 頻道清單＋S→C 12 人數——客戶端 S→C 4 處理器 `sub_563721`/`sub_5654E8` 成功分支逐世界名發 `[10, str]`、`sub_567400` 發空負載，規格第六章三個呼叫點全為 `[str]/[]`，選服階段讀 S→C 12（`0x0056AB92`）且自身零建包；只有 4-byte 小端索引 `≤0xFFFF` 走選頻 → S→C 7 導向（字串首元組落在 u32 byte2 → 值 ≥0x200000，不可能誤判為小索引；不足 4 bytes 一律清單）。見 `tests/opcode10-list-request.test.ts`。
> `C->S 118` sub_op 2/4 已定案並修正誤判：全 decomp 恰4 個建構（subOp1 `0x004EA34D` 放彈、2 `sub_4EA457` NPC／戰鬥腳本地圖事件→trap＋`S->C 181`、3 `0x004EA4E1` 引信、4 `sub_4EA3CD` `CGOSealBomb`→`S->C 180`），**無滑行建構**——水球滑行僅 `C->S 123`／`C->S 108`（既有實作不變）。伺服器舊分支曾把「第三位元組＝現存 bombUid」當滑行：bombUid（1,2,3…）與 tile 座標低位撞擊，真實 NPC 事件會瞬移水球並誤廣播 `S->C 139`；現 sub_op 2/4 一律走 181/180，
> `C->S 146` sub_op 5 語意定案：u32 `*(this+5)`＝傳遞目標／新持有者**席位（0..7）**，非舊規格所稱「剩餘毫秒」——`sub_50B6D7` 以 `n7=0..7` 迴寫 `this+5`、`sub_5099A2` 要求 `n7<=7` 才按席位查實體（與持有者 `this+4` 同鏈），建包於已選目標脫離 `sub_50A46F`（狀態∈{2,3}＋64×28 範圍框）時觸發；wire u32＝BE。`passTimebomb` 既有席位解讀不變（150ms 防彈跳、目標須存活），行為零變更，e2e Step C 覆蓋。見規格 `:943`。
> `C->S 114` 闖關元件清單解析已對齊客戶端：`sub_50EA21`（`0x0050EA21`）wire＝`[u16 p1, u16 p2, u16 cnt, cnt × [u8 colX, u8 rowY]]`——每筆是通過空格資格測試（`sub_4E10A1`：無阻擋、無格實體、格容器為空）的**網格座標對**，雙層迴圈掃描（步長 `15*row+col`／`630*row+42*col` → 外層 col、內層 row）、上限195＝13×15 全格、`sub_4E13BB` 洗牌。舊解析按 u32×2 讀每筆：真實2-byte 對永遠湊不滿8、或把四對黏成一個假物件（u32 解密套在逐 byte 加密的資料上）——現改為逐對 u8 解析、上限195；快照僅觀測用（生產零結算讀取），S→C149 廣播不變，行為面僅快照內容修正。見規格 `:935`。
> **【本批修正】`C->S 4` 註冊入口補閘與限速**：僅 login-role 連線可達（`CNewUserDlg` `0x00496901` 登入階段建構，同 2/11/33 家族——channel/shop/game 連線一律忽略、無 `S->C 6`、不建帳）；並加獨立 per-IP 嘗試預算（`registerAttemptsByIp`，數值同 `LOGIN_*`＝10 次/60 秒→鎖 60 秒、fail-open1024 同制）——**每一次註冊嘗試都計數、成功不清零**（獨立表：登入成功清 `loginFailuresByIp` 不影響本表，堵掉「有效帳號循環清零刷帳」繞過）；鎖定在 scrypt/DB 之前回 `S->C 6 [u8 2]`。覆蓋：`login-rate-limit`（預算/分離/鎖前無 DB/角色閘）＋`cross-role`（channel 送 4 忽略）。
回歸測試 pin「uid 撞擊 → 仍181、水球不動、零139」（`tests/server-e2e.test.ts`）。規格 `:924`（定案）、`:342-343`（受困/救援/死亡改歸 `C->S 113`）、`:709`（索引列）與目錄 sub-op 表同步；受困語意舊稱「118 狀態→S→C140/141/142」不成立（S→C 140/141/142＝推箱/拾取/坐騎；C→S 140 則是 Bula 結算請求）。
> 預設相容模式的 C→S 6 初次交接先做結構檢查（每個經 1–2 限制後處理的帳號需非空字串及至少一個 u32，完整格式需恰 9 位 PE 尾），再解析帳號（nick 優先、loginId 次之）並驗證 session key；任一步失敗直接斷線，**不查庫、不自動建帳**，因此舊的「同一交易建帳＋回滾」路徑已不再由 C→S 6 觸發（`resolveChannelHandoffAccounts` 僅存留給資料庫層測試）。停權（status4）於 C→S 6 重入、C→S 2 登入與 C→S 31 多帳號補掛三路均拒絕（第四十六輪實核）；「已在線連線的即時踢除」無生產呼叫（setBanUntil 零 caller），停權於下次驗證生效。
> 預設相容模式的 C→S 6 同連線重入目前只接受頻道連線處於選頻階段、沒有房間且所有原帳號仍由該連線索引，並要求帳號數量及順序不變；不符時忽略封包。重入不重驗 token（沿用同連線已認證狀態）。啟用 `BNB_STRICT_PE_CRC` 時，已檢查到的錯誤 PE 欄位會在入場前拒絕（完整格式必帶 PE 尾）；短格式沒有這些欄位仍可通過結構與 key 檢查，此設定不是安全防線。
> **實驗性 C→S 6 嚴格模式**：設定 `BNB_STRICT_CHANNEL_HANDOFF=true`（預設 `false`）後，初次交接只接受頻道連線上精確的 `0x005D893D` 完整格式，要求 1P／2P 的 nickname、UID、key、帳號順序及目標一致且屬於同一筆 S→C 4 核發批次；帳號必須存在且未停權。key 在核發後 120 秒到期，成功時整批一次性消耗，失敗不部分消耗，也不從交接自動建帳。這會拒絕短格式、忽略同連線重入；成功後即使大廳送包失敗也不回復 key，需重新登入。真實客戶端相容性未驗證。
> 交接被要求斷線時，伺服器會停止派送同一 TCP 資料區塊中後續已解碼封包；這修正了拒絕後仍處理管線封包的問題，不代表其他封包已完成安全審核。
> 商城 C→S 38 現在 fail-closed：封包內字串與 u32（已檢視為 S→C 4 存於位置 95 的公開 UID，不是秘密）一律不作身分證據，連線若無已附加帳號就直接忽略，不再依 nickname／loginId 附加帳號。此前任何 TCP 角色（登入閘道、頻道、獨立商城埠）都能只憑名稱附加任意既有帳號並操作其資產，繞過 C→S 6 與實驗性嚴格交接。商城入場現在只接受同一連線已由 C→S 6 附加的帳號（遊戲內 C→S 316/318 直通隧道）；獨立 `:3850` 商城埠沒有可驗證的交接流程，直連入場因此停用，待客戶端確有回傳秘密 token 的證據才可能恢復。商城／自由市場的階段生命週期封包（`C→S 269/316/317/319/321/324/325/328`）同樣要求已附加帳號，未附加帳號的連線既不能開啟隧道，也不能偽造 Shop／UserMarket 階段；該 handler 其餘會變更資產的封包原本就有 `primaryAccount` 守衛。無帳號連線的大廳／房間進入鏈也已閘門：`C→S 78/77/76`（回大廳、快速加入、指定房間）連同 `enterChannelLobby`／`joinRoomAndNotify`／`performQuickJoin` 三個中央檢查點、`C→S 261`（啟用＋Shop stage＋隧道）、`C→S 273`（裝備同步的 stage 切換）、`game-handler` 未列 opcode 的 default（只有實際佔位房間者才進入 Game stage），以及唯讀 `C→S 67/69/74/80` 與檢舉 `C→S 105`（匿名 uid 不再為 0）；`tests/cross-role-auth-observations.test.ts` 以未綁定 socket 實測這些封包後 stage 仍為 Login、`channelId`/`roomNo` 保持 0、隧道關閉且無對應回應。見 `tests/shop-handoff-security.test.ts`。
> C→S 2/11/33 現在只在登入角色連線處理，頻道與獨立商城連線一律忽略。客戶端證據：三者的建包與觸發都在登入階段（`CLoginStageChina`、登入對話框、Beanfun 啟動流程），2/11 帶有 `facade+20 == -1` login 路由守衛（`0x005D828F(1, -1, ...)` 結構上解析為 -1，頻道路由為表索引），33 在 `CEKeyClientHandler`（`0x00561394`）於登入階段分派時建構。此前密碼正確者可在頻道連線上以 C→S 2 整批換綁帳號、重設選頻階段並覆寫 `sessionsByUid`。C→S 31 **現在也加了登入角色閘門**：建包器 `sub_5D8494` 帶與 2/11 相同的 `facade+20 == -1` login 路由守衛，且已審 `CA.exe.c` 全 .text 反編譯（26,982 函式、0x401000–0x7A1B60）找不到任何呼叫點、`&` 引用或第二個 31 建構點——此建置中為死碼，真實發送情境不存在，頻道／商城連線一律忽略 31；登入連線上仍受密碼與停權檢查、只能追加至 2 帳。C→S 6 的初次交接現在也只在**頻道連線且階段為登入**時處理（重入分支另有原本的閘門）；四個發送點——`0x004C55BA` 內聯建包、`sub_5D893D` 經 `0x0056C0C8`、`sub_5D8A3F` 經 `0x004B3BF9`/`0x004B7B3E`（`sub_5D8879` 無文字呼叫點）——全都先關閉舊 socket（`sub_5AA9A8`/`sub_5D8157`）、以頻道表重設路由（`sub_5D828F`）、重連成功（`sub_5AC031` → `sub_5D847C` → `sub_5D82E1`）後才在非空 socket 檢查下建包，真實客戶端不會在登入或商城連線上發送 6。自動註冊只影響登入 opcode 2/11/33 的建帳分支；C→S 6 初次交接已不自動建帳。同一 UID 的重複綁定現在由**較新的認證連線接管**（其他存活連線被斷開，全部綁定點 C→S 2/11/31/33 與嚴格／相容 C→S 6 皆經 `bindAccountSession`），同連線重複登入釋放不再持有的索引，並同時移除該 UID 的 UDP 端點（`peersByUid`＋`uidByAddrKey`——後者是 relay 帧寄件者認證的來源，否則換綁後舊位址仍能冒充該 uid），保留規則與 `removeSession` 一致（其他存活連線仍持有該 UID 則不移除）；`removeSession` 的條件式刪除保證被踢連線的清理不會解除新擁有者的綁定。`C→S 31` 追加 2P 帳號時跳過已附加的 uid（同封包重複憑證與跨封包重送都不再產生重複 uid，避免同一玩家佔兩個房間座位）；接管語意（較新認證連線斷開舊連線）由 `tests/cross-role-auth-observations.test.ts`（C→S 31）與 `tests/strict-channel-handoff.test.ts`（嚴格 C→S 6）直接覆蓋。
> 嚴格模式**只限制 C→S 6，不是伺服器安全模式**：其他登入／商城／遊戲及 UDP 路徑仍有已知漏洞；初次交接的 32 位 key 線上猜測已有 per-IP 失敗鎖定（見上），但 verify 不消耗、opcode4 註冊已有 login-role 閘＋獨立 per-IP 嘗試預算（見下），opcode3 存在性查詢已由註冊預算把關（A17）、opcode32/47 純輸入回顯無庫讀；其餘未列入口仍無速率限制、傳輸亦未提供 TLS。不可因此對不可信網路開放。
> C→S 36 原可未登入更新任意帳號密碼；Server 現在一律拒絕該分支，密碼變更功能暫時不可用；客戶端 cmd6009 流程已全定（第三十六輪）、原服驗證面不可考。
> C→S 28 的裝備分支現在要求物品確為本人持有且槽位 ≤12，否則整包忽略（不改裝備、不廣播）；全反編譯僅一個28 建構點（`0x0059B5A2` 圖示／公會標記版本回報，呼叫者 `0x0059D0D4` 於收到版本高於本地時觸發），非公會 id 的版本回報此前會落入裝備分支並清空全部裝備欄（`setEquipState` 先清後寫，外來 id 的 UPDATE 命中0 列）再廣播清空結果；公會徽章分支（`S→C 33`）不變，見 `tests/server-e2e.test.ts` 22.5b/22.5c。
> 帳號密碼以逐帳號隨機 salt 的 scrypt 儲存（`node:crypto` scryptSync，N=8192、r=8、p=1，memory-hard；選它是因 `Bun.password` 的 argon2id 為 Promise，與同步 handler／bun:sqlite 架構不相容）。舊的固定 salt SHA-256 列在下次成功登入時透明升級為新格式；異常格式 fail-closed。傳輸的 `key_str` 只是混淆不是加密，仍請勿使用真實或重複使用的密碼。
> C→S 104 的房間管理命令原先缺少 GM 權限檢查，現一律停用，合法的該路徑管理功能也不可用；其他 GM 命令及 HTTP 管理 API 並未因此獲得授權保護。
> C→S 337 舊處分分支錯把預設為 1 的 VIP 標記當 GM 權限；現一律忽略 337（包括原本已忽略的商城稽核），合法處分功能也不可用。多個會直接發放資產、操作對局或全服廣播的測試聊天指令已停用（聊天指令面含18 自發已由第二十三輪 A16 審計）；遊戲處理與其他廣播封包仍未完成安全審核，不可供不可信玩家使用。
> C→S 114 少於 6 bytes 的負載不再觸發結算；第四十六輪審計＝我方現有 room+match 閘＋新增 `match.finished` 閘（fail-closed、與146 一致）、解析僅寫觀測快照（零結算零狀態變更）；客戶端建包點＝`CStageClearComponent::sub_50F105` 虛擬分派單鏈（直接呼叫點唯一）——其餘解析仍與已檢視客戶端不一致，階段/模式精確條件與149[14] 觸發語意待實機（A14）。C→S 153 忽略不足 3 bytes 的負載，完整負載也只解析、不再觸發結算——結算一律由伺服器權威路徑負責（闖關全滅、淘汰、卡丁車完賽、超時、全滅等），坐席玩家無法再以完整封包強制結束進行中的對局或指定贏家。
> C→S 115/116 的簡化傷害分支現在要求活躍非觀戰席屬於發送 session，且攻擊者存活、未受困，實際位置須與怪物同格或相鄰（40px 網格）；跨圖、死亡或受困後的自席偽造命中會被拒絕。客戶端欄位語意及相容性也未驗證。C→S 117 在 Game 階段暫時忽略，避免把腳本事件當傷害；真正的對戰腳本事件按第三十七輪架構界定維持忽略（發送面 fire-forget、接收面無同步 case、原服不可考），可能影響功能。
> C→S 120 的 0..1 byte 平手同步僅在伺服器時鐘已到期時才結算（與 20Hz 逾時同源，生存模式取最高擊殺隊、否則平手），提前請求不再能強制結束進行中的對局；Bula 模式的 C→S 138/139 僅接受發送者本人活躍席位，觀戰席被拒。領地與 bonus-drop 座標仍由客戶端回報，但伺服器只儲存／回送地圖範圍內的格位、越界格位會丟棄；此邊界過濾沒有驗證合法移動／水柱來源，139 仍可回送活躍玩家任意範圍內的座標，bonus item type 也仍由客戶端宣稱。C→S 140 全滿結算現在也要求活躍對戰席，伺服器以目前 tally 計分，結算訊號仍採 client-paced、20Hz 逾時為後盾。真實客戶端相容性未確認。

> UDP 中繼接受自報 UID，亦會用位址／slot 推測身分；單播目標未驗證房間歸屬。CRC 與 endpoint 索引清理均不是認證，請勿對不可信網路開放。

### UDP framing 現況

- 已檢視 `CA.exe.c` `0x00693100` 對 `[length, ...inner]` 算 CRC；`0x00693D00` 驗完整 frame CRC 為 0，支援同 datagram 多 frame。Server 接受此校驗與舊版 `CRC(inner)`，但目前只解析單一 frame。op 2 的範例為 `[03,00,02,b3]`（客戶端規則）與 `[03,00,02,0e]`（舊格式）；op 5 為 `[03,00,05,a6]` 與 `[03,00,05,1b]`。
- `encodeMtUdpFrame` 預設舊格式，傳 `"client"` 選客戶端規則；內層限 254 bytes。回顯兩種格式僅經模擬測試，不證明登入或天梯實機相容。
- **Endpoint claim 把關（UDP 身分）**：`legacy-bind` 探測照舊回顯公網端點發現回包，但 endpoint 註冊、legacy relay 來源 UID、**內嵌路由對 pair 的 sourceUid（`0x005EC374` 分支）**、raw bind／raw relay、位址＋slot 猜測皆須通過 `world.canClaimUdpUid`（與該 uid 的即時 TCP session 同位址；雙 loopback 僅限測試環境）。未接政策一律 fail-closed；偽來源整包丟棄——不註冊、不解析移動、不轉送到宣稱目的地。
- `BNB_UDP_DATAGRAM_MODE=compat`（預設）保留分流優先序：完整 MTUDP frame（內層若為內嵌路由對 `[u32 src, u32 dst, ...]`——`0x005EC374` relay 分支——拆對、claim 後以原 payload 重編碼轉發，接收端不見 pair）→ 8-byte 舊 relay header 加完整 frame → 舊 raw bind／relay。格式可能重疊：例如長度 6、首 byte 為 5 的毀損 frame，可被當成未驗 CRC 的 raw relay（來源 UID 現受 claim 把關）；舊 header 校驗失敗也可能落入 raw bind（同樣受把關）。**compat 下 CRC 失敗不保證整個 datagram 被丟棄**。
- 設 `BNB_UDP_DATAGRAM_MODE=frame-only` 可讓兩個 UDP 埠只按單一完整 frame 處理，不嘗試舊 header 或 raw 分支；這會停用依賴那些分支的舊模擬功能，實際客戶端影響未驗證。兩種 CRC 仍都接受，某些舊格式資料也可能碰巧是合法 frame，會按 frame 處理；多 frame datagram 仍不支援。此選項只限制分流、**不是安全模式**：claim 把關（`world.canClaimUdpUid`）與分流模式無關、兩模式皆生效，但位址＋slot 推測本身仍是启发式而非驗證。見 `tests/udp-dispatch.test.ts` 與 `tests/udp-claim-auth.test.ts`。
- `0x005EC374` 已檢視分支的 8 bytes 位於 MTUDP 內層；Server 的舊路由卻置於 frame 前，欄位意義、完整呼叫路徑和修法待查。相同地址多 UID 時反向索引採最後登記者，登記者移走不會回復先前 UID；不代表可靠身分綁定。

## Opcode 命名索引

- [逐項目錄](OPCODE_CATALOG.md)：區分 C→S、S→C、P2P UDP 與伺服器 UDP 探測；記錄候選名稱、來源、已知分歧與部分已整理的子 opcode；未列出不表示不存在。
- 機器可讀：`src/protocol/opcode-catalog.json`，或 `GET /api/protocol/catalog`。資料是索引，不是相容性保證。
- 修改規格表、處理器或索引命名後，執行 `python3 tools/generate-opcode-catalog.py`；用 `--check` 確認索引是否需要重建。
- 程式介面：`src/protocol/catalog.ts` 提供 `getCatalogOpcode(namespace, opcode)`、`getCatalogSubcommands(direction, opcode)`、`matchCatalogSubcommands(direction, opcode, selectorId, value)`；先依階段與欄位明確選擇 JSON 中的 `selectorId`，再傳入已解讀的值。`eq`／`gte` 可返回多筆，空結果代表沒有已整理的匹配，不代表子碼不存在；不會自動解讀封包，也不代表已驗證相容性。C→S 119 寬度仍是推定，S→C 149 只描述部分兔子及闖關物件路徑，183 的 u32LE 只依據伺服器 builder。唯讀目錄在執行期亦凍結，索引不得作權限判斷。
- 同一 opcode 可有多個 selector 上下文：例如 S→C 107 練習準備傳入 `practice-slot-low-nibble` 與 `tag & 0x0f`，一般準備／聊天傳入 `normal-chat-slot-low-bit` 與 `tag & 1`；不可把整個 byte 當 selector 值，也不能只靠數值推定階段。
- S→C 149 的 `game-component-type-u16` 是外層元件識別；`rabbit-script-subop` 與 `stage-clear-object-state-byte-peek` 是不同物件路徑中的欄位。查詢命中不證明物件存在或會採用該解析器，不能只用數字 4 推定後續布局。
- HTTP 查詢：`GET /api/protocol/lookup?namespace=C2S&opcode=100`，namespace 為 `C2S`、`S2C`、`UDP_P2P` 或 `UDP_SERVER_PROBE`，opcode 為十進位；回傳條目及該方向已整理的子碼。未知值 404、參數不合法 400；原 `/api/protocol/catalog` 不變。管理 API 無認證，**請勿為查詢功能暴露於公網**。

## 服務通訊埠與架構

| 服務元件 | 預設埠號 | 通訊協定 | 說明 |
| :--- | :--- | :--- | :--- |
| **Login / Gateway Server** | `0.0.0.0:3838` | TCP (`Degree 0 -> 2/3`) | `0x5D86DD` 首包握手 (`min=22, cur=22`)、`C->S 0/282` `.ssd` 同步、`C->S 2/11/31/33` 帳密/註冊與 Beanfun OTP 登入、自動創帳、`C->S 9/10` 頻道清單與分流導向 (`S->C 7`) |
| **Gateway MTUDP** | `0.0.0.0:3839` | UDP (`MTUDPBase`) | 單一 frame 的 op 2/5 探測原樣回顯（實際登入效果未驗證） |
| **Channel / Game Server** | `0.0.0.0:3840` | TCP (`Degree 0 -> 2/3`) | `C->S 6` 進頻道交接（初次入場要求 S→C 4 session key；真實機相容性未驗證）、5 秒防外掛心跳 (`C->S 14 -> S->C 18`)、大廳 (`Stage 11`, 含 `C->S 68 -> S->C 70` 個人檔案與 `C->S 80 -> S->C 85` 房間預覽)、備戰室 (`Stage 12`)、20Hz 權威水球對戰與合作怪物模式 (`Stage 13`, 十字水柱射線、軟磚掉落、死亡噴裝 `C->S 132`、撿錢袋 `C->S 133 -> S->C 165`、怪物波次過關 `S->C 160/161/266`、`S->C 148` 結算)、台版內嵌商城隧道 (`C->S 316/317/318` <-> `S->C 263`)、自由市場、公會、情侶戒指、每日任務 (`C->S 312/313`)、好友與信箱 |
| **Channel MTUDP Relay** | `0.0.0.0:3841` | UDP (`MTUDPBase` + `CUDPPeerManBase`) | op 2/5 回顯、舊格式 8-byte UID 中繼路由、**內嵌 pair 中繼（`0x005EC374` 分支：[self uid, slot uid] 於內層，拆對去前綴轉發）**與推測的移動同步 |
| **Shop / Guild TCP listener** | `0.0.0.0:3850` | TCP (`Degree 0 -> 2/3`) | listener 仍啟動；獨立商城 C→S 38 入場因無可驗證交接而 fail-closed，直連商城不可用；遊戲內 C→S 316/318 隧道為支援路徑 |
| **即時監控與 GM 控制台** | 預設停用；明確設定埠後監聽 `BNB_BIND_HOST` | HTTP | 繁體中文即時監控面板、即時二進位封包監控串流、雙人對戰模擬器 (`POST /api/simulate-match`)、全服公告 (`POST /api/broadcast`)、點數與道具發放 (`POST /api/grant`)、`multisvr.ssd` 線上產生器 (`GET /api/multisvr.ssd`) |

### 程式結構與驗證

- `src/net/udp-framing.ts`：MTUDP 單一 frame 編解碼與舊格式分流；`src/net/udp-server.ts`：UDP 收發、endpoint 與中繼。
- `src/server.ts`：資源初始化、TCP／UDP／HTTP 監聽器及生命週期。
- `src/admin/`：HTTP 管理入口、全域／房間操作與協定查詢；`RoomControlBody` 只是靜態型別，未完整驗證 HTTP 輸入。仍未認證且使用寬鬆 CORS，拆分程式碼不構成安全防護。
- `src/handlers/`：依序處理 C→S 封包；多用途 opcode 的分派順序不可任意調換。
- `src/models/`、`src/db/`、`src/crypto/`、`src/assets/`：狀態、儲存、封包格式與客戶端資產。
- `src/net/frame-constants.ts` 集中模擬器所用的初始序號、步長及加密度；這些是目前協定實作的值，不是可任意改動的部署設定。
- Degree 0/1/2 幀的 16 位長度無法容納超過 65535 bytes 的負載，編碼時會拒絕而非截斷；Degree 3 的既有解碼上限只描述此 Server 的實作。選定 key 0／非零序號的 Degree 0 解碼依 `CA.exe.c` `0x006963B0` 交換 opcode 兩個位元組；其他金鑰模式仍待核對。
- `readSmartStreamContainer` 會拒絕不完整的長度與資料，避免依偽造長度做補零配置；`PacketReader.readRaw` 仍保留舊有不足時補零語意，呼叫者必須先驗證長度。模擬客戶端拒絕將未知欄位結構的 Degree 0 writer 轉成 C→S Degree 2。
- 測試需要工作區既有的 `CA.exe.c`、遊戲資產及 `.ssd`／`.ini` 檔；`multisvr.ssd` 測試使用記憶體中的自製資料，不讀寫本機生成檔。測試通過不代表所有協定路徑已驗證。
- 對戰輸入完整性（`game-handler`，模擬測試覆蓋列出的閘，不代表真機語意）：`C->S 113` 座標/進度寫入受本人席位限制（部分擊殺/救援回報是轉送）；`C->S 115/116` 與短形 `136/137` 僅接受本人活著且未受困的活躍席位，並要求與怪物同格或相鄰；完整 22-byte `136` 是 parse-only 網路遙測。Bula `138/139` 與 `140` 均拒觀戰／非活躍席；`138/139` 的領地及 bonus-drop 座標仍由客戶端回報，但伺服器只接受地圖範圍內的格位、越界項不儲存也不回送。此過濾未驗證合法移動/水柱來源，139 仍可宣稱任意範圍內座標，bonus item type 亦未獨立核驗；`140` 依伺服器 tally 結算。`111/141` 拾取需 drop 存在＋本人席位＋鄰格、型別以掉落記錄為準；`133` 需本人席位＋位於金幣袋鄰格；`125/126/144` 僅本人可重生；`131` 純解析，已檢視的客戶端建構器以 CRT `rand()`/權重表選回報物型，客戶端顯示與伺服器 `rngSeed` 的關係未證；`127/128/153` 純解析或僅伺服器權威結算。
- 角色過濾（`packet-router`）：auth 家族對各角色先行分派（`2/11/33` 僅登入連線、`6` 僅頻道連線，於 `auth-handler` 內把關）；登入連線在 auth 拒絕後僅放行聊天 `20/21`，商店連線僅放行 `SHOP_FAMILY_OPCODES`（與 `shop-social-handler` case 清單由測試同步），其餘 stage handler 一律不可達；頻道連線不受限。

## 遊戲內聊天室指令

下列測試指令因缺少可信的管理權限而停用：`/notice`、`/lucci`、`/cash`、`/item`、`/win`、`/megaphone`、`/loud`、`/map`、`/heal`、`/bonus`、`/returnstage`、`/nextstage`、`/addbot`、`/guildwar`、`/superroom`、`/airplane`、`/ghost`、`/rgbnotice`、`/zzang`、`/clusterdrop`、`/timersync`、`/floorrle`、`/jackpot`。`/ladder` 與 `/laddercancel` 僅在目前連線佔有房主席位時執行；初次交接現已要求 S→C 4 session key，但重入與其他入口並非全部經過該驗證。自發族（僅向自己模擬封包）18 項已由第二十三輪 A16 審計＝全 `session.sendPacket` 自發、零資產面；遊戲處理與其他廣播路徑尚未全面審核，停用上述指令不代表其安全。

## 快速啟動指令

```bash
cd server
npm ci

# 型別、目錄一致性及自動化測試
npm run check

# 如需實際客戶端連線，另行產生本地 multisvr.ssd（非官方原檔）。
# 注意：此指令會覆寫指定路徑，請先確認檔案不存在或已備份。
npm run gen-ssd -- 127.0.0.1 3838 ../multisvr.ssd

# 啟動伺服器
npm start
```

## 環境變數設定

- `BNB_PUBLIC_IP`：對客戶端宣告之伺服器 IPv4（預設 `127.0.0.1`；區域網路或公網架設時請設為客戶端可達的位址，並以實際登入埠產生啟動器讀取的 SSD：`npm run gen-ssd -- <IP> <登入TCP埠> ../multisvr.ssd`，預設登入埠為 `3838`）
- `BNB_GATEWAY_PORT`：登入 TCP 埠（預設 `3838`）
- `BNB_CHANNEL_PORT`：頻道 TCP 埠（預設 `3840`）
- `BNB_GUILD_PORT`：商城/公會 TCP 埠（預設 `3850`）
- `BNB_ADMIN_PORT`：網頁監控與 GM 控制台 HTTP 埠（預設 `-1`，停用；例如設 `8080` 才啟用，仍無認證）
- `BNB_BIND_HOST`：所有 TCP／UDP／HTTP 監聽位址（預設 `0.0.0.0`）；若不需區網存取可設 `127.0.0.1`。
- `BNB_GATEWAY_UDP_PORT`、`BNB_CHANNEL_UDP_PORT`：獨立指定 UDP 埠；未指定時分別為 TCP 埠加 1。TCP 埠 0 時預設 UDP 埠也為 0。
- `BNB_UDP_DATAGRAM_MODE`：`compat`（預設）或 `frame-only`，同時套用 Login／Channel UDP；格式選擇及限制見上方 UDP framing 現況。無效值啟動失敗。
- `BNB_CLIENT_ROOT_DIR`、`BNB_SQLITE_PATH`：客戶端資產目錄與資料庫路徑；SQLite 可設 `:memory:`。
- `BNB_AUTO_REGISTER`、`BNB_STRICT_PE_CRC`：接受 `true`／`false` 或 `1`／`0`，預設分別為 `true`、`false`。 前者只控制登入 opcode 的自動建帳分支（C→S 6 初次交接已不再自動建帳），不禁止獨立的註冊功能，也不驗證 Beanfun token。
- `BNB_STRICT_CHANNEL_HANDOFF`：`true`／`false` 或 `1`／`0`，預設 `false`；僅對 C→S 6 啟用上述實驗性完整格式與一次性批次檢查。`BNB_TRACE_TCP`：`true`／`false` 或 `1`／`0`，預設 `false`；僅在診斷時啟用 TCP 連線／封包 metadata（session ID、role、對端 IP、方向、opcode、長度、關閉時封包計數），不記錄帳號、密碼或封包負載。這是高頻診斷輸出，重現一次後請關閉。
- 監聽埠 `0` 讓系統分配可用埠；`BNB_ADMIN_PORT=-1` 停用 HTTP（預設）。IPv4、埠號及布林值會在啟動時驗證；無效值不再靜默轉換。
- SSD 工具依序採用命令列參數、舊工具相容變數 `BNB_LOGIN_TCP_PORT`、`BNB_GATEWAY_PORT`、預設值；IP 採參數、`BNB_PUBLIC_IP`、預設值。`BNB_MULTISVR_OUTPUT_PATH` 可指定輸出，第三個位置參數優先；輸出會覆寫既有檔案。控制台留空時使用目前設定的公開 IP 與實際綁定的登入埠。

程式建立設定時，明確傳入的 `ServerConfig` 覆寫值優先於環境變數。這些設定不會修復上述認證、管理介面與封包安全問題；`frame-only` 只關閉特定 UDP 格式分支。

## 伺服器生命週期

- 每個 `BnbTwV22Server` 實例只能 `start()` 一次；停止、取消或啟動失敗後，若需重新啟動請建立新實例。重複呼叫 `stop()` 安全。
- 啟動任何監聽服務失敗時會回收已開啟的監聽器、計時器及資料庫，並傳回原始錯誤。啟動尚未完成時呼叫 `stop()` 會取消啟動；呼叫者仍應等待 `start()` 的 Promise 並處理取消錯誤。
- 關機會在關閉資料庫前清理連線和房間，但不因伺服器關機觸發進行中對局的勝負結算；未完成對局不會因關機而產生結果。一般玩家斷線仍維持原本的結算檢查。
- 若個別清理步驟出錯，仍會嘗試關閉其他資源，`stop()` 最後以 `AggregateError` 回報。

## 真機「傳輸中後連線不穩」快速診斷

若客戶端先顯示「傳輸中」，接著回報網路連線不穩，先確認伺服器日誌啟動時列出的 `Advertised` 位址。S→C 7 會把 `BNB_PUBLIC_IP:BNB_CHANNEL_PORT`（預設 `127.0.0.1:3840`）交給客戶端重新連線；`127.0.0.1` 只適用客戶端與伺服器在同一台電腦。若分開執行，請將 `BNB_PUBLIC_IP` 設為客戶端可到達的伺服器 LAN/WAN IPv4、讓 `BNB_BIND_HOST` 綁定可接收外部連線的介面，並開放/轉送 **TCP 3838（登入）與 TCP 3840（頻道）**。登入成功不代表頻道重導向也可達；之後對戰才需要 UDP 3839/3841。獨立商城 TCP 3850 已安全停用，不是登入/頻道連線的必要埠。若啟動器讀取本地 `multisvr.ssd`，也要用同一個可達 IP 重新產生該檔；請勿把管理 HTTP 埠暴露到不可信網路。

暫時追查時，於啟動伺服器的終端設定 `BNB_TRACE_TCP=1` 後重跑登入；追蹤會列出 `OPEN/CLOSE`、角色/session ID、對端 IP、封包方向/opcode/長度及關閉時計數，但**不會記錄封包負載、帳號或密碼**。每個封包都會輸出一行，請只開啟一輪重現，結束後設回 `BNB_TRACE_TCP=0`；分享前遮蔽 IP。若看到登入連線送出 S→C 7、卻沒有 `OPEN role=channel`，優先檢查公告位址與 TCP 3840 防火牆/NAT；若頻道連線已開啟並收到 C→S 6，卻未送 S→C 16，請提供遮蔽對端 IP 的前後日誌（不要貼帳號、密碼或封包負載），才能區分交接驗證拒絕與其他斷線原因。
