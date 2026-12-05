# Montaku Prompts (frontend)

Sổ cái công khai các prompt AI. Mỗi prompt là một "phiếu" đánh số, kèm kết quả, model và thông số. Stack: Next.js 16 (App Router), next-intl (tiếng Anh mặc định ở `/en`, tiếng Việt ở `/vi`), Tailwind 4, design system "Phiếu" (xem `DESIGN.md`).

Repo này chỉ có giao diện. Dữ liệu và nghiệp vụ nằm ở [Montakun/backend](https://github.com/Montakun/backend), gọi qua HTTP:

- Server Components gọi `BACKEND_URL` qua `src/server/backend.ts` và chuyển kèm cookie đăng nhập, nên backend thấy đúng người dùng.
- Trình duyệt gọi `/api/*` trên chính site này, Next chuyển tiếp sang backend (`rewrites` trong `next.config.ts`).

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

## Lệnh

| Lệnh            | Việc                                                                                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`    | Prettier → ESLint → typecheck → test → build, giống hệt CI                                                                                                |
| `pnpm test`     | Unit test của app và của `packages/*`                                                                                                                     |
| `pnpm test:e2e` | Playwright trên desktop và mobile. Tự bật backend nếu có checkout ở `BACKEND_DIR` (mặc định `../../backend`), không thì cần backend đang chạy ở cổng 4000 |
| `pnpm format`   | Prettier ghi lại file (hook pre-commit cũng tự chạy cho file đã stage)                                                                                    |

Lần đầu chạy E2E: `pnpm exec playwright install chromium`, hoặc trỏ `PW_CHROMIUM_PATH` vào một Chromium có sẵn. Playwright bật backend với `AUTH_MODE=dev`, PGlite trong bộ nhớ và `UPLOAD_DIR` trong thư mục tạm. Test ghi dữ liệu (`e2e/signed-in.spec.ts`) chỉ chạy ở project desktop, theo thứ tự; tên test mang mã T-xx trong `docs/requirements/traceability.md`.

## Trang

| Đường dẫn                                 | Nội dung                                                                                      |
| ----------------------------------------- | --------------------------------------------------------------------------------------------- |
| `/[locale]`                               | Feed: tab New/Top/Following, chip loại, model, ngôn ngữ, cuộn vô hạn, thẻ "Your next ticket"  |
| `/[locale]/p/[slug]`                      | Chi tiết phiếu (SSR). Bấm từ feed thì mở dạng modal (intercepting route `@modal/(.)p/[slug]`) |
| `/[locale]/search?q=`                     | Tìm kiếm không dấu, kết hợp bộ lọc                                                            |
| `/[locale]/post`                          | Đăng phiếu 3 bước, tự lưu nháp 5 giây (server + localStorage), `?draft=<slug>` để mở lại nháp |
| `/[locale]/skills`, `/skills/[slug]`      | Danh sách skill và trang skill                                                                |
| `/[locale]/u/[handle]`                    | Hồ sơ (không bao giờ có Credit); `/me` chuyển tới hồ sơ của mình                              |
| `/[locale]/me/settings`                   | Sửa hồ sơ, ảnh đại diện 2 MB, ảnh bìa 5 MB, xoá tài khoản                                     |
| `/[locale]/me/credits`                    | Ví tem, chỉ chủ tài khoản thấy                                                                |
| `/[locale]/notifications`, `/leaderboard` | Thông báo, bảng xếp hạng tuần/tháng                                                           |
| `/[locale]/admin`                         | Bàn kiểm duyệt; 404 với người không phải admin                                                |

## Cấu trúc

```
src/app/[locale]/   trang (xem bảng Trang); @modal là slot modal chi tiết phiếu
src/server/         client gọi backend + kiểu dữ liệu API (api-types.ts)
src/components/     phiếu, feed, bản in prompt, dấu ĐÃ CHÉP, wizard đăng phiếu (post/)…
src/lib/            hàm thuần có test: bố cục feed, đọc metadata PNG, luật form đăng, upload, tuần VN
messages/           mọi chuỗi giao diện, en.json + vi.json (có test giữ key hai file khớp nhau)
packages/ui         design system "Phiếu": token, CSS, component (dùng chung với frontend-video)
packages/core       luật thuần (số phiếu, loại prompt…): bản chép từ backend src/shared/core
packages/config     tsconfig và ESLint dùng chung
e2e/                Playwright
```

**Code dùng chung:** `packages/core` chép từ backend (`src/shared/core`). `packages/ui` là bản gốc, và frontend-video giữ bản chép. Khi sửa, chép sang repo kia trong cùng đợt.

## Quy tắc

- Tiếng Anh là bản gốc, tiếng Việt là bản viết lại. Không tự chuyển ngôn ngữ theo IP hay trình duyệt.
- Credit là điểm nội bộ, không đổi ra tiền, và chỉ hiện cho chủ tài khoản. Không bao giờ hiện trên trang công khai.
- Repo này không giữ secret nào. Chỉ biến `NEXT_PUBLIC_*` và `BACKEND_URL` nằm ở đây.

## Nhánh, CI/CD và deploy

- **`main` được khoá.** Không ai đẩy thẳng vào `main`. Mọi thay đổi đi qua Pull Request, CI phải xanh, và chỉ chủ dự án (@jeikai) được merge.
- **Mỗi lần push lên bất kỳ nhánh nào** và mỗi PR vào `main`: Prettier → ESLint → typecheck → test → build.
- **Deploy production:** merge PR vào `main`, rồi gắn tag lên commit đó:
  ```bash
  git checkout main && git pull
  ```
  ```bash
  git tag v0.1.0 && git push origin v0.1.0
  ```
  CI chạy lại các bước kiểm tra, rồi deploy lên Vercel. Tag không nằm trên `main` thì CI không deploy.
- **Cài đặt một lần cho deploy:** tạo project Vercel cho repo này, đặt env theo `.env.example` (`BACKEND_URL` là URL production của backend), rồi thêm ba secret vào GitHub (Settings → Secrets and variables → Actions): `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`. File `vercel.json` tắt tự deploy theo git, nên chỉ tag mới deploy.
