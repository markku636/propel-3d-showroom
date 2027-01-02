# 技術說明

這是靜態網頁，沒有打包步驟，也沒有自己的伺服器。3D 用 three.js，其他都是這個專案自己寫的。

## 在自己的電腦上看

    python3 -m http.server 8000

再打開 http://localhost:8000 。整個資料夾是靜態檔案，不用安裝或編譯。直接點兩下 `index.html` 不會動，要用上面的方式開。

連線規則和多人比賽規則有自動測試，只要有 Node.js 22 就能跑，不用安裝別的東西：

    node --test --test-force-exit tests/*.test.mjs

## 多人連線怎麼運作

- 網站沒有自己的伺服器。大家的瀏覽器用 WebRTC 直接連到房主的瀏覽器，再由它把每個人的位置轉給其他人。沒有開房間時，不會載入連線程式，也不會連到任何配對服務。
- 找到彼此靠兩種免費的公開服務：PeerJS 的配對伺服器（`0.peerjs.com`）看得到房號和網路位址，Google 和 Cloudflare 的 STUN 伺服器看得到網路位址。它們都看不到騎乘資料。
- 同房的人看得到你的名字、車款和塗裝、騎士造型、位置和車速，訓練台版還有功率和踏頻（可以在房間裡關掉），技術上也看得到你的網路位址。連結只傳給認識的人。
- 沒有中繼伺服器，所以有些公司、學校或行動網路之間會連不上，這時換個網路或手機熱點再試。配對伺服器是別人免費提供的，它停擺時不能開新房間、加入或換房主，已經連上的人可以繼續騎。
- 每個人的位置由自己的瀏覽器決定。收到的資料會檢查格式、範圍和速度，但這是給朋友玩的，沒有防作弊。

## 檔案

- `index.html`：頁面版面和文字
- `viewer.js`：3D 畫面、客製步驟和價格小計
- `paint.js`：色卡、版型和塗裝紋理
- `load.js`：展示間的下載，會回報進度，斷線會自己再試一次
- `game/i18n.js`、`game/en.js`：中文和英文。程式裡直接寫中文，包在 `tr` 裡，例如 ``tr`第 ${n} 圈` `` 或 `tr('開始比賽')`，中文本身就是 `en.js` 的鍵，`{0}`、`{1}` 是帶進來的值。`index.html` 裡的中文不用包，開頁時會整頁換掉。加新的句子時，在 `en.js` 補上同一句的英文就好，漏了 `tests/i18n.test.mjs` 會指出是哪一句。要存起來或傳給別人的文字用 `later` 標記，保持中文，顯示時再翻。用哪種語言由 `index.html` 最上面的一小段決定
- `game/wait.js`：遊戲裡所有「正在準備」的文字和進度，還有先請顯示晶片把畫面準備好的步驟，讓第一次畫出來時不會停住。檔案大小寫在這兩個檔案的 `SIZE`，改了模型要一起改，`tests/loading.test.mjs` 會檢查
- `game/name.js`：遊戲的名字。改名時先改這裡，`tests/name.test.mjs` 會指出還有哪些頁面和文件要跟著改
- `game/brand/`：海豹標誌、分頁和桌面圖示、分享連結時的預覽圖。海豹來自作者自己的部落格標誌
- `game/kind.js`：一般版和訓練台版的名稱、上次的選擇，以及選賽道畫面那一行要說什麼。房間和連結裡存的字還是 `play` 和 `watt`
- `game/lesson.js`：第一場的邊騎邊教，和倒數時的按鍵列
- `game/finish.js`：遊戲的塗裝代碼和官網車色的代號。每種塗裝都是一段短文字，例如 `pro-3g-BK003-BU003-GY001` 是 Propel Advanced Pro、TYPE 3、亮光、主色、第二個顏色、商標顏色
- `game/dare.js`：把一次騎乘壓成連結裡的短文字，再還原成影子
- `game/podium.js`：比完賽的頒獎台
- `game/hazards.js`、`game/street.js`：路上的小石頭、香蕉和過馬路的路人。前者只管規則，位置和時間由比賽的亂數種子決定，所以同一個房間和同一天的每日挑戰都一樣；後者負責畫。路人模型 `game/walkers.json` 由 `rider-src/walkers.mjs` 用公式算出來，`npm i meshoptimizer` 後執行 `node rider-src/walkers.mjs`
- `game/trucks.js`：對向開過來的小貨車，只是風景。什麼時候出現不看比賽的亂數種子，不會影響比賽，也不會傳給房間裡的朋友
- `game/card.js`：成績圖的版面、尺寸和分享
- `game/qr.js`：把邀請連結畫成 QR 碼
- `game/turn.js`：騎到一半轉手機時的停住和倒數
- `game/tilt.js`：傾斜轉向的計算、授權和開關
- `game/kits.js`：角色和造型的清單和代碼，例如 `r1220310100`（整套）、`r29e7104730110100`（自己搭配）或 `r300000000010000001`（海豹、新的安全帽和表面），每個字代表一項選擇。舊版頁面看不懂 `r3`，所以房間裡會同時送最接近的舊代碼（`kit`）和新代碼（`suit`）
- `game/wardrobe.js`：選車畫面的「角色和造型」面板，也是第一次打開時的選角色畫面
- `game/seal.js`、`game/seal.json`：海豹的動作和模型。模型由 `rider-src/seal.mjs` 用公式算出來，`npm i meshoptimizer` 後執行 `node rider-src/seal.mjs`。有人選海豹時才下載
- `game/helmets.json`：後來加的三款安全帽，由 `rider-src/helmets.mjs` 算出來，選到或要看清單時才下載。重做這兩個檔案後，要改 `game/wait.js` 的 `SIZE`
- `rider-src/preview/seal.html`：只看海豹和安全帽的預覽頁
- `game/derail.js`：後變速器的樣子。選了別款才下載，原廠的那顆從車子的模型裡找出來，換顏色或收起來
- `game/parts.js`：零件清單、每個零件的遊戲數值、換算成比賽用的數字，還有「換輪組和零件」面板。零件的差別都是和那台車的原廠零件比，所以全部用原廠時等於沒有這個檔案
- `game/hats.js`：路線章送的三頂帽子，形狀用算的，掛在海豹頭上（`game/seal.js`）
- `game/stamps.js`：路線章的圖、哪些路線騎完了，還有進步紀錄最上面那一區
- `game/goals.js`：金銀銅的目標時間、每日挑戰選哪條賽道、每週達標，還有陪騎的速度
- `game/human.js`：騎士的車衣圖案、配件和動作
- `game/rider.json`：騎士和裝備的 3D 模型，由 `rider-src/` 的程式算出來，沒有用掃描或別人的素材。重新產生：`npm i meshoptimizer` 後執行 `node rider-src/pack.mjs`
- `game/bikes/*.bin`：遊戲用的三台車模型。每台車一個檔，選到才下載。`light-*` 是一進來先看到的輕量版，也是比賽用的，`fine-*` 是選車畫面近看用的細緻版。三台共用的零件在 `*-all.bin`，兩台 Propel 共用的車架在 `*-propel.bin`，`rivals.bin` 是對手的車
- `game/mesh.js`：解開上面這些檔案，每個點、法線和標記都和壓縮前一模一樣。解壓縮在背景做，不會卡住畫面
- `bike-src/`：壓縮前的模型 `light.json` 和 `fine.json`。改過模型後執行 `node bike-src/pack.mjs`，會重新產生 `game/bikes/`，並先確認解開後一樣才寫檔。改了 `game/bikes/` 要一起換掉 `riders.js` 和 `index.html` 裡 `.bin?v=` 後面的數字
- `game/trainer.js`：藍牙裝置的搜尋、分類、重新連接、讀數和阻力控制
- `game/ride.js`：前方坡度圖、騎乘紀錄、統計和 TCX 檔
- `game/plan.js`、`game/coach.js`：訓練課表的內容和計時、選課表的畫面和騎乘中的提示
- `game/progress.js`：每次騎乘的簡短紀錄、每週統計和「進步紀錄」畫面
- `game/shop.js`：選車畫面的塗裝選單和「自己配色」
- `game/looks.js`：官網車色的畫法，一款一段，顯示時只執行正在用的那一款
- `game/patterns.js`：火焰、點陣和等高線三種圖案的外形座標，選到那一款才下載
- `game/paint.js`：官網車色清單，還有遊戲裡車架上色的程式。TCR 的上管是斜的，所以 TYPE 2 和 TYPE 3 換色的位置另外對過
- `bike.json`：3D 模型
- `logos.json`：商標檔。GIANT 字樣和車頭標誌來自捷安特官網，PROPEL 來自捷安特台灣官網 2026 車款單張的向量字樣，形狀都沒有改。遊戲的 `game/logos.json` 另外有 CADEX 字樣，取自 [CADEX 輪組官方手冊](https://static.giant-bicycles.com/Manuals/CADEX/CADEX_Wheelsystems_Manual_CH.pdf) 封面的向量字樣，由 `game/rimmark.js` 沿著輪框彎好，貼在前後輪兩側。每一款輪組放什麼、放在哪裡寫在那個檔案的 `LOOKS` 和 `plan`，尺寸是從產品照量的
- `scenes.js`：山路、海邊和夜景的地面、草木、護欄和光線
- `scene-*.json`：各場景的遠景和地面材質，由 `scenes-src/` 的程式畫出來，沒有用照片或別人的素材，都是虛構的地點
- `far-*.json`：大螢幕用的高解析度遠景，同樣由 `scenes-src/` 的程式畫出來
- `hd.js`、`hd-mesh.json`：高精細版的程式和模型
- `hd-a.json`、`hd-b.json`、`hd-c.json`（電腦）和 `hd-s-*.json`（手機）：高精細版的貼圖，由 `hd-src/` 的程式算出來，沒有用照片或別人的素材
- `game/track.js`：九條賽道的路線、坡度和爬坡路段。`game/world.js` 把路和周圍畫出來，長途只畫看得到的範圍，遠處用比較粗的地形。`game/sky.js` 是照真實路線做的賽道：光線、地形和用算式畫的天空
- `game/net.js`：多人房間、連線和資料檢查。`game/vendor/peerjs.min.js` 是 PeerJS 1.5.5，MIT 授權，見 `game/vendor/LICENSE.txt`
- `game/lobby.js`：公開房間清單的前端。清單服務沒有設定或沒有回應時，畫面上不會出現清單，其他功能照常
- `rooms/`：公開房間清單的後端，見 `rooms/README.md`
- `tests/`：兩種語言的文字、載入的檔案和模型、塗裝代碼、騎士造型、感測器、零件、目標和每日挑戰、訓練課表、進步紀錄、長途賽道、多人連線和比賽規則的自動測試
- `vendor/`：three.js 和 meshoptimizer 的解碼器，MIT 授權，見 `vendor/LICENSE.txt`

要更新網站，把改好的檔案推到 `main`，GitHub Pages 會自動更新。
