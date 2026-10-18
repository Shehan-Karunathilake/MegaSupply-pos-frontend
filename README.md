# MegaSupply POS: Frontend

Angular single-page app (standalone components, Bootstrap 5) for the shop counter. It works offline (PWA): orders taken
without internet are kept in the browser and sent when the connection returns.

## 1. Requirements

- A current Node.js LTS (see the Angular version requirements) and npm
- The backend running on `http://localhost:8080`

## 2. Run

```
npm install
ng serve
```

Open `http://localhost:4200`.

## 3. Configuration

The API address is in `src/environments/`:

| File | Used for |
|---|---|
| `environment.development.ts` | `ng serve` |
| `environment.ts` | production builds (`ng build`) |

For production, set `apiUrl` to your HTTPS address (for example `'/api/v1'` when a reverse proxy serves both the site and the API).

## 4. Tests and build

```
ng test            # unit tests (Vitest)
ng build           # production build into dist/
```

## 5. Pages

| Route | Page | Who |
|---|---|---|
| `/login` | Sign in | everyone |
| `/track/:code` | Customer repair tracking | public |
| `/dashboard` | Summary and 30-day sales chart (calculated by the server), shortcuts | logged in |
| `/billing` | Checkout, hold/resume, loyalty, offline queue | logged in |
| `/order-history` | Orders for a chosen date range (default 30 days) | logged in (profit and refunds: admin) |
| `/customers` | List, add, edit (delete: admin) | logged in |
| `/inventory/*` | Phones, accessories, categories (change: admin; "+ Stock": everyone) | logged in |
| `/repairs` | Repair jobs | logged in |
| `/offline-review` | Offline orders the server refused (retry; dismiss: admin) | logged in |
| `/returns`, `/return-history` | Process and review returns | admin |
| `/reports` | Sales report for a date range, CSV | admin |

Hiding a page in the browser is only a convenience; the server checks the role for every request.

## 6. Offline mode

- Orders taken offline are stored in the browser (`offlineOrders`) and sent one by one when the network returns.
- If the server refuses an order (for example the discount is too large), it is reported to the server and appears on
  **Offline Order Review**, where a manager can retry or dismiss it.
- Logging out removes only the login session; offline orders are kept.
- Offline mode needs HTTPS or `localhost`.

## 7. Known limitations

- The sales PDF (administrators) still covers every order.
- A refused offline order that could not be reported (no connection) waits in this browser until the review page is opened.
