# Life & Work Dashboard — 個人生活與工作管理儀表板

現代極簡 Linear / Notion 風格的繁體中文個人生活與工作管理網站，採用純 HTML / CSS / Vanilla JavaScript 打造，免建置工具、開箱即用，並支援 GitHub Actions 自動部署至 GitHub Pages。

## 核心功能

1. **總覽首頁與左側導覽列**
   - 桌面版常駐左側導覽列與行動端滑出式抽屜選單，支援深色／淺色主題切換與即時數量徽章。
   - 首頁整合關鍵指標摘要、焦點待辦任務、今日習慣一鍵打卡、近期工作 Record 與快速靈感記錄。
2. **待辦任務管理**
   - 支援工作／生活分類、高／中／低優先級、待辦／進行中／已完成狀態、截止日逾期提醒。
   - 提供快速新增列、詳細編輯視窗、多維度篩選、智慧排序與即時搜尋。
3. **工作 Record 專區（Daily Log & Brag Doc）**
   - **每日工作日誌（Daily Log）**：結構化記錄「今日完成」、「問題與踩坑」、「明日待辦」，並支援一鍵帶入今日已完成的工作任務。
   - **專案／成果里程碑（Brag Doc）**：結構化記錄「背景與目標」、「關鍵產出」、「量化成果」。
   - 支援標籤分類篩選、全文關鍵字搜尋，以及**一鍵匯出 Markdown 週報／月報**（自訂日期區間，整合 Brag Doc、已完成工作任務與 Daily Log，支援一鍵複製與下載 `.md`）。
4. **習慣追蹤打卡**
   - 7 天互動打卡矩陣（支援前後切換 7 天區間）、自動計算目前連續天數（Streak）、歷史最佳紀錄與區間達成率。
5. **快速筆記／靈感收集箱**
   - 頂部快速記錄器（支援 `Ctrl/⌘ + Enter`）、筆記置頂、標籤篩選、搜尋與**一鍵轉為待辦任務**。
6. **本機儲存、私人 GitHub Gist 同步與 JSON 備份**
   - 本機 `LocalStorage` 優先，離線也能完整使用。
   - 支援輸入個人 GitHub Personal Access Token（僅需 `gist` 權限，只存在瀏覽器本機，絕不包含在 JSON 備份內），自動建立私人（Secret）GitHub Gist 並於資料異動後背景防抖自動同步。
   - 提供手動 Push／Pull、自動尋找帳號下現有備份 Gist，以及 JSON 匯出／匯入備份。

## 使用與部署

### 本機開啟

無需任何安裝或建置步驟，直接以瀏覽器開啟 `index.html`，或啟動任意靜態伺服器即可：

```bash
python3 -m http.server 8080
```

### GitHub Pages 自動部署

本專案已內建 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)：

1. 前往 Repository 的 **Settings → Pages**。
2. 將 **Source** 設為 **GitHub Actions**。
3. 推送至 `main` 分支後，GitHub Actions 會自動部署至 `https://<username>.github.io/life-work-dashboard/`。

### 設定私人 GitHub Gist 同步

1. 點擊左下角（行動端右上角）的同步狀態按鈕開啟「資料儲存、GitHub Gist 同步與備份」。
2. 前往 GitHub 建立一組僅勾選 **`gist`** 權限的 Personal Access Token（Classic）。
3. 貼上 Token 後：
   - 若為首次使用，可直接點擊「手動 Push（上傳）」，系統會自動建立一個**私人（Secret）Gist** 並綁定。
   - 若在新裝置使用，點擊「自動尋找現有備份 Gist」後再按「手動 Pull（拉取）」即可還原所有資料。
