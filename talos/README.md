# ENCORE B1 ｜ Talos 0.9 移植準備

依照官方 [macOS 預覽版說明](https://docs.talosengine.ai/0.9/guides/start-here)、[第一人稱範本](https://docs.talosengine.ai/0.9/guides/first-person) 與 [場景 JSON 範例](https://docs.talosengine.ai/0.9/guides/training-first-scenario) 設計。尚未取得引擎或範本，實際欄位與相容性待驗證。

在專案根目錄執行以下指令可重建實體清單並測試幾何與模擬範本。

    python3 talos/build.py
    python3 -B talos/test_build.py

取得官方 macOS 預覽版後，在 Hub 建立全新的 First-person starter，存為 talos/Starter。使用全新範本，因為工具會在輸出副本中替換靜態剛體。將 argus 加到 PATH，或以 --argus 指定執行檔絕對路徑。

    python3 talos/build.py talos/Starter

工具保留原範本，輸出至 talos/ENCORE 並呼叫 argus validate。若輸出已存在，使用 --out 指定另一個新資料夾。開啟輸出的 argus.project.json，確認出生點在地板上、能移動、牆壁有碰撞、能看見五個站位與出口。範本原有射擊行為仍需移除。

地板為 14 × 10 公尺，Y 朝上。鏡面及燈管目前是色塊，尚無反射與發光材質。網頁版的六個調查點依序對應 locker-0、table、mirror-3、center1、speaker、exit。尚未連接互動、音樂、舞蹈、判定及存檔。
