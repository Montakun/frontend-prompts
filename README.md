# Montaku Prompts (frontend)

Sổ cái công khai các prompt AI. Mỗi prompt là một "phiếu" đánh số, kèm kết quả, model và thông số. Stack: Next.js 16 (App Router), next-intl (tiếng Anh mặc định ở `/en`, tiếng Việt ở `/vi`), Tailwind 4, design system "Phiếu" (xem `DESIGN.md`).

Repo này chỉ có giao diện. Dữ liệu và nghiệp vụ nằm ở [Montakun/backend](https://github.com/Montakun/backend), gọi qua HTTP:

- Server Components gọi `BACKEND_URL` qua `src/server/backend.ts` và chuyển kèm cookie đăng nhập, nên backend thấy đúng người dùng.
- Trình duyệt gọi `/api/*` trên chính site này, Next chuyển tiếp sang backend (`rewrites` trong `next.config.ts`).

## Chạy local

Cần Node 22.12+ (CI dùng Node 24, xem `.nvmrc`) và pnpm 10.

1. Chạy backend trước, trong repo `backend` (mặc định dùng dữ liệu mẫu, không cần tài khoản):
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

## Lệnh

| Lệnh            | Việc                                                                                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`    | Prettier → ESLint → typecheck → test → build, giống hệt CI                                                                                                |
| `pnpm test`     | Unit test của app và của `packages/*`                                                                                                                     |
| `pnpm test:e2e` | Playwright trên desktop và mobile. Tự bật backend nếu có checkout ở `BACKEND_DIR` (mặc định `../../backend`), không thì cần backend đang chạy ở cổng 4000 |
| `pnpm format`   | Prettier ghi lại file (hook pre-commit cũng tự chạy cho file đã stage)                                                                                    |

Lần đầu chạy E2E: `pnpm exec playwright install chromium`.

## Cấu trúc

```
src/app/[locale]/   trang: feed, chi tiết phiếu /p/[slug], tìm kiếm, đăng nhập, me, credits
src/server/         client gọi backend + kiểu dữ liệu API (api-types.ts)
src/components/     phiếu, feed, bản in prompt, dấu ĐÃ CHÉP…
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
