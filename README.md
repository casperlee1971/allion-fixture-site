# Test Fixture Solution 網站（Netlify + Decap CMS）

Allion 測試治具的產品網站：產品介紹、規格、使用手冊、技術文章、FAQ 詢價精靈。

- **網站**：`public/index.html` 讀取建置時產生的 `public/data/site.json`。
- **後台**：網址 `/admin`（Decap CMS），用 GitHub 帳號登入。在後台改內容等於在 GitHub 存一次檔，Netlify 會自動重新部署，約 1 分鐘後上線。
- **詢價**：客戶按「提交」後由 Netlify Forms 收件，並自動寄 Email 給你。
- **版本碼**：每個產品、文章、網站設定、詢價精靈按「發布」時，版本碼會自動遞增（小修正 x.y.Z／內容更新 x.Y.0／大改版 X.0.0），並寫入該項目的版本紀錄。網站整體版本顯示在頁尾，「更新紀錄」頁（`/#updates`）列出所有變更。

## 從 Allion Fixture Hub 打包更新到 GitHub

目前內容在 **Allion Fixture Hub** 後台編輯。Hub 的資料存在 claude.ai，不會自動同步到 GitHub，需要用打包檔更新：

1. 在 Hub 按「管理後台 → 打包下載 → 打包網站 ZIP」，會下載 `allion-fixture-site_v版本_日期.zip`。
2. 解壓縮，進入 `allion-fixture-site` 資料夾。
3. 上傳到 GitHub（擇一）：
   - **GitHub 網頁**：打開 repository → **Add file → Upload files** → 把資料夾裡的**所有內容**（`content`、`public`、`build.mjs`…，不是外層資料夾本身）拖進去 → 下方填寫說明（例如 `Hub v1.0.11`）→ **Commit changes**。同名檔案會被覆蓋。
   - **GitHub Desktop**：把檔案複製到本機的 repository 資料夾覆蓋 → Commit → Push。
4. 如果 Hub 裡刪除了產品或文章，GitHub 上的舊檔案不會因為上傳而消失，請到 `content/products` 或 `content/articles` 手動刪除對應的 `.json`。

壓縮檔內附 `VERSION.txt`（網站版本、匯出時間、內容數量）與 `CHANGELOG.md`（完整的網頁更新紀錄）。網站版本號沿用 Hub 的版本。客戶詢問單含個人資料，不會放進壓縮檔。

## 資料夾

```
content/products/*.json     產品（後台「產品」）
content/articles/*.json     技術文章（後台「技術文章」）
content/settings/site.json  網站文字、分類、聯絡資訊（後台「網站設定」）
content/settings/wizard.json 詢價精靈的每一層題目（後台「網站設定 → 詢價精靈」）
public/uploads/             圖片與 PDF 手冊（後台上傳的檔案存在這裡）
public/admin/               後台頁面與設定 config.yml
build.mjs                   建置：把 content/ 轉成 public/data/site.json（不需安裝任何套件）
netlify.toml                Netlify 建置設定
```

---

## 第一次上線：步驟

### 1. 放到 GitHub
1. 登入 GitHub，建立新的 repository，名稱建議 `allion-fixture-site`（Private 也可以）。
2. 把這個資料夾的所有檔案上傳（GitHub 網頁的 **Add file → Upload files** 可以整個資料夾拖進去，或用 GitHub Desktop）。分支名稱用 `main`。

### 2. 修改後台設定的兩個地方
用 GitHub 網頁直接編輯 `public/admin/config.yml` 最上面：
```yaml
backend:
  repo: 你的GitHub帳號/allion-fixture-site     # ← 改這裡
site_url: https://你的網站.netlify.app          # ← 第 3 步拿到網址後再改
display_url: https://你的網站.netlify.app
```

### 3. 在 Netlify 建立網站
1. 登入 Netlify → **Add new site → Import an existing project → GitHub** → 選 `allion-fixture-site`。
2. 建置設定會自動讀取 `netlify.toml`（Build command `node build.mjs`、Publish directory `public`），直接按 **Deploy**。
3. 完成後會得到 `https://xxxx.netlify.app` 網址（可在 Site configuration → Change site name 改名），回到第 2 步填入 `site_url`。

