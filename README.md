# Montakun Prompts (frontend)

Sổ cái công khai các prompt AI. Mỗi prompt là một "phiếu" đánh số, kèm kết quả, model và thông số. Stack: Next.js 16 (App Router), next-intl (tiếng Anh mặc định ở `/en`, tiếng Việt ở `/vi`), Tailwind 4, design system "Phiếu" (xem `DESIGN.md`).

Repo này chỉ có giao diện. Dữ liệu và nghiệp vụ nằm ở [Montakun/backend](https://github.com/Montakun/backend), gọi qua HTTP:

- Server Components gọi `BACKEND_URL` qua `src/server/backend.ts` và chuyển kèm cookie đăng nhập, nên backend thấy đúng người dùng.
- Trình duyệt gọi `/api/*` trên chính site này, `src/proxy.ts` chuyển tiếp sang backend. `BACKEND_URL` được đọc lúc chạy (không đóng cứng lúc build), nên một bản build hay một image Docker dùng được với backend bất kỳ.
- Có hai backend dùng chung một database: `BACKEND_URL` là backend chính (Render), `BACKEND_FALLBACK_URL` là dự phòng (Fly.io). `src/lib/backend-pool.ts` kiểm tra backend chính ở nền mỗi 20 giây; khi nó chết hoặc quá chậm thì các lượt gọi sau chuyển sang dự phòng, rồi tự quay lại khi nó sống. Header `x-montakun-backend` của `/api/*` cho biết backend nào vừa trả lời.
- `EDGE_SECRET` (từ 32 ký tự, giống backend) đi kèm mọi lượt gọi backend, cùng địa chỉ IP thật của khách (`src/lib/edge.ts`). Khi backend cũng đặt biến này, địa chỉ công khai của Render và Fly.io không trả lời ai khác. **Đặt ở Worker và deploy website trước, rồi mới đặt ở backend.**

## Chạy local

Cần Node 22.12+ (CI dùng Node 24, xem `.nvmrc`) và pnpm 10.

1. Chạy backend trước, trong repo `backend` (mặc định PGlite trong bộ nhớ có dữ liệu mẫu, đăng nhập dev, upload lưu ở máy; không cần tài khoản):
   ```bash
   pnpm install && pnpm dev
   ```
2. Ở repo này:
   ```bash
   pnpm install
   ```
   ```bash
   pnpm dev
   ```
   Mở http://localhost:3000. Muốn đổi cấu hình thì chép `.env.example` thành `.env.local`.
3. Đăng nhập: khi `/api/health` của backend báo `auth: "dev"`, trang `/en/sign-in` hiện danh sách user mẫu để chọn (`minhthu` có Credit, bản nháp và phiếu chờ duyệt; `admin` vào được `/en/admin`). Khi backend dùng Supabase thì trang này hiện đăng nhập Google, GitHub và magic link.

## Docker

Cả stack (Postgres 17 + backend + frontend) trong `compose.yaml`, chỉ để chạy local và demo. Production là Cloudflare Workers + Supabase.

Cần Docker và checkout repo backend, mặc định ở `../../backend` (bố cục workspace Montakun). Backend được build bằng `Dockerfile` của chính repo đó.

```bash
docker compose up --build
```

Mở http://localhost:3000, đăng nhập ở `/en/sign-in` bằng user mẫu (`minhthu`, `admin`…). Backend chạy migration và seed mỗi lần khởi động (idempotent). Dữ liệu và file upload nằm trong volume; `docker compose down -v` để xoá sạch.

| Biến (shell hoặc `.env` cạnh `compose.yaml`) | Mặc định                | Việc                                        |
| -------------------------------------------- | ----------------------- | ------------------------------------------- |
| `BACKEND_DIR`                                | `../../backend`         | Đường dẫn tới repo backend                  |
| `FRONTEND_PORT`                              | `3000`                  | Cổng trên máy                               |
| `SITE_URL`                                   | `http://localhost:3000` | `NEXT_PUBLIC_SITE_URL` (canonical, sitemap) |
| `SESSION_SECRET`, `CRON_SECRET`              | giá trị demo trong file | Đổi khi chia sẻ stack cho người khác        |

**Cảnh báo:** compose bật `AUTH_MODE=dev` và `ALLOW_DEV_AUTH=1`, ai vào được site cũng đăng nhập được thành bất kỳ user mẫu nào, kể cả admin. Vì vậy cổng 3000 chỉ mở trên `127.0.0.1`; không đổi thành `0.0.0.0` và không mở stack này ra internet.

Chỉ build image frontend:

```bash
docker build -t montakun-frontend-prompts .
```

```bash
docker run -p 3000:3000 -e BACKEND_URL=http://host.docker.internal:4000 montakun-frontend-prompts
```

- **Lúc chạy (`-e`):** `BACKEND_URL` (mặc định `http://backend:4000`, tên service trong compose), `NEXT_PUBLIC_SITE_URL` cho phía server.
- **Lúc build (`--build-arg`):** `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `R2_PUBLIC_BASE_URL`. Next nhúng chúng vào bundle nên phải có lúc build. Đây đều là giá trị công khai; tuyệt đối không truyền secret qua build arg (nằm lại trong lịch sử image).
- Image chạy bằng user `node` (không phải root), cổng 3000, `HEALTHCHECK` gọi `/robots.txt` (không phụ thuộc backend). Next build ở chế độ `output: "standalone"`.
- Tag `v*` trên `main`: CI đẩy `ghcr.io/montakun/frontend-prompts:<tag>` và `:latest`. Giá trị `NEXT_PUBLIC_*` cho image này lấy từ **Variables** (không phải Secrets) của repo trên GitHub.

## Lệnh

| Lệnh            | Việc                                                                                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`    | Prettier → ESLint → typecheck → test → build, giống hệt CI                                                                                                |
| `pnpm test`     | Unit test của app và của `packages/*`                                                                                                                     |
| `pnpm test:e2e` | Playwright trên desktop và mobile. Tự bật backend nếu có checkout ở `BACKEND_DIR` (mặc định `../../backend`), không thì cần backend đang chạy ở cổng 4000 |
| `pnpm format`   | Prettier ghi lại file (hook pre-commit cũng tự chạy cho file đã stage)                                                                                    |

Lần đầu chạy E2E: `pnpm exec playwright install chromium`, hoặc trỏ `PW_CHROMIUM_PATH` vào một Chromium có sẵn. Playwright bật backend với `AUTH_MODE=dev`, PGlite trong bộ nhớ và `UPLOAD_DIR` trong thư mục tạm. Test ghi dữ liệu (`e2e/signed-in.spec.ts`) chỉ chạy ở project desktop, theo thứ tự; tên test mang mã T-xx trong `docs/requirements/traceability.md`.

## Trang

| Đường dẫn                                 | Nội dung                                                                                                                                                                                |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/[locale]`                               | Feed masonry: dải prompt nổi bật chạy vòng, tab New/Top/Following, chip loại, model, ngôn ngữ, cuộn vô hạn, thẻ "Your prompt could be next"                                             |
| `/[locale]/p/[slug]`                      | Chi tiết phiếu (SSR). Bấm từ feed thì mở dạng modal (intercepting route `@modal/(.)p/[slug]`)                                                                                           |
| `/[locale]/search?q=`                     | Tìm kiếm không dấu, kết hợp bộ lọc                                                                                                                                                      |
| `/[locale]/post`                          | Chia sẻ prompt 3 bước (tải kết quả → prompt & thông số → xem lại & đăng), tự lưu nháp 5 giây (server + localStorage), `?draft=<slug>` để mở lại nháp. Ô Model/Skill có gợi ý (combobox) |
| `/[locale]/post/skill`, `/post/workflow`  | Chia sẻ skill (đọc SKILL.md ngay trên máy) hoặc workflow (kèm file .json); đăng thành prompt loại agent kèm một skill mới                                                               |
| `/[locale]/post/blog`                     | Viết bài bằng Markdown, có xem trước, nháp lưu trong trình duyệt; `?edit=<slug>` để sửa bài của mình                                                                                    |
| `/[locale]/blog`, `/blog/[slug]`          | Danh sách bài viết (`?tag=`) và trang bài; bài chưa được duyệt chỉ tác giả và admin xem được                                                                                            |
| `/[locale]/skills`, `/skills/[slug]`      | Danh sách skill và trang skill                                                                                                                                                          |
| `/[locale]/u/[handle]`                    | Hồ sơ (không bao giờ có Credit); `/me` chuyển tới hồ sơ của mình                                                                                                                        |
| `/[locale]/me/settings`                   | Sửa hồ sơ, ảnh đại diện 2 MB, ảnh bìa 5 MB, xoá tài khoản                                                                                                                               |
| `/[locale]/me/credits`                    | Ví tem, chỉ chủ tài khoản thấy                                                                                                                                                          |
| `/[locale]/notifications`, `/leaderboard` | Thông báo, bảng xếp hạng tuần/tháng                                                                                                                                                     |
| `/[locale]/admin`                         | Bàn kiểm duyệt; 404 với người không phải admin                                                                                                                                          |

## Cấu trúc

```
src/app/[locale]/   trang (xem bảng Trang); @modal là slot modal chi tiết prompt (không có catch-all: modal tự ẩn khi URL không còn là /p/…)
src/server/         client gọi backend + kiểu dữ liệu API (api-types.ts)
src/components/     phiếu, feed, bản in prompt, dấu ĐÃ CHÉP, wizard đăng phiếu (post/)…
src/lib/            hàm thuần có test: masonry, hover preview của thẻ, đọc metadata PNG, luật form đăng, gợi ý model, upload, tuần VN
src/data/models.ts  danh sách model gợi ý cho ô Model (sửa ở đây; model đã dùng trên site lấy từ GET /api/prompts/models)
messages/           mọi chuỗi giao diện, en.json + vi.json (có test giữ key hai file khớp nhau)
packages/ui         design system "Phiếu": token, CSS, component (dùng chung với frontend-video)
packages/core       luật thuần (số phiếu, loại prompt…): bản chép từ backend src/shared/core
packages/config     tsconfig và ESLint dùng chung
e2e/                Playwright
```

**Code dùng chung:** `packages/core` chép từ backend (`src/shared/core`). `packages/ui` là bản gốc, và frontend-video giữ bản chép. Khi sửa, chép sang repo kia trong cùng đợt.

## Số liệu sản phẩm (PostHog)

- `src/lib/analytics.ts` gửi 7 sự kiện: `view_prompt`, `copy_prompt`, `like`, `save`, `publish_prompt`, `open_in_video`, `signup`. Chưa đặt `NEXT_PUBLIC_POSTHOG_KEY` thì không gửi gì và không tải SDK.
- Không gửi handle, tên, email, id tài khoản, từ khoá tìm kiếm hay địa chỉ trang. `onlyOurs` bỏ hết những gì SDK tự thêm; mỗi trình duyệt chỉ có một mã ngẫu nhiên. Trình duyệt bật Do Not Track hoặc Global Privacy Control thì không gửi.
- Lỗi JavaScript trên trình duyệt cũng gửi về PostHog (Error tracking): lỗi không ai bắt và lỗi làm hỏng trang (`error.tsx`), tối đa 5 lỗi khác nhau mỗi lần tải trang. Email và phần sau `?` của địa chỉ bị bỏ khỏi nội dung lỗi, chỉ kèm loại trang (`p`, `u`, `search`…). Công cụ báo lỗi chỉ tải khi có lỗi. Bản build có `POSTHOG_API_KEY` và `POSTHOG_PROJECT_ID` thì gửi source map lên PostHog rồi xoá đi, để lỗi hiện đúng file và tên hàm. Đặt hai biến này ở **Build variables** của Worker `montakun-web` (key cá nhân `phx_…`, chỉ cần quyền `error_tracking:write`, lưu dạng secret; không bao giờ ghi vào repo). Thiếu chúng, hoặc PostHog lỗi, thì build vẫn chạy bình thường.
- Key công khai (`phc_…`) nằm trong `vars` của `wrangler.jsonc`, project ở vùng US. Chỉ bản build cho Cloudflare có key, nên chạy local và CI không gửi gì. **"Discard client IP data" của project phải luôn bật** (đang bật từ 31/12/2026): PostHog tự ghi IP của người gửi vào mọi sự kiện, code không chặn được.

## Quy tắc

- Tiếng Anh là bản gốc, tiếng Việt là bản viết lại. Không tự chuyển ngôn ngữ theo IP hay trình duyệt.
- Credit là điểm nội bộ, không đổi ra tiền, và chỉ hiện cho chủ tài khoản. Không bao giờ hiện trên trang công khai.
- Repo này không giữ secret nào. Chỉ biến `NEXT_PUBLIC_*` và `BACKEND_URL` nằm ở đây.

## Nhánh, CI/CD và deploy

- **`main` được khoá.** Không ai đẩy thẳng vào `main`. Mọi thay đổi đi qua Pull Request, CI phải xanh, và chỉ chủ dự án (@jeikai) được merge.
- **Mỗi lần push lên bất kỳ nhánh nào** và mỗi PR vào `main`: Prettier → ESLint → typecheck → test → build (job bắt buộc "Lint, format, test, build"), cộng thêm:
  - **E2E (Playwright):** checkout `Montakun/backend` vào `./backend-src` (cùng tên nhánh nếu backend có nhánh đó, không thì `main`; chạy tay qua "Run workflow" thì chọn được `backend_ref`), build frontend rồi chạy `pnpm test:e2e` với backend PGlite + đăng nhập dev. Lỗi thì tải `playwright-report` trong Artifacts.
  - **Docker image:** build image (cache GHA), không đẩy.
  - Quét secret (gitleaks), `pnpm audit`, CodeQL.
- **Deploy production:** merge PR vào `main`, rồi gắn tag lên commit đó:
  ```bash
  git checkout main && git pull
  ```
  ```bash
  git tag v0.1.0 && git push origin v0.1.0
  ```
  CI chạy lại các bước kiểm tra và E2E, rồi deploy lên Cloudflare Workers và đẩy image lên GHCR. Tag không nằm trên `main` thì CI không deploy, không đẩy image.
- **VPS:** khi repo có variable `VPS_ENABLED=1`, tag `v*` cũng deploy image lên VPS (workflow `VPS (production)`, cách cài ở `deploy/vps` của repo backend).
- **Cloudflare Workers:** website build được cho Workers bằng [OpenNext](https://opennext.js.org/cloudflare), chạy ở Worker `montakun-web`. Khi có tag `v*`, CI chuyển nhánh `cloudflare-production` tới commit của tag, rồi Workers Builds của Cloudflare tự build và deploy nhánh đó.
  - `pnpm cf:build` rồi `pnpm cf:preview` để chạy thử trên máy (đặt `BACKEND_URL` và các biến khác trong `.dev.vars`). `pnpm cf:deploy` đưa bản đã build lên Cloudflare.
  - Cấu hình công khai nằm trong `wrangler.jsonc`, dùng chung cho lúc build và lúc chạy. `EDGE_SECRET` và `CONTACT_EMAIL` đặt trong dashboard của Worker, không ghi vào repo.
  - Cần bucket R2 `montakun-web-cache` cho bộ nhớ đệm.
  - Quay về bản trước: `pnpm exec wrangler rollback`, hoặc Worker → Deployments trong dashboard.
  - Chặn bot và giới hạn request theo IP không nằm trong code: đặt ở Security rules của tên miền trên Cloudflare, vì địa chỉ `workers.dev` không có tường lửa đó.
  - Header `x-montakun-backend` của `/api/*` không có trên Workers. Xem backend đang dùng ở Admin → Tổng quan.
- **Vercel:** không còn dùng từ 24/12/2026, CI không deploy lên đó nữa. File `vercel.json` chỉ còn để project Vercel cũ không tự deploy theo git; xoá project đó rồi thì xoá luôn file này.
