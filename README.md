# Propel 3D 展示間

可以在瀏覽器裡旋轉、縮放和客製的公路車 3D 雛形，有 Advanced SL 和 Advanced Pro 兩個等級。

這是設計討論用的雛形，不是捷安特官方網站，也不能下單。車架比例照官網公開的 M 號尺寸，外型細節有些是看圖片估的。整車價和塗裝加價是 2026 年 12 月 25 日和 26 日在捷安特台灣官網看到的金額。零件價差用 2026 年 12 月 28 日網路上查到的單買價估算，有台灣官方建議售價、國外官方售價換算和店家售價三種，頁面上逐項標明，不是捷安特的客製換件加價。

GIANT 和相關商標屬於其權利人。

## 在自己的電腦上看

    python3 -m http.server 8000

再打開 http://localhost:8000 。整個資料夾是靜態檔案，不用安裝或編譯。

## 檔案

- `index.html`、`viewer.js`、`paint.js`：頁面和操作
- `bike.json`：3D 模型
- `logos.json`：商標檔
- `vendor/`：three.js 和 meshoptimizer 的解碼器，MIT 授權，見 `vendor/LICENSE.txt`
