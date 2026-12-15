# 元素碰碰樂 V4.0｜彩虹元素工坊 3D 互動版

以 Python Flask + HTML/CSS/JavaScript + Three.js 製作的 3～4 人同機輪流卡牌遊戲。V1.0～V4.0 四個開發階段均已完成程式實作：包含遊戲規則與 JSON API、程序化 3D 魔法島、四種元素精靈、事件動畫與音效，以及可拖曳/縮放的攝影機控制。

> **執行環境提醒：** Three.js 以 CDN 載入，因此首次開啟 3D 場景需要網路。若 CDN 或 WebGL 不可用，遊戲會顯示提示；Flask 卡牌遊戲介面仍可繼續操作。此開發容器無法連線安裝 Flask，也無法啟動受管理限制的 Chromium 瀏覽器，因此本次未宣稱 Flask/Chrome/Render 實機測試通過，詳見 `PROGRESS.md` 與 `test-results.txt`。

## 功能總覽

### 遊戲規則與介面（V1.0）
- 3～4 位玩家同機輪流遊玩，可自訂名稱。
- 40 張牌：火、水、風、土各 9 張，碰碰炸彈 4 張。
- 每位玩家起手 3 張；起手抽到炸彈會放回牌堆、洗牌後重抽。
- 正常回合抽 1 張、棄 1 張；達成三張相同元素立即獲勝。
- 炸彈事件：炸彈放回牌堆洗牌，其他玩家搶拍桌；第一個按下拍桌按鈕者獲得炸彈人隨機交出的一張元素牌。
- 接收者先棄一張回到 3 張；炸彈人補抽一張回到 3 張；接收者再執行一次正常抽牌、棄牌。接收者完成後，下一位玩家為接收者的下一位。
- 起手、抽牌、棄牌及炸彈補牌後均檢查勝利；補牌遇到炸彈會放回洗牌重抽。
- 牌堆用完時回收棄牌堆；無牌可抽時結束遊戲。

### 3D 魔法工坊（V2.0）
- 程序化漂浮魔法島、岩石島底、雲朵、彩虹拱門及星光粒子。
- 中央圓形魔法桌、金色銅嵌線、魔法核心、元素符文、牌堆及棄牌盤。
- 火、水、風、土四個元素區域，水晶、魔法書、漂浮光球等裝飾。
- 四種元素精靈以程序化幾何模型呈現：火火、水滴、呼呼、石石。
- 3D 場景同步顯示玩家手牌模型、牌堆數量及棄牌狀態。

### 動畫與互動演出（V3.0）
- 元素精靈待機浮動、眨眼風格的眼睛與角色登場造型；操作玩家有發光提示。
- 抽牌/棄牌卡牌飛行、旋轉及粒子回饋。
- 炸彈飛向中央、膨脹、紫色粒子爆發及鏡頭震動。
- 勝利時獎盃出現、角色跳躍慶祝、金色粒子與勝利提示。
- Web Audio 程序化提示音，可開關，不依賴外部音效素材。

### 攝影機與品質改善（V4.0）
- 斜上方桌面視角、全景視角、重置視角。
- 滑鼠拖曳旋轉、滾輪縮放，角度與距離有限制。
- 攝影機平滑跟隨、抽牌事件縮放、炸彈短暫震動、勝利鏡頭推近。
- 暫停/繼續場景動畫、音效開關、響應式版面及低像素比限制。

## 專案結構

```text
element-boom-v4/
├── app.py
├── game/
│   ├── __init__.py
│   └── engine.py
├── templates/
│   └── index.html
├── static/
│   ├── app.js
│   ├── scene3d.js
│   └── style.css
├── tests/
│   ├── test_engine.py
│   └── test_api.py
├── original_files/          # 原始 HTML 與期中報告備份，未修改
├── requirements.txt
├── render.yaml
├── run_windows.bat
├── README.md
├── PROGRESS.md
└── test-results.txt
```

## Windows 本機執行

建議 Python 3.10 以上。下載並解壓縮專案後：

1. 雙擊 `run_windows.bat`，或使用 PowerShell 執行以下命令。
2. 開啟 Chrome 至 `http://127.0.0.1:5000`。

```powershell
cd element-boom-v4
py -m venv .venv
.venv\Scripts\activate
python -m pip install -r requirements.txt
python app.py
```

如 Three.js CDN 不通或瀏覽器不支援 WebGL，3D 區會顯示降級提示；卡牌規則仍由 Flask API 處理。

## 測試

```powershell
python -m unittest discover -s tests -v
```

`tests/test_engine.py` 測試遊戲規則。`tests/test_api.py` 需要先安裝 Flask。當前交付測試結果請以 `test-results.txt` 為準。

## JSON API

- `GET /api/health`：健康檢查。
- `POST /api/new`：建立遊戲，例如 `{"player_count":3,"names":["玩家A","玩家B","玩家C"]}`。
- `GET /api/state/<game_id>`：取得遊戲狀態。
- `POST /api/action/<game_id>`：操作。`action` 支援 `draw`、`discard`、`slap`、`recipient_extra_draw`；棄牌需傳 `card_index`，拍桌需傳 `player_index`。

## Render 部署

專案附 `render.yaml`。也可在 Render 建立 Web Service：

- Build Command：`pip install -r requirements.txt`
- Start Command：`gunicorn app:app`
- Runtime：Python 3

Flask 遊戲狀態目前存在程序記憶體，服務重啟後進行中的遊戲會清除；正式多人線上服務若需跨執行個體或長期保存，應再加入 Redis/資料庫與登入房間管理。現在的「拍桌最快」以第一個送達伺服器的按鈕操作判定，屬於同機輪流遊玩的反應模擬，並非網路多端低延遲競速。

## 規則來源與差異

期中報告記載 40 張牌、四種元素各 9 張、炸彈 4 張；3～4 人；起手每人 3 張；一般回合抽一張、丟一張；報告版本炸彈由最慢拍桌者送牌給炸彈人。早期 Python 草稿則有五種元素（含木）各 8 張，與期中報告牌數不同。

本專案依照後續討論確認的版本：四元素各 9 張加 4 張炸彈；最快拍桌者取得炸彈人的隨機元素牌；接收者先棄牌，炸彈人補牌，接收者再進行一次正常抽牌與棄牌。若要恢復期中報告的最慢拍桌版本，應先確認後再修改 `game/engine.py`，不要混用兩套規則。


### 起手牌限制
每位玩家隨機取得 3 張起始牌；若同一玩家三張牌全部是相同元素，系統會將這三張放回牌堆重新洗牌並重發，避免第一回合開始前就直接獲勝。
