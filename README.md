# Propel 3D 展示間

可以在瀏覽器裡旋轉、縮放和客製的公路車 3D 雛形。

線上看：https://markku636.github.io/propel-3d-showroom/

這是設計討論用的雛形，不是捷安特官方網站，也不能下單。GIANT 和相關商標屬於其權利人。

## 能做什麼

- **等級**：Advanced SL（照 2027 Propel Advanced SL 1 Force）和 Advanced Pro（照 2027 Propel Advanced Pro 0-AXS）
- **車架顏色**：3D 畫面正下方有三款官網量產色，在哪一步都能點。原本選的是 Advanced Pro 或自己配的顏色時，會自動換成 Advanced SL 的量產色，畫面上會寫出來
  - 白晝流星（Advanced SL 1 Force）
  - 邁阿密霓彩（Advanced SL 0 RED）
  - 銀／綠（Advanced SL 0 RED）
- **自己配色**：在「塗裝」選 TYPE 1 到 3，再挑車身和商標的顏色
- **零件**：曲柄長度、飛輪、輪組框高、把手寬度、豎桿長度、坐墊，另外可以換把手帶顏色、裝水壺架
- **價格小計**：整車、塗裝和零件價差，可以改成自己的數字，也可以複製整份清單

## 數字從哪裡來

- 車架比例照官網公開的 M 號尺寸，外型細節有些是看圖片估的。
- 整車價和塗裝加價是 2026 年 12 月 25 日到 28 日在捷安特台灣官網看到的金額。
- 零件價差用 2026 年 12 月 28 日網路上查到的單買價估算，有台灣官方建議售價、國外官方售價換算和店家售價三種，頁面上逐項標明。這不是捷安特的客製換件加價。
- 兩款 SL 0 RED 塗裝的顏色和紋理是照官網產品照重做的，不是原廠圖檔。邁阿密霓彩只有一張右側照，左側和正面是推估的。官網沒有單獨標塗裝的價格，所以小計不含塗裝價差。

## 在自己的電腦上看

    python3 -m http.server 8000

再打開 http://localhost:8000 。整個資料夾是靜態檔案，不用安裝或編譯。直接點兩下 `index.html` 不會動，要用上面的方式開。

## 檔案

- `index.html`：頁面版面和文字
- `viewer.js`：3D 畫面、客製步驟和價格小計
- `paint.js`：色卡、版型和塗裝紋理
- `bike.json`：3D 模型
- `logos.json`：商標檔。GIANT 字樣和車頭標誌來自捷安特官網，PROPEL 來自捷安特台灣官網 2026 車款單張的向量字樣，形狀都沒有改。輪框的 CADEX 字樣還沒有官方檔，先空著
- `vendor/`：three.js 和 meshoptimizer 的解碼器，MIT 授權，見 `vendor/LICENSE.txt`

要更新網站，把改好的檔案推到 `main`，GitHub Pages 會自動更新。
