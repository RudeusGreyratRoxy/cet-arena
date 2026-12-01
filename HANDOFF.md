# HANDOFF · 进度交接

> 新会话开始前先读本文件；每次任务结束、提交代码前更新「时间轴更新日志」「当前进度」与「待办事项」。

## 时间轴更新日志

> 强制格式（最新在最上）：`[YYYY-MM-DD HH:mm] 版本号 | 核心改动 | 遗留问题`
> 每次任务结束**必须**在此节点顶部新增一行，无需用户提醒。

- [2026-12-01 18:04] `20261201-vip26` | **词库错别字/词性/语义批量修复**。按扫描结论修 36 处：17 个高置信错别字（消像→肖像、密蜂→蜜蜂、办界→边界、装钉→装订、包箱→包厢、遮敝→遮蔽、剌穿→刺穿×2、顶蓬→顶棚、拆苦→诉苦、娇揉→矫揉、帐目→账目、浆湖→浆糊、英磅→英镑、搭挡→搭档、麦杆→麦秆、不象→不像）、5 个词性错误（gratitude→n.、magnificent/naval/stale→a.、reception→n.）、14 处语义/规范用字（映象→映像×3、clothes 被褥→衣物、clothing 被褥→衣服，衣物、咖啡茶→咖啡（饮品）、螯→爪，脚爪、岩，堤→岸，堤、圃→苗床，花圃、区→地带，区域、讽刺→推力、授予义项删除、通用的→可用的、梦幻→视觉，视力、电缆→电线）；`test/mixed.test.js` 新增全库 19 个禁用串扫描 + 5 个词性断言，`scripts/check_words.js` 同步；**19 套全绿**（`mixed` 数据体检全过）；部署 `restarts 36 → 37`、env 11/27 一致、healthz vip26，线上禁用串命中 0 | 两处按去重需要微调文案：clothes 用「衣物」、coffee 用「咖啡（饮品）」、accordance 删除重复的「授予」义项
- [2026-11-30 21:22] `20261201-vip25` | **超长闯关新增「不认识」按钮**。后端 `marathon:answer` 接受 `index: -1`：跳过比对直接判 `correct:false`，错词照常入池、正常推进，ack 仍带 `correctIndex` 供前端标绿；`-1` 之外的负数/越界仍返回「选项无效」。前端只在 `#view-marathon` 的选项下方渲染淡红胶囊按钮（`public/styles.css` 的 `.marathon-unknown-btn`），点击与选错同流程：全部选项置灰、正确项高亮、1.5 秒后自动下一题；提交瞬间同时禁用选项与按钮防连点。测试 `marathon` 59 → **66 项断言**（`-1` 判错、`correctIndex` 仍在、错词池 +1、正常推进、`-2` 仍被拒）；**19 套全绿**；部署 `restarts 35 → 36`、env 11/27 一致、healthz vip25；线上用专属码实测 `-1 → ok/correct=false/correctIndex=true/错词池=1/推进到第 1 题`，探针进度已清理 | 专属码环境变量是「13 字符码,13 字符码」逗号分隔，探针需取第一段
- [2026-11-30 20:58] `20261130-vip24` | **多义词考点拆分（小猿逻辑）+ 词库清洗上线**。`src/wordBank.js` 新增 `meaningCards()`：按词性把释义合并成「知识点卡片」（同词性合并：`utter → a. 完全的，彻底的`；不同词性各自成卡：`overall → a. 全面的` / `n. 工装裤`），出题从卡片池随机抽一张作为正确答案，干扰项只从**其它词**卡片池抽并排除本词全部卡片文本（杜绝多重正确答案）；`question.meanings` 改为合并后的卡片（揭示/复盘不再重复显示同义项）；词库清洗：advisable/respective 词性修正为 a.、sacrifice「南祭」→「祭祀」、voyage「航空字」→「航空」、15 个核心词排序修正（overall/suit/post/mark/plot/seal/spray/elastic/perspective/nurse/witness/profit/brand/button/grave），跳过 level/minimum；新增 `scripts/check_words.js`（`npm run check:words`，只读体检）；`test/e2e|race|solo|mixed` 适配卡片逻辑并新增「选项只能出现本词一张卡」「多义词各卡都会成为考点」断言；**19 套全绿**；部署 `restarts 34 → 35`、env 11/27 一致、healthz vip24，线上实测 3463 张卡片 | 跨词性同文本（如 `vi. 开始`/`vt. 开始`）属正常未去重
- [2026-11-30 13:04] `20261130-vip23` | **后台卡密统计上线**。新增 `src/playStats.js`（`recordEntry` / `recordPlayTime` / 跨天归零，落 `data/play_stats.json`，gitignore）；后端埋点：`room:create`/`room:join` 成功后记 1 次进房，`game:start` 统一写 `startedAt`（竞速在 `startRace` 覆盖、抢答补 `finishedAt`），时长在 `deleteRoom()` 前的 `settlePlayTime()` 结算（防重复），设备哈希固定到 `player.deviceHash` —— 修掉了「最后一人退出时 players 已清空导致时长记不上」的坑；`GET /api/admin/state` 把当日 `todaySessions`/`todayPlayMs` 合并进卡密列表，`vipCodes.describe()` 新增完整 `deviceHash`（仅后台）；admin 表新增两列、毫秒渲染为分钟；测试 **19 套全绿**（`admin` 103 项、新增 `playStats` 42 项）；部署 `restarts 33 → 34`、env 11/27 一致、healthz vip23 | 探针数据已清理
- [2026-11-28 20:36] `20261128-vip22` | **非 VIP 每日免费双人体验上线**。新增 `src/dailyLimits.js`（`checkAndConsume` / `getRemaining` / `dayKey`，本地日期跨天重置、查询不落盘）落 `data/daily_limits.json`（gitignore）；后端 `room:create`/`room:join` 改为「VIP 直接放行不扣次数；非 VIP 按 `deviceHash` 扣每日 2 次」，**参数校验通过后才扣**（昵称非法/房间不存在/房间已满不消耗），成功 ack 带 `isFreeAttempt` + `freeRemaining`，耗尽返回 `FREE_LIMIT_REACHED`；前端移除本地 VIP 拦截，改为 toast 剩余次数 / 弹激活码遮罩；测试：`vip.test` 增至 94 项断言（免费 2 次、第 3 次拒绝、VIP 不扣额度、失败路径不扣），`dailyLimits.test` 28 项，`solo-ui`/`admin`/`marathon` 相应更新，**18 套全绿**；部署 `restarts 32 → 33`、env 长度 11/27 一致、healthz 返回 vip22 | 探针配额已清理
- [2026-11-25 20:01] `20261125-vip21` | 超长闯关改为 **VIP 专属**：后端 `marathon:start` 在 `config.vipRequired` 且 `socket.data.vip !== true` 时返回 `VIP_REQUIRED`，**在创建进度之前拦截**；前端入口卡片跟随 VIP 状态显示锁定态、点击弹激活码遮罩（`openVipModal('marathon')`，激活后自动续跑），并对 `answer` 的 `VIP_REQUIRED` 做兜底（退回首页 + 重新引导激活）；`test/marathon.test.js` 新增 9 项断言（非 VIP 被拒、无题目、无进度文件/记录、激活后可开始），测试链 **17 套全绿**；版本 `vip20 → vip21`；已部署：`restarts 31 → 32`、env 长度 11/27 一致、healthz 返回 vip21，线上非 VIP 探针实测 `VIP_REQUIRED` 且未新增进度 | 线上存在 1 条 18:38（免费期）产生的真实玩家进度（第 1 轮第 5 题、错词 1），该玩家若非 VIP 将无法继续，待确认是否保留
- [2026-11-25 18:13] `20261125-vip20` | **新玩法：超长闯关（marathon）上线**。后端：`src/marathon.js`（进度存储 + 纯函数 `applyAnswer`/`normalizeProgress`）+ `src/app.js` 三个事件 `marathon:start/answer/reset`，按 `deviceHash` 落 `data/marathon_progress.json`（gitignore），只存词 ID 不存答案。前端：首页入口 + `#view-marathon`（轮次/剩余/错词池三项统计、复用题目卡片、答对 0.8s / 答错 1.5s 自动下一题、通关结算、重置二次确认）。测试：`test/marathon.test.js` 50 项断言，测试链 **16 → 17 套全绿**。部署：安全重启 `restarts 30 → 31`、env 长度 11/27 一致、`/healthz` 返回 `20261125-vip20`；线上端到端实测 start/answer/reset 全部通过，且 `git ls-files data/marathon_progress.json` 为 0 | 无
- [2026-11-18 21:16] `20261118-vip19` | 修复房间界面硬编码「200 词」：`roomView()` 新增 `wordCount`（启动时按 level 预统计，CET4=2868，CET6 将来自动生效），`public/app.js` 四处文案改动态拼接并保留「取不到则降级」分支，`index.html` 初始占位去掉数字；`APP_VERSION` 与 `index.html` 三处 `?v=` → `20261118-vip19`（admin 不动，仍 `20261114-vip18`）；16 套全绿；已部署：安全重启 `restarts 29 → 30`、`ADMIN_PASSWORD` len=11 / `VIP_UNLIMITED_CODES` len=27 前后一致、healthz 返回 vip19、端到端建房间实测 `room.wordCount = 2868` | 无
- [2026-11-18 20:30] `20261112-vip18`（版本不变·纯文档） | 待办补登「messages 同毫秒排序 tie-breaker」：记录 `byNewestFirst` 只比 `createdAt`、同毫秒排序未定义，当前由 `test/messages.test.js` 注入可控时钟规避，生产 5 秒冷却下几乎不触发，优先级低；若确定化需同时改 `list()` 与 `listByDevice()` | 无
- [2026-11-17 21:08] `20261112-vip18`（版本不变·纯测试与文档） | 新增 `test/device-token.test.js`（**27 项断言**）并接入 `npm test`，锁住当前设备 Token **明文存储**行为：首次绑定 `boundDevice` 等于传入 token、同设备放行、换设备 `BOUND`、`reset` 后原设备 `REVOKED` 且不影响其他码、`allowRebind` 后新设备可绑且旧设备入 `revokedDevices`、黑名单拦截、`reset()` 返回 `previousDevice`（踢线依赖）与未绑定码不返回；测试链 **15 → 16 套全绿（16/16）**；README 同步（§3 十六套 + 新条目、§6 结构树、§8 验收项）；未改 `src/`、`data/`，未重启 | 设备 Token 哈希化时本套件会成批失败，按新语义改写即可（刻意设计成绊线）
- [2026-11-14 11:41] `20261112-vip18`（版本不变·纯前端补丁） | 修后台留言回复框打字被清空：根因是 30 秒轮询 → `loadMessages()` → `renderMessages()` 把列表 `textContent=''` 重建，回复 `<input>` 被销毁重建、value 回落成已保存回复（通常空）；任何 `renderMessages()` 触发点（标记已处理/删除/切过滤）都会同样清空。修法：模块级 `replyDrafts` 草稿表（输入即存、重建时 `replyDrafts.get(id) ?? (item.reply || '')` 回填、提交成功 `delete` 后刷新），轮询在 `document.activeElement` 为 `.reply-input` 时跳过本轮 `loadMessages()`；`admin.html` 两处 `?v=` → `20261114-vip18`（`APP_VERSION` 未动，admin 不需握手）；`admin-ui.test.js` 新增 3 项草稿回归（已验证撤掉回填即失败），15 套全绿；已部署（纯前端，`git pull` 即生效，**未重启**） | 无
- [2026-11-14 11:20] `20261112-vip18` | **新功能：留言回复**。数据层 `src/messages.js` 记录加 `reply`/`repliedAt`（默认 null，version 仍 1，当前 0 条记录无需迁移）、新增 `reply(id,text)`（≤100 码点，**回复即置 status=handled 并补 handledAt**，额度立即释放）与 `listByDevice(deviceHash)`；后端新增 socket `message:mine`（服务端算 deviceHash，**客户端无法指定他人设备**，只回白名单字段）与 `POST /api/admin/messages/reply`（404=不存在 / 400=空或超长，审计只记长度）；后台 `buildMessageItem` 加回复展示区 + `maxlength=100` 输入行（Enter 可直接发送）；用户端弹窗新增「我的留言」区，打开即拉取；三处渲染全部 `createElement`+`textContent`；`APP_VERSION → vip18`、index 三处 `?v=` 同步、`admin.html → 20261113-vip18`；`messages.test.js` 43 → **67 项断言**，15 套全绿 | 无
- [2026-11-13 17:51] `20261112-vip17`（版本不变·本地凭据收尾） | **凭据迁移闭环**：`.tools/srvkey` 7 个文件迁至 `C:\Users\Yuan\.dsh\srvkey\`（工作区外、非任何 git 仓库），三个脚本内私钥路径已改、`rsh.py` 实测连通（回显 `MIGRATE_OK`）；服务器拉齐 `8d78468 → 54a02af`（纯文档，未重启，restarts 26）；顺带修正 `现为 14 套 → 15 套` | 无
- [2026-11-13 17:43] `20261112-vip17`（版本不变·本地凭据迁移收尾） | 余下三个配套文件 `authorized_line.txt` / `id_ed25519.pub` / `known_hosts` 移入 `C:\Users\Yuan\.dsh\srvkey\`，旧 `.tools\srvkey\` 已空并删除；复核工作区无脚本残留旧路径（三个脚本均用 `AutoAddPolicy`、不读 `known_hosts`，行为不变）；工作区剩余 `srvkey` 字样仅本文件的新位置说明 | 无
- [2026-11-13 17:41] `20261112-vip17`（版本不变·本地凭据迁移，仅文档入库） | 服务器凭据迁出工作区：`rsh.py` / `authtest.py` / `put.py` + 私钥 `id_ed25519` 移至 `C:\Users\Yuan\.dsh\srvkey\`（工作区外、不属于任何 git 仓库），三者内部私钥路径改为 `C:/Users/Yuan/.dsh/srvkey/id_ed25519`（逐字节替换，`rsh.py` 的 UTF-8 BOM 保留，字节 2684 → 2637）；实测 `rsh.py "echo MIGRATE_OK"` 回显 `MIGRATE_OK`（需 `PYTHONPATH=.tools/pylibs` + 全权限）；文档侧原本**没有任何凭据路径记录**，故改为新增运行方式说明而非改路径；未重启服务 | 旧 `.tools\srvkey\` 仍余 `authorized_line.txt` / `id_ed25519.pub`(0B) / `known_hosts` 三个非凭据文件，未 `rmdir`
- [2026-11-13 17:25] `20261112-vip17`（版本不变·仅后端） | **安全项落地：生产环境密码失效保护**。`server.js` 新增 `assertAdminPasswordInProduction()`：`NODE_ENV=production` 且 `ADMIN_PASSWORD` 缺失或 trim 后为空时，用 `fs.writeSync(2, …)` 写清原因再 `process.exit(1)`，绝不静默降级；`src/adminAuth.js` 的密码解析从 `a || b || c` 改为显式判断（「已设置但为空」直接抛错，只有完全未设置才回落本地默认值）；新增 `test/env-guard.test.js`（14 项断言，已验证摘掉守卫即失败）；测试链 14 → 15 套全绿；已部署：`git pull` 到 `44ed2fd` + **显式回注 `ADMIN_PASSWORD`/`VIP_UNLIMITED_CODES`/`NODE_ENV`/`PORT` 重启**（非裸 restart），restarts 25 → 26，线上实测守卫 exit=1、healthz 正常、两个变量长度不变 | 无
- [2026-11-13 17:13] `20261112-vip17`（版本不变·纯文档） | 文档对齐：HANDOFF 正文三节（当前进度 / 线上版本 / 待办事项）改到 vip17 实测现状、与顶部时间轴消除矛盾，补 vip15–vip17 安全闭环摘要与 PM2/卡密实测值；README 修 4 处过期条目（§3 测试套数改 14 套且 `admin-ui` 不重复计数、§7 发音改本地 MP3、声音唤醒清单不再依赖 TTS 能力检测、§9 音频重跑脚本改 `build_audio_edge.py`）；未动代码、未改 `APP_VERSION`/`?v=`、未重启 | 无
- [2026-11-13 17:05] `20261112-vip17`（已上线） | 收尾：把「前端缓存与版本号规约」写进 README（index 用 `APP_VERSION` + 三处 `?v=`；admin 用 `admin.html` 的 `?v=` + 服务端 no-store，不递增 APP_VERSION）；补全「未验证清单」；核对本轮版本 `vip16 → vip17` 已递增、`admin.html` 资源版本号 `vip14 → vip17` 已对齐；工作区干净，4 个 data 运行时文件均被 gitignore | 无
- [2026-11-13 13:50] `20261112-vip17`（待部署） | 修复后台「拉黑 N 台」不显示：`statusOf()` 原先把拉黑数拼在 `revoked` 分支内，`allow-rebind` 把状态改回 `available` 后提示就消失；改为**任何状态**只要 `revokedDeviceCount > 0` 都渲染「· 拉黑 N 台」；新增 `test/admin-ui.test.js`（假 DOM 真跑 `admin.js`：available/used/revoked 三态 + 0 台不显示 + 按钮渲染），已验证「删掉修复该用例立即失败」；测试链 13 → 14 套全绿；`APP_VERSION → vip17` | 待部署
- [2026-11-12 22:45] `20261112-vip16`（待部署） | **解绑重构为封禁机制（补齐换 token 绕过漏洞）**：`reset` 后该码对**所有设备**返回 `REVOKED`（清缓存/换浏览器也无效）；新增 `POST /api/admin/codes/allow-rebind`（封禁→未使用，保留 `revokedDevices` 永久拉黑原设备）；新增 `POST /api/admin/codes/delete`（彻底删除运行时新增的码，种子码 `SEED_PROTECTED`）；踢线修复：设备指纹改在 **Socket.IO 握手 `auth.deviceToken`** + `vip:verify`/`vip:status` 入口统一记录（验证失败也记录）；`describe()` 增加 `revokedDeviceCount`/`deletable`，`stats()` 增 `revoked` 且封禁码不计入可用；后台按状态显示「解绑/封禁」「允许换机」「彻底删除」；`APP_VERSION → vip16`；13 套全绿（vip 80 / admin 96） | 待部署
- [2026-11-12 22:40] `20261112-vip15`（待部署） | **修复解绑后原设备自动复活（白嫖漏洞）**：根因是 `reset()` 删除 state 记录 → 原设备刷新静默重验命中「首次使用」→ 自动重新绑定。改为 **revoked 语义**（保留记录 + `revokedDevices` 永久拉黑原设备，新设备仍可换机激活）；`verify()` 增加 `silent` 模式（刷新/重连重验**绝不允许首次绑定**）；新增 `vip:status` 按 deviceToken 做权威授权判定；`vip:verify` 记录 `socket.data.deviceToken`，后台解绑时向该设备所有在线连接推送 `vip:revoked`（只清 `socket.data.vip`，不断线、不打断对局）；后台确认文案同步；`APP_VERSION → vip15`；新增 20+ 断言（vip 65 / admin 79），13 套全绿 | 待部署
- [2026-11-12 21:47] `20261112-vip14`（待部署） | 修复后台「看不到自定义生成」：实测线上 `/admin` DOM 本已含 `customCodeInput`/`customGenBtn`，属**手机端缓存旧页面**（旧标签/bfcache）；加固为 `Cache-Control: no-store, no-cache, must-revalidate` + `Pragma`/`Expires`，`admin.html` 内 `admin.js/css` 加 `?v=vip14` 并加 no-store meta；同时修正说明文案为「写入 `vip_codes.custom.json`，种子文件只读」；公告时间改为只显示 `YYYY-MM-DD`，并覆盖线上公告正文（去掉末尾「2026年11月12日」）；新增 5 条后台 UI 回归断言（admin 69 项），13 套全绿 | 待部署
- [2026-11-12 21:35] `20261112-vip13`（待部署） | 购买页三档套餐加「有效期：1年」、卡密框下加「⭐ 增值服务：专属定制卡密 +9.9元」；首页 Footer 新增「关于我们」模态（复用留言弹窗样式、`textContent` 防 XSS）；后台新增自定义卡密生成（`POST /api/admin/codes/generate-custom`，6–16 位 `A-Z/0-9/_`，大小写归一，三级查重：内存 codes / state 历史绑定 / 写前双检，审计 `maskCode` 打码）；**架构调整**：批量与自定义生成的码改存 `data/vip_codes.custom.json`（已 gitignore、启动合并），种子 `vip_codes.json` 恢复只读，彻底消除 pull 冲突；`APP_VERSION → vip13`；13 套测试全绿（vip 50 / admin 64） | 待部署
- [2026-11-12 21:04] `20261112-vip12`（待部署） | 新增首页更新公告：`data/announcement.json`（运行时态、已 gitignore）+ `GET /api/announcement`（公开、`no-store`）+ `POST /api/admin/announcement`（`requireAdmin`、≤500 字、审计只记长度不记正文）；首页横幅按 `updatedAt` 去重（localStorage），`textContent` 渲染 + `pre-wrap` 保留换行；后台新增第三个 tab（`switchTab` 改三值枚举 + `dirty` 标记防 30s 轮询覆盖）；`APP_VERSION` → vip12；新增 announcement 测试，13 套全绿；预置首条维护公告 | 待部署，部署时需同时保留 `ADMIN_PASSWORD` 与 `VIP_UNLIMITED_CODES`
- [2026-11-12 20:48] `20261112-vip11`（版本不变） | 公告功能方案设计中：完成只读排查与设计——`data/announcement.json`（运行态、需 gitignore）+ `GET /api/announcement`（公开、no-store）+ `POST /api/admin/announcement`（requireAdmin）+ 首页横幅 + 后台第三个 tab + localStorage 按 `updatedAt` 防重 + 审计只记长度不记正文；未写任何代码、未改配置 | 待老板确认后进入 Phase 2 实现
- [2026-11-12 20:38] `20261112-vip11`（已上线） | 专属码已调整为易记安全组合（`CETWINNER2026` / `WORDMASTER888`，由环境变量 `VIP_UNLIMITED_CODES` 注入），上一组长串（`NEBULAORBIT27` / `QUARTZMEADOW88`）已失效；pm2 安全重启（pid 657327，↺19）并 `pm2 save`；线上实测新码 `kind=unlimited` 且免设备 Token、旧长串带/不带 Token 两路均 `INVALID`、审计日志脱敏为 `CE****26`/`WO****88` | 无
- [2026-11-12 20:22] `20261112-vip11`（已上线） | 专属码已替换为随机长串（两个新码由 PM2 环境变量 `VIP_UNLIMITED_CODES` 注入，`ADMIN_PASSWORD` 同步保留），旧测试码 `TEXTCODE001` 已失效；pm2 安全重启（pid 653262，↺18）并 `pm2 save`；线上实测新码 `kind=unlimited` 且免设备 Token、旧码 `INVALID`、`vip_verify` 审计日志脱敏正常 | 无
- [2026-11-12 19:52] `20261112-vip11`（已上线，专属码止血收尾完成） | 专属码止血改造已部署并完成真机验收：旧码（原两条站长码）已废弃、新码改由环境变量 `VIP_UNLIMITED_CODES` 注入并生效、`vip_verify` 审计日志已脱敏；服务器已同步文档 commit `7ed3ba3`，pm2 当前日志已 flush、历史归档已定向脱敏（明文旧码 0 命中） | 无（新码建议后续换成随机长串，当前为可猜的占位串）
- [2026-11-12 19:23] `20261112-vip11`（版本不变｜**Phase A 本地完成，未部署**） | 专属码止血：`src/vipCodes.js` 支持环境变量 `VIP_UNLIMITED_CODES`（逗号分隔）注入 unlimited 码，JSON 同码优先不覆盖、为空仅 warn 不崩；`data/vip_codes.json` 移除两条 unlimited 种子（仅剩 9 条 once）；`src/app.js` 新增 `maskCode()`，`vip_verify` 审计日志改为首2+****+末2（<6 位全星）；`.gitignore` 补 `.env.production`；solo/trial 测试改用临时 env 码（`TESTBOSS1`） | Phase B 必须在 PM2 注入 `VIP_UNLIMITED_CODES` 再重启，否则线上将**没有任何站长码**（后台密码不受影响）
- [2026-11-12 19:13] `20261112-vip11`（版本不变） | 只读排查专属卡密：两个专属码**不在源码硬编码**，来自 `data/vip_codes.json` 的 `type: "unlimited"`（种子文件入库）；`src/vipCodes.js` 的 `verify()` 在「设备 Token 校验」之前（L133-135）提前放行，故免绑设备；普通码与专属码**共用同一个 `verify()`**，仅由 `normalizeType()`（L74-76）按 type 分流；后台 `reset()`（L217-219）显式拒绝 unlimited、`public/admin.js` 状态渲染为「永久可用」（L168）且只在 `used` 时渲染解绑按钮（L228）→ **无法后台作废**，只能改种子文件 + 重启；另发现 `vip_verify` 审计日志记录了完整尝试码（`src/app.js:1327`，未脱敏） | 建议：专属码改由环境变量下发 + 增加「作废/启用」开关，审计日志对码做掩码
- [2026-11-12 18:05] `20261112-vip11`（已上线） | 上线单人限时闯关（3关*50词池，10题/局，限时10s/7s/5s递减）；免费用户封锁错词本；新增第4关占位；修复前端点击穿透Bug | 无
- [2026-11-12 18:00] `20261112-vip11`（已上线） | 部署 vip11 到腾讯云：`git pull` a261927 + `pm2 restart cet-arena --update-env`（从 /proc 读回并原样回注 `ADMIN_PASSWORD`，环境哈希前后一致）+ `pm2 save`；公网 healthz 返回 vip11，首页资源 `?v=vip11`，线上 `app.js` 已含 `trialPlay` 注册 | 无
- [2026-11-12 17:58] `20261112-vip11` | 修复手机端「点击第 1 关无反应」：`el` 映射漏注册 `trialPlay`，`startTrial` 里 `el.trialPlay.hidden = false` 抛 `TypeError`，且该行在 `setView('trial')` 之前，async 异常被吞 → 界面无任何反应（请求其实已发出）。补 `el.trialPlay`，新增「点击关卡进入答题页」回归用例（摘掉修复即可复现该 TypeError），`APP_VERSION` → vip11 破缓存 | 待部署
- [2026-11-12 17:40] `20261112-vip10` | 阶段 1&2：单人限时闯关（第 1/2/3 关每题 10/7/5 秒，服务端按 deadline 复核超时并判错）+ 错词本改为 VIP 专属（服务端 `solo:start` 加激活闸门）+ 关卡列表第 4 关灰色占位；levels.json 缩为每关 50 词，新增 trial 回归测试 | 线上仍 vip9（未部署）；关卡按 id 顺序（字母序）待人工选题优化
- [2026-11-12 17:32] `20261112-vip10` | 阶段 0：新增 `data/levels.json`（3 关 × 60 词）+ `src/levels.js`（读取/校验/`trialPoolFor`/`listLevels`）；修复断线重连后 VIP 假拦截（每次 connect 静默重验）；`APP_VERSION` 升至 vip10 | 关卡尚未接入对局（阶段 1 处理）
- [2026-11-12 17:31] `20261112-vip9`（版本不变） | README 新增 AI 深度思考与协作规约章节 | 无
- [2026-11-12 17:13] `20261112-vip9`（版本不变） | 线上后台密码已通过环境变量安全轮换，验证可用；确认专属卡密([已废弃-见环境变量])为无限免绑码，无过期机制，泄露无法后台解绑，需注意保密 | HTTP明文传输隐患待域名备案后解决
- [2026-11-12 16:19] `20261112-vip9`（版本不变） | 清理 HANDOFF 中 vip5/vip8 过期表述，修正服务器提交记录 | 无
- [2026-11-12 16:05] `20261112-vip9`（已上线） | 部署到腾讯云 4ad475f + `ADMIN_PASSWORD` 注入重启 + `pm2 save`；线上实测：连发 5 条成功、第 6 条被限流、标记已处理后额度归还、删除后计数下降，测试数据已清理 | 无
- [2026-11-12 16:04] `20261112-vip9` | 留言板限流改为**动态配额**：同一设备同时最多 5 条「未处理」留言，站长标记已处理/删除后额度自动归还；配额校验从「总数」改为「`status !== 'handled'` 计数」；前端弹窗提示与超限文案同步 | 无
- [2026-11-12 15:55] `20261112-vip8`（已上线） | 部署到腾讯云：`git pull` 471e4bd + `ADMIN_PASSWORD` 注入重启 + `pm2 save`；线上音频 2869 个文件、`/audio/abandon.mp3?v=2` 返回 9936B + immutable | 无
- [2026-11-12 15:43] `20261112-vip8` | 音频升级为 edge-tts `en-US-JennyNeural`（24kHz/48kbps，均 9.4KB、全量 26.38MB）；音频 URL 加 `?v=2` 破 immutable 缓存；清房宽限 10s→60s，`deleteRoom` 补 `io.socketsLeave` + 清理 `socketPlayers`/`socket.data` | 已随本次部署上线
- [2026-11-12 ~15:05] `20261112-vip7` | 发音彻底废弃 `speechSynthesis` 改本地 MP3（8kHz/24kbps）；新增「点击唤醒声音」静音 MP3；留言板 + 后台「留言管理」；删除 debug 面板 | 音质发闷，需换高质量 TTS（已在 vip8 解决）
- [2026-11-12 ~14:00] `20261112-vip5` | 卡密绑定主体从 IP 改为设备 Token，堵住校园网 NAT 白嫖；后台卡密表新增「绑定设备」列 | 无
- [2026-11-12 ~12:40] `d6e5c10` | 站长后台 `/admin` 上线：卡密列表、批量生成、解绑重置、密码登录 + 防爆破限流 | 无
- [2026-11-11 ~23:00] `1b60792` | VIP 付费墙三档套餐文案定稿（孤狼独行 / 双人成行 / 宿舍开黑） | 无

> 说明：2026-11-11 及更早的改动为倒推补录，时刻为近似值；从 vip8 起为实时记录。

## 当前进度

- **【出题规则 · 已上线】多义词考点拆分（版本 `20261130-vip24`，2026-11-30）**：
  - **规则**：`meaningCards(entry)` 按词性合并释义成卡片——同词性合并成一张（`utter: a. 完全的，彻底的`），不同词性各自成卡（`overall: a. 全面的` / `n. 工装裤`）；全库 2868 词 → **3463 张卡片**。
  - **出题**：`buildQuestion()` 从该词卡片池随机抽一张作为正确答案；英译中选项只用卡片文本，干扰项从其它词卡片池抽，并排除本词全部卡片文本；中译英/听音仍用单词。
  - **兼容**：`question.meanings` 改为合并后的卡片数组（含 `pos/meaning/frequencyRank`，rank 取该词性最小 rank），前端揭示与复盘照常渲染、不再重复显示同义项；`question.primary` 为本次抽中的卡片。
  - **配套**：新增 `scripts/check_words.js`（`npm run check:words`），只读校验义项数、rank 连续性、同词重复、卡片格式、历史修正与 15 个核心词排序。
  - **注意**：卡片随机 → 同一词在不同局可能考不同词性，这是预期行为；若将来要「按词性权重抽卡」，只需改 `buildQuestion` 里的 `crypto.randomInt(cards.length)`。
- **【运营 · 已上线】后台卡密每日次数与游玩时长（版本 `20261130-vip23`，2026-11-30）**：
  - **统计口径**：`src/playStats.js` 按 `deviceHash` 记 `{ day, sessions, playMs }`，跨天归零（本地日期），落 `data/play_stats.json`（gitignore）。进房（建房/加入）记 1 次；时长在房间销毁前 `settlePlayTime()` 结算一次。
  - **后台展示**：卡密表新增「今日次数」「今日时长」，`/api/admin/state` 合并 `todaySessions` / `todayPlayMs`；未绑定与专属码为 0（显示 `—`）。
  - **隐私边界**：完整 `deviceHash` 只在 `/api/admin/*` 出现；`vip:status`、`room:*` 等玩家侧接口不含，`test/admin.test.js` 有断言守护。
  - **已知限制**：① 专属码（unlimited）不绑设备，无法按卡归属统计，这类卡永远显示 `—`；② 抢答与竞速都以「房间级对局时长」计，中途强退的玩家仍按整局时长计入（因为 `room:leave` 在对局中被拒、房间靠 60s 空房宽限回收）；③ 时长按分钟四舍五入、最少显示 1 分钟，短局会显示「1 分钟」。
- **【拉新 · 已上线】非 VIP 每日免费双人体验（版本 `20261128-vip22`，2026-11-28）**：
  - **规则**：非 VIP 每人每天 2 次进场——房主「创建房间」、玩家「加入房间」各扣 1 次；额度耗尽直接拒绝（`FREE_LIMIT_REACHED`），前端 toast 后端文案并弹激活码遮罩。VIP 放行且不扣次数。
  - **后端**：`src/dailyLimits.js` 按 `deviceHash = sha256(deviceToken)` 记 `{ day, used }`，落 `data/daily_limits.json`（gitignore）。`checkAndConsume()` 用**本地日期**（`getFullYear/getMonth/getDate`，严禁 `toISOString`，避免 UTC+8 凌晨错位）跨天重置；`used >= 2` 返回 `LIMIT` 且不写盘；`getRemaining()` 只读、跨天也不写。接线在 `src/app.js` 的 `consumeEntryQuota()`，于 `room:create`/`room:join` **校验通过后、真正进房前**调用（失败路径不扣次数）；`game:start` 不加拦截。
  - **前端**：`createRoom()`/`joinRoom()` 移除本地 `state.vip.verified` 拦截，统一交由服务端判定；`FREE_LIMIT_REACHED` → toast + `openVipModal()`；成功且 ack 带 `freeRemaining` → toast「本次为免费体验，今日剩余 X 次」。
  - **测试**：`test/dailyLimits.test.js`（28 项）+ `test/vip.test.js` 第 10 节扩到 94 项断言（免费 2 次、第 3 次拒、VIP 不扣、失败不扣），`solo-ui`（付费墙改为后端触发）、`admin`（踢线改用 `marathon:start` 验证）、`marathon`（分支断言数对齐）；**18 套全绿**。
- **【新玩法 · 已上线】超长闯关（marathon，版本 `20261125-vip20` 起，2026-11-25）**：
  - **玩法**：首页「超长闯关」→ `#view-marathon`。首轮把全量词库（2868 词）洗牌成答题队列；答对进入下一题，**答错也进入下一题但该词进错词池**；队列答完时错词池非空 → 洗牌成新一轮，为空 → 通关。
  - **VIP 闸门（2026-11-25 20:00 起）**：该模式为 **VIP 专属**。前端入口卡片跟随 VIP 状态显示「VIP 专属 · 激活后可用」，点击弹激活码遮罩（`openVipModal('marathon')`，激活成功后自动开始）；后端 `marathon:start` 在 `config.vipRequired` 且 `socket.data.vip !== true` 时直接 `VIP_REQUIRED`，**在创建进度之前拦截**（免费用户拿不到题目、也不会在磁盘留下记录）；`marathon:answer` 若返回 `VIP_REQUIRED`（例如刚被解绑），前端退回首页并重新引导激活。
  - **后端**：`src/marathon.js` 管理进度（`getProgress` / `saveProgress` / `reset`，原子写），轮次推进抽成纯函数 `applyAnswer()`（答错入池去重、队列走完切轮/通关），另有 `normalizeProgress()` 处理词库缩水/下标越界自愈。`src/app.js` 新增 `marathon:start` / `marathon:answer` / `marathon:reset`；进度按 `sha256(deviceToken)` 归属，落 `data/marathon_progress.json`（已 gitignore），**只存词 ID 与轮次/下标，不存题目与答案**，`correctIndex` 仅在作答 ack 下发。
  - **前端**：`public/app.js` 新增 marathon 控制组（`openMarathon` / `renderMarathonQuestion` / `answerMarathon` / `finishMarathon` / `resetMarathon` / `restartMarathon`），复用题目卡片与选项样式；答对 0.8s、答错 1.5s 后自动下一题；答错标红并高亮正确项；顶部三项统计（轮次 / 本轮剩余 / 错词池）；重置走 `window.confirm` 二次确认。
  - **版本**：`APP_VERSION → 20261125-vip20`（`src/version.js` 与 `public/app.js` 同值），`index.html` 三处 `?v=` 同步；`admin.html` 未动（仍 `20261114-vip18`）。
  - **测试**：新增 `test/marathon.test.js`（50 项断言），测试链 **16 → 17 套全绿**。
- **【测试基线】设备 Token 明文行为已锁死（2026-11-17，版本不变）**：新增 `test/device-token.test.js`（**27 项断言**，已接入 `npm test`），把当前「`boundDevice` / `revokedDevices` 存原始 token 明文、直接 `===` 比较」的行为固化为回归：首次绑定明文写入、同设备复用、换设备 `BOUND`、`reset` 封禁后原设备 `REVOKED` 且不影响其他码、`allowRebind` 后新设备可绑且旧设备进黑名单、`revokedDevices` 拦截、`reset` 返回 `previousDevice`（在线踢线依赖）与未绑定码不返回。其中**刻意断言 `boundDevice` 不是 64 位 sha256**——将来做设备 Token 哈希化时本套件会成批失败，作为改造信号，避免「改了存储格式却没人发现旧数据全被判 `BOUND`」。测试链 **16 套全绿**。
- **【新功能 · 已上线】留言回复（版本 `20261112-vip18`，2026-11-14）**：
  - **数据层**：`src/messages.js` 记录新增 `reply` / `repliedAt`（默认 `null`，`version` 仍 1；当时 `messages.json` 为 0 条记录，无需迁移）。新增 `reply(id, text)`：`cleanContent` 后按码点 ≤ **100 字**，空回复 `EMPTY_REPLY`、超长 `REPLY_TOO_LONG`、id 不存在 `NOT_FOUND`；写入回复的**同时**把 `status` 置 `handled` 并补 `handledAt`——回复即处理，额度立刻归还。新增 `listByDevice(deviceHash)`（倒序，空哈希返回空数组）。
  - **后端**：socket `message:mine`（payload `{deviceToken}`）由服务端自己算 `sha256(deviceToken)` 再反查，**客户端无法指定他人设备**，只回 `{id, content, reply, repliedAt, createdAt, status}`；`POST /api/admin/messages/reply`（`requireAdmin`）区分 400/404，审计只记 id 与长度、不记正文。原 4 个管理接口未改动。
  - **前端**：后台 `buildMessageItem` 在留言正文下方加回复展示区，并加 `maxlength=100` 输入行 + 「回复」按钮（Enter 可直接发送），全部 `createElement` + `textContent`；用户端 `#contactOverlay` 新增「我的留言」区（`loadMyMessages` / `renderMyMessages`），打开弹窗即拉取，同样只用 `textContent`。
  - **版本**：`APP_VERSION → 20261112-vip18`（`src/version.js` 与 `public/app.js` 同值），`index.html` 三处 `?v=` 同步；`admin.html` 用另一个新值 `20261113-vip18`（admin 不参与 `APP_VERSION`）。
  - **测试**：`test/messages.test.js` 由 43 → **67 项断言**（回复成功/超长/空/不存在、回复后自动已处理、未登录 401、`message:mine` 能查到自己的回复、查不到别的设备、字段白名单、缺 Token 被拒）；全量 **16 套全绿**（该功能上线时为 15 套，后加 device-token 变 16）。
- **【安全加固 · 已上线】生产环境站长密码失效保护（版本仍为 `20261112-vip17`，仅后端、不动前端）**：
  - **问题**：`src/adminAuth.js` 原来写 `options.password || process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD`，`||` 把空串当假值，因此 `ADMIN_PASSWORD=""`（注入失败/变量名写错/漏传值）会**静默降级**成仓库与 README 里都公开的 `boss2026`，且线上无任何告警。属于「失效保护缺失」，不是可用性优化。
  - **修法（方案 A：守卫放单入口，爆炸半径最小）**：
    - `server.js` 新增 `assertAdminPasswordInProduction()`，在 `createArenaServer()` 与 `listen()` 之前执行。仅当 `NODE_ENV === 'production'` 且 `ADMIN_PASSWORD` 为 null 或 trim 后为空时 → 打印明确中文原因 + `process.exit(1)`。用 `fs.writeSync(2, …)` 而不是 `console.error`，避免管道下异步写被 `process.exit` 截断（否则测试与 PM2 日志都看不到失败原因）。
    - `src/adminAuth.js`：抽出 `resolvePassword()` 做显式判断——显式传入 > `ADMIN_PASSWORD` > 本地默认值；**「已设置但为空」抛错**，不再回落默认值；有效值按 trim 后使用。完全未设置时才用 `DEFAULT_PASSWORD`，保证 `npm run dev` 与既有测试不受影响（守卫只写在 `server.js`，测试不经该文件，故 14 套既有测试零改动全绿）。
  - **测试**：新增 `test/env-guard.test.js`（14 项断言，已接入 `npm test`）。子进程 stderr 走**临时文件**而非 `stdio:'pipe'`，规避 DSH 沙箱的命名管道限制。已验证「摘掉守卫即失败」（无守卫时进程不退出，`status=null`）。测试链 **14 → 15 套全绿**。
  - **`APP_VERSION` 未动**（纯后端，不涉及前端缓存）；`?v=` 未动；`ADMIN_PASSWORD` 线上一直存在（长度 11 ≠ 默认值 8 位），本次是补齐失效保护、不是修已被利用的漏洞。
  - **部署**：`git pull` 到 `44ed2fd` → 从 `/proc` 读回 `ADMIN_PASSWORD`/`VIP_UNLIMITED_CODES`/`NODE_ENV`/`PORT` 后**显式回注** `pm2 restart --update-env`（非裸 restart）→ `pm2 save`。restarts 25 → 26，守卫在线上实测 `exit=1` 且服务未受冒烟影响，变量长度前后一致。
- **【当前线上状态】`20261112-vip17` 已上线（2026-11-13 13:47 部署，PM2 在线、restarts 25；17:05 完成文档收尾）**：本轮 vip15 → vip17 三版全部是**激活码安全闭环**，没有新功能。
  - **vip15 · 堵「解绑后原设备自动复活」白嫖漏洞**：根因是 `reset()` 删掉 state 记录 → 原设备刷新时静默重验命中「首次使用」→ 自动重新绑定。改为 **revoked 语义**（保留记录 + `revokedDevices` 永久拉黑原设备，新设备仍可换机激活）；`verify()` 增加 `silent` 模式（刷新/重连**绝不允许首次绑定**）；新增 `vip:status` 按 deviceToken 做权威授权判定；后台解绑时向该设备所有在线连接推送 `vip:revoked`（只清 `socket.data.vip`，不断线、不打断当前对局）。
  - **vip16 · 补齐「换 token 绕过」漏洞**：封禁后该码对**所有设备**返回 `REVOKED`（清缓存/换浏览器也无效）；新增 `POST /api/admin/codes/allow-rebind`（封禁 → 未使用，保留 `revokedDevices` 黑名单）与 `POST /api/admin/codes/delete`（只删运行时新增码，种子码返回 `SEED_PROTECTED`）；设备指纹前移到 Socket.IO 握手 `auth.deviceToken`，保证被拉黑的在线设备也能被精准踢线。
  - **vip17 · 修后台「拉黑 N 台」不显示**：`statusOf()` 原先把拉黑数拼在 `revoked` 分支内，`allow-rebind` 把状态改回 `available` 后提示就消失；改为**任何状态**只要 `revokedDeviceCount > 0` 都渲染；新增 `test/admin-ui.test.js`（available/used/revoked 三态 + 0 台不显示 + 按钮渲染），已验证「删掉修复该用例立即失败」。
  - 测试链 **13 → 14 套全绿**；`APP_VERSION vip16 → vip17`，`admin.html` 资源版本号 `vip14 → vip17` 已对齐；本地与服务器工作区均干净。
- **【音质升级】发音改为微软神经网络语音（版本 `20261112-vip8`，已于 2026-11-12 15:55 随 vip8 上线）**：
  - 老板反馈旧版（Windows SAPI 8kHz/24kbps）"发闷像老式电话"。已换 `edge-tts` + **`en-US-JennyNeural`** 音色。
  - 参数：**24kHz / 48kbps / 单声道 MP3**，平均 **9.4KB**，全量 **26.38MB**（2868 词 + 1 静音，零失败）。
  - 生成脚本：`scripts/build_audio_edge.py`（异步并发 8，约 11.7 分钟跑完）。旧脚本 `build_audio.py` 保留作离线兜底。
  - **关键坑**：`/audio` 是 `immutable` 一年强缓存，换音源必须递增 `app.js` 里的 `AUDIO_VERSION`（当前 `2`），URL 变为 `/audio/<word>.mp3?v=2`，否则老设备一年内不会重新拉取。
  - **环境坑**：`edge-tts` 装在 `.tools/pylibs-tts`，该目录在沙箱下读不出来（DACL 无继承），必须用**全权限**运行生成脚本；`edge_tts.Communicate` 在全权限下可正常导入。
- **【架构变更】发音从 `speechSynthesis` 全面切换为本地 MP3**：
  - 根因：真机 `secureContext=false`（HTTP 环境），多数手机浏览器直接禁用 `speechSynthesis`，导致"点了唤醒也没声音"，且按钮因能力检测被隐藏。
  - 服务端：`/audio` 单独挂 `express.static`，下发 `Cache-Control: public, max-age=31536000, immutable`。
  - 前端：`new Audio('/audio/<word>.mp3?v=2')` 播放，元素缓存上限 60；题目到达即 `preload`，200ms 后播放；唤醒按钮改为播放 `_silent.mp3`（0.5 秒静音），不再依赖任何 TTS 能力检测。
  - **整局预取不可行**：中译英/听音选词的单词就是答案，提前下发等于泄题，只能题目到达后再取。
  - `public/debug-panel.js` 与 `window.__cetDebug` 已彻底删除。
  - 测试：`solo-ui` 的假 TTS 已改为假 `Audio` 并断言播放地址；**当时**全量 11 套通过（现为 16 套）；无头 Chrome 实测"进房间→按钮出现→点击解锁→单词播放成功→控制台 0 报错"。
- **【新功能 1】声音唤醒引导（已随 vip8 于 2026-11-12 15:55 上线）**：准备页/对局页顶部显示「🔊 点击唤醒声音」，点击后在同步手势里播放 0.5 秒静音 MP3；`play()` resolve 即解锁并隐藏按钮，reject 则保留按钮提示重试。
- **【新功能 2】联系站长留言板（vip9 起为动态配额）**：首页右下角悬浮按钮 → 弹窗输入（原生 `maxlength=50` + 实时字数）→ socket `message:create`。服务端按 `device_token` 的 SHA-256 **实时统计「未处理」条数**，同一设备**同时最多 5 条未处理**留言；站长标记已处理或删除后额度自动归还。另加 5 秒冷却防连点，落 `data/messages.json`（已 gitignore）。后台「留言管理」标签页（带待处理红点），按时间倒序，可标记已处理 / 恢复 / 删除。
- **【重要机制变更】卡密绑定主体从「IP」改为「设备 Token」**（已上线，版本 `20261112-vip5`）：
  - 背景：原方案按首个验证 IP 绑定，但大学校园网普遍是 NAT，全校共用一个公网 IP，等于「一人买码、全校白嫖」，是致命业务漏洞。
  - 现在：前端首次打开页面即在 `localStorage` 的 `cetArena.deviceToken.v1` 生成 32 位随机 Token（`crypto.randomUUID()` 优先），每次 `vip:verify` 一并上传；后端把它作为唯一绑定主体，Token 不一致直接拒绝「该卡密已绑定其他设备」。
  - 同一台设备换网络（宿舍 Wi-Fi ↔ 手机热点）**放行**；换设备（哪怕还在同一个校园网、同一个 IP）**拦截**。
  - IP 降为风控参考：记录 `boundIp`（首次）与 `lastIp`（最近），不参与放行判断。
  - 老数据（只有 `boundIp`）可在同 IP 首次带 Token 时平滑迁移；线上当前**没有在用绑定**（`vip_codes.state.json` 仅 2 条已被封禁的历史记录），无迁移包袱。
- 站长专属后台已上线：<http://1.15.152.160:3000/admin>，分「卡密管理」「留言管理」「公告管理」三个标签页（公告管理为 vip12 新增，带待处理红点的只有留言页）。
- 线上站长密码**由 PM2 环境变量 `ADMIN_PASSWORD` 提供**（不是代码里的默认值），已执行 `pm2 save` 持久化。密码明文**不写入仓库**。
- VIP 仿真付费墙已上线：**孤狼独行 ￥19.9（1 码）/ 双人成行 ￥29.9（2 码）/ 宿舍开黑 ￥59.9（6 码）**，点任一购买按钮只提示「支付通道维护中，请联系站长获取激活码」，不接真实支付、无收款码。
- 激活码为**单一类型**：一码绑定一台设备、同设备可复用、并发加锁；`[已废弃-见环境变量]` 为站长码，不限次、不绑设备。验证通过后既能建房也能加入，未验证两者全拦截，房主房间没有免码席位。
- 线上运行 `20261112-vip18`（留言回复 + 设备 Token 版 + 高清神经网络音频 + 声音唤醒 + 留言板动态配额 + 清房防误杀 + **封禁 / 允许换机 / 彻底删除** 的完整卡密生命周期）；vip8 音质升级（`471e4bd`）、vip9 留言动态配额（`4ad475f`）、vip11 限时闯关与专属码环境变量化、vip12–vip17 的首页公告 / 自定义卡密 / 封禁机制、vip18 的留言回复均已上线；**本地与线上版本号一致，无未部署改动**。

## 线上版本

- 服务版本：`20261201-vip26`，`GET /healthz` 实测 `{"ok":true,"rooms":0,"players":0,"words":2868,"version":"20261201-vip26"}`；PM2 进程 online、**restarts 37**、2026-12-01 18:14 因「词库错别字/词性/语义修复」部署重启（此前 36 是 11-30 21:19 的不认识按钮）
- 服务器代码提交：`22c8de2 fix: 修复词库错别字、词性及语义错误并增加体检断言`
- 服务器 HEAD：与本地一致（该提交改 `src/`、`data/`、`public/`、`test/`、`scripts/`、`README`，**必须重启才生效，已显式回注环境变量重启**；只改 README/HANDOFF 的文档提交则 `git pull` 即可，不需要 `pm2 restart`）
- 前端版本号：本地 `20261201-vip26` / 线上 `20261201-vip26`（已同步）；`index.html` 三处 `?v=` 为 `20261201-vip26`，`admin.html` 两处 `?v=` 为 `20261114-vip18`（admin 走 no-store，本轮未动）
- 后台统计：卡密表新增「今日次数」「今日时长」两列。`GET /api/admin/state` 用 `playStats.snapshot()` 按设备哈希合并 `todaySessions` / `todayPlayMs`；`vipCodes.describe()` 新增完整 `deviceHash`（统一 raw sha256 hex），**仅 `/api/admin/*` 返回，玩家侧不暴露**。线上实测：登录后台 → 6 张卡密全部带两字段、2 张已绑定卡密的 `deviceHash` 为 64 位 hex、未绑定卡密统计为 0；生产埋点探针（非 VIP 建房）写入 `sessions=1` 后已清理，`play_stats` 当前 `devices=0`、未被 git 跟踪
- 免费体验：非 VIP 每天 2 次进场（建房/加入各扣 1 次），额度按 `deviceHash` + **本地日期**落 `data/daily_limits.json`（已 gitignore，`git ls-files` 实测 0），跨天自动重置；额度耗尽返回 `FREE_LIMIT_REACHED`，前端弹激活码遮罩。线上探针实测：同一设备连续 3 次建房依次为 `ok/freeRemaining=1`、`ok/freeRemaining=0`、`FREE_LIMIT_REACHED`；VIP 建房不返回免费标记、不消耗额度。探针写入的配额记录已即时清除（当前 `devices=0`）
- 超长闯关：首页新增「超长闯关」入口 → `#view-marathon`，**VIP 专属**（未激活时卡片显示「VIP 专属 · 激活后可用」，点击弹激活码遮罩；服务端 `marathon:start` 返回 `VIP_REQUIRED` 且不落进度）。首轮全量词库洗牌，答错进错词池，队列答完自动切轮，错词池清空即通关；进度按 `deviceHash` 落 `data/marathon_progress.json`（**已 gitignore，实测 `git ls-files` 为 0**），重置需二次确认。线上实测：`marathon:start` 返回 `round=1 / total=2868 / 4 选项 / 不含 correctIndex`，`marathon:answer` 返回 `meanings` 且推进到 `index=1, remaining=2867`，`marathon:reset` 清空成功
- 词库显示：房间界面不再硬编码「200 词」。`roomView()` 按 `room.level` 下发 `wordCount`（启动时预统计，CET4=2868，CET6 建好后自动生效），前端 `shareLevel` 与 `levelHint` 动态拼接，取不到时降级为「当前词库：CET-4 核心」；`index.html` 初始占位也已去掉数字。实测建房间返回 `room.wordCount = 2868`
- 环境变量：重启前后 `ADMIN_PASSWORD` len=11、`VIP_UNLIMITED_CODES` len=27，长度一致
- 地址：<http://1.15.152.160:3000>　后台：<http://1.15.152.160:3000/admin>
- 音频：`public/audio/` 2869 个文件（26.38MB），`/audio/<word>.mp3?v=2` 走 immutable 强缓存
- 留言：`data/messages.json` 线上已有真实留言（约 1321B，2026-11-14 起）；最新状态以 `/admin` →「留言管理」为准
- 卡密状态：种子 `data/vip_codes.json` 的 `codes` **已清空为 `{}`**（原 9 条 `once` 因公开泄露作废并移除，实测 9/9 返回 `INVALID`）+ 环境变量 `VIP_UNLIMITED_CODES` 注入 2 条 `unlimited`（实测均 `OK`）；`data/vip_codes.state.json` 现存 **3 条记录、`revoked` 0 条**（2026-11-18 20:46 经后台「彻底删除」由 4 条减为 3 条；`boundDevice` 仍为明文，A 方案不强制迁移）；运行时自定义码落 `data/vip_codes.custom.json`
- 进程环境：`ADMIN_PASSWORD` 与 `VIP_UNLIMITED_CODES` 均已注入并由 `pm2 save` 持久化（复核：`PID=$(pm2 pid cet-arena)` 后 `tr '\0' '\n' < /proc/$PID/environ | grep -E '^(ADMIN_PASSWORD|VIP_UNLIMITED_CODES)='`，只输出键名、不输出值）

## 待办事项

- 线上已全量同步 vip17，暂无阻塞项；vip15–vip17 的卡密安全闭环已完成并上线。
- 真机待点 6 项见下方「未验证清单」，均不影响线上可用性，属「下次用手机顺手点一下」的范围。
- 观察项：`emptyRoomGraceMs` = 60 秒是否够用（原 10 秒易误杀），若仍有玩家反馈对局中掉线后回不来可再放宽。
- **安全硬伤已闭环（2026-11-13 17:25 上线）**：生产环境缺少 `ADMIN_PASSWORD` 时 `server.js` 直接拒绝启动，不再静默回落到默认占位密码；详见「当前进度 → 安全加固」。
- 轮换密码注意：`--update-env` 会以当前 shell 环境覆盖进程环境，必须同时带上 `VIP_UNLIMITED_CODES`（以及 `NODE_ENV=production`），否则重启后服务会因守卫而**拒绝启动**。安全做法是从 `/proc/<旧 pid>/environ` 读回全部应用变量再回注，别裸敲 `pm2 restart`。
- 轮换密码方式：`ADMIN_PASSWORD='新密码' pm2 restart cet-arena --update-env && pm2 save`（变量名固定，值只存在于服务器）。
- 后续可选：留言按「已处理/待处理」分页、卡密按批次打标签、导出 CSV。
- **低优先级 · 产品侧排序 tie-breaker（2026-11-18 登记）**：`src/messages.js` 的 `byNewestFirst` 只比较 `createdAt`，同毫秒时排序不确定（稳定排序会保留插入序，Linux 上约 70% 落同一毫秒）。当前由测试注入可控时钟规避（`test/messages.test.js` 第 4 节），生产上同一设备有 5 秒冷却、几乎不会触发。若未来要确定化，改为「时间倒序 + 同毫秒按插入序/id 倒序」，需同时改 `list()` 与 `listByDevice()`。
- 重做音频：`PYTHONPATH=<.tools/pylibs-tts> python scripts/build_audio_edge.py --skip-existing`（需全权限 + 联网），换音源记得递增 `AUDIO_VERSION`。

## 未验证清单（截至 2026-11-13 17:05）

**已真机验证（老板确认过）**：

- 错词本 VIP 拦截、限时闯关（倒计时 / 超时判错 / 第 4 关占位）。
- 首页公告横幅、正文、时间显示。
- 后台：解绑 / 封禁、允许换机、vip17 三种状态均显示「拉黑 N 台」。
- 封禁后原设备 A 手动重输同一张码被拒（`REVOKED`），换设备也绑不上。

**仅代码 + 自动化测试通过、尚未收到手机真机点击确认**：

- 「彻底删除」按钮（含删除时踢线、删除后无法再激活、种子码删除被拒）——`admin.test.js` 96 项覆盖。
- 在线踢线的前端表现：服务端日志有 `vip_revoked kicked=1`，但手机上没有确认过红色 toast 与自动降级。
- 自定义卡密生成 UI（vip14 修复后）及「生成后立即激活」。
- 购买页「有效期：1年」与「⭐ 增值服务：专属定制卡密 +9.9元」文案。
- 首页 Footer「关于我们」弹窗。
- 公告时间改为只显示 `YYYY-MM-DD` 的最终效果。

> 这些项都不影响当前线上可用性，属于「下次真机顺手点一下」的清单。

## 环境坑位

- 本地 3000 端口易被旧进程占用，需强杀（`netstat -ano | findstr :3000` → `taskkill /PID xxx /F`）。
- `data/vip_codes.state.json` 不入库（已 gitignore），删掉对应键即可重置某张卡密的绑定；删文件后需重启服务才生效（状态在启动时加载）。
- `data/messages.json` 同样不入库（已 gitignore）。想清空所有留言就删这个文件，但**服务启动时已把内容读进内存**，删完必须重启才能生效。
- **重新生成单词音频**：`edge-tts` 装在 `.tools/pylibs-tts`，该目录在沙箱下**读不出来**（DACL 无继承、缺 DSH 包授权），必须用**全权限**运行；普通沙箱下 `import edge_tts` 会得到命名空间包并报 `no attribute 'Communicate'`。命令：`PYTHONPATH=<...>\.tools\pylibs-tts python scripts/build_audio_edge.py`（并发 8，约 12 分钟）。旧方案 `build_audio.py` 依赖 `lameenc`（`.tools/pylibs-enc`，加载 `.pyd` 也需全权限）。
- **`public/audio/` 要入库**（2869 个文件 / **26.38MB**），提交和 `git pull` 都会明显变慢，属正常。
- **设备 Token 存在浏览器 `localStorage` 的 `cetArena.deviceToken.v1`**：清空浏览器数据、换无痕窗口、换浏览器都会生成新 Token，导致已绑定的码失效（需后台解绑），留言的 20 条额度也会重置。排查时可在 DevTools → Application → Local Storage 里看这个键的值，与后台「绑定设备」列的前 8 位比对。
- 线上部署走 Deploy Key + `ssh.github.com:443`：`cd /opt/cet-arena && git pull && pm2 restart cet-arena`。
- **服务器凭据已迁出工作区（2026-11-13）**：`rsh.py` / `authtest.py` / `put.py` 三个部署脚本与私钥 `id_ed25519` 现在 `C:\Users\Yuan\.dsh\srvkey\`，**位于工作区之外、不在任何 git 仓库管辖内**（向上到 `C:\` 无 `.git`），旧位置 `default-workspace\.tools\` 下的副本已移除，**不要再放回工作区**。三者内部的私钥路径均已改为 `C:/Users/Yuan/.dsh/srvkey/id_ed25519`。
  - 运行方式：`cd C:\Users\Yuan\.dsh\srvkey` 后 `$env:PYTHONPATH='<工作区>\.tools\pylibs'`，再 `<python> rsh.py "<远程命令>"`（`rsh.py` 收第一个参数当远程命令，`--sudo` 前置表示 sudo 执行）。
  - `paramiko`（5.1.0）装在 `.tools/pylibs`，该目录在普通沙箱下直接 `import` 会 `PermissionError: [Errno 13]`（DACL 无继承），**必须用全权限运行**；同理读取 `.dsh\srvkey\` 也在工作区外，需放宽。已实测 `rsh.py "echo MIGRATE_OK"` 返回 `MIGRATE_OK`、`[exit=0]`。
  - 旧目录 `.tools\srvkey\` 已清空并删除：`authorized_line.txt`、`id_ed25519.pub`（0 字节）、`known_hosts` 已同批移入新目录。三者都不参与脚本逻辑（三个脚本均用 `AutoAddPolicy`，不读 `known_hosts`），移走不改变行为。
- **版本号规约**：改 `index/app/wrongbook/styles` 必须升 `APP_VERSION` + `index.html` 三处 `?v=`；改 `admin.js/admin.css` **不用**升 `APP_VERSION`，但要改 `admin.html` 里对应 `?v=`。详见 README §7.1「版本号与缓存规约」。
- `git` 不在系统 PATH 里，直接敲 `git` 会报「无法识别」。需用工作区自带的 portable git：
  ```powershell
  cd C:\Users\Yuan\Documents\deepseek-harness\default-workspace\cet-arena
  & "..\.tools\portablegit\cmd\git.exe" status
  ```
  也可先用 `$env:PATH = "..\.tools\portablegit\cmd;$env:PATH"` 临时注入，之后就能正常用 `git`。
- `node` 也不在系统 PATH 里，要用 DSH 自带的运行时：
  `C:\Users\Yuan\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`（v24.21.0），
  例如 `& $node test/admin.test.js`。`npm` 同理不可直接用。
- **沙箱禁止创建命名管道**，凡是依赖它的操作都会被拦（`Win32 error 5`）：
  - `git push / fetch` 走 ssh 时要 `sh.exe` 建信号管道 → 需放宽沙箱权限重试一次；
  - 无头 Chrome/Edge 的 mojo IPC 也走命名管道 → 截图脚本同样需要放宽权限。
  这不是密钥或权限配置问题，报错里看到 `couldn't create signal pipe` / `platform_channel.cc` 就是这个原因。