### 4. 開啟詢價表單與 Email 通知
1. Netlify 網站 → **Forms** → **Enable form detection**。
2. 到 **Deploys → Trigger deploy → Deploy site** 重新部署一次，Forms 頁面就會出現名為 `inquiry` 的表單。
3. **Site configuration → Notifications → Emails and webhooks → Form submission notifications → Add notification → Email notification**：
   - Email to notify：`casperlee@allion.com`（或部門信箱）
   - Form：`inquiry`
4. 用網站上的 FAQ 送一筆測試詢價，確認收到信。所有詢價也會留在 Netlify 的 Forms 頁面。

信件主旨會是「詢價 Inquiry: 公司名 - 型號」，內容包含公司、姓名、Email、每一層的選擇、勾選的產品與數量。

### 5. 開啟後台登入（GitHub 登入）
1. GitHub → 右上頭像 **Settings → Developer settings → OAuth Apps → New OAuth App**：
   - Application name：`Fixture Site CMS`
   - Homepage URL：`https://你的網站.netlify.app`
   - Authorization callback URL：`https://api.netlify.com/auth/done`
2. 建立後複製 **Client ID**，再按 **Generate a new client secret** 複製 Secret。
3. Netlify 網站 → **Site configuration → Access & security → OAuth → Install provider → GitHub**，貼上 Client ID 與 Secret。
4. 打開 `https://你的網站.netlify.app/admin`，按 **Login with GitHub**。

能登入後台的人＝對這個 GitHub repository 有寫入權限的人。要讓同事一起維護，把他加為 repository 的 Collaborator。

> 為什麼不用 Netlify Identity / Git Gateway：Netlify 已把 Git Gateway 列為 deprecated，新網站建議改用 CMS 的其他登入方式，所以這裡直接用 GitHub 登入。

### 6.（選用）自己的網域
Netlify → **Domain management → Add a domain**，依畫面指示設定 DNS。換網域後記得更新 `config.yml` 的 `site_url` 與 GitHub OAuth App 的 Homepage URL。

---

## 日常使用（後台 /admin）

| 要做的事 | 在後台哪裡 |
|---|---|
| 新增 / 修改產品、規格、圖片 | 產品 → 選產品或「新增產品」 |
| 上傳使用手冊 PDF | 產品 → 使用手冊（PDF）→ 新增 |
| 下架產品 | 產品 → 取消「上架」 |
| 寫技術文章、貼圖 | 技術文章 → 內文可直接插入圖片 |
| 修改洽詢商品的每一層題目 | 網站設定 → 詢價精靈 |
| 修改首頁文字、分類、收件 Email | 網站設定 → 網站內容與聯絡資訊 |

**版本碼**：每次編輯時在頁面最下方選「這次更新的類型」並寫一句說明，按右上「發布 → 立即發布」，版本碼與紀錄會自動更新，不用手動改。

**詢價精靈的配對**：產品的「詢價精靈配對標籤」填入精靈裡的選項文字（例如 `PCIe`、`Host`、`U.2/U.3`），客戶選到時這個產品就會被推薦並標示「符合」。精靈裡的選項改名時，記得同步修改產品的標籤。

**詢價精靈的顯示條件**：每個選項群組可以設定「看哪一層的答案（填那一層的代號）」與「其中任一項被選就顯示」。例如 USB Form factor 群組：看 `types`，任一項 `USB`。

## 用量提醒
每按一次「發布」就會觸發一次 Netlify 部署。Netlify 免費方案以點數計算，每月額度有限（第三方整理約為每月 20 次左右的正式部署，以 Netlify 帳號頁面顯示為準）。若一次要改很多項目，建議集中在同一段時間完成；用量不夠時可升級方案。

## 本機預覽
```
node build.mjs
python3 -m http.server 8080 --directory public
```
開啟 http://localhost:8080 。本機無法測試表單送出與後台登入，這兩項要在 Netlify 上測。
