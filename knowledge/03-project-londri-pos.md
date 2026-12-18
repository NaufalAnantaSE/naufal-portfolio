---
id: "project-londri-pos"
title: "Londri Management System — 3-App Transactional POS & Accrual Ledger"
category: "project"
tags: ["londri", "pos", "express", "prisma", "postgresql", "neon", "nextjs", "ionic", "vue", "capacitor", "accounting", "akrual", "kas", "rbac"]
source_label: "Londri POS · GitHub & Live Demo"
source_url: "https://github.com/NaufalAnantaSE/londri-fe-admn"
updated_at: "2026-12-18"
visibility: "public"
priority: 1.2
---

# Londri Management System — 3-App Transactional POS & Accrual Ledger

## System Overview & 3-Application Topology

The **Londri Management System** is a multi-branch transactional Point-of-Sale (POS) and financial accounting platform engineered across three decoupled applications sharing a single strict relational contract (**Live Superadmin Demo:** https://londri-fe-admn.vercel.app · **Public Frontend Repo:** https://github.com/NaufalAnantaSE/londri-fe-admn).

Secara operasional (konteks bahasa Indonesia): sistem POS laundry multi-cabang ini memisahkan **laporan akrual (omzet pesanan baru)** dan **arus kas riil (cash-in pelunasan)**, mendukung pembayaran `CASH` dan `QRIS` dengan pencatatan biaya layanan 1%, serta memisahkan saldo deposit membership dari omzet kasir.

1. **Core Backend REST API (`Express 5.2.1` + `Prisma 6.19.3` + `Neon PostgreSQL`):**
   - Modular domain layout (`src/modules/`): `auth`, `branch`, `catalog`, `customer`, `membership`, `order`, `payment`, `promotion`, `report`, and `staff`.
   - Enforces modular boundaries statically via **`dependency-cruiser`** (`npm run arch:check`) alongside **22 `node:test` unit and integration suites** covering authentication, cash-flow invariants, customer soft-delete identity, promotion eligibility, dashboard reports, and OpenAPI schema scans.
   - Security and API contracts: `helmet` with CSP, `express-rate-limit`, `express-validator`, JWT (`jsonwebtoken`) + `bcryptjs` RBAC guards (`authRequired`, `adminOnly`, `staffOnly`, `requireRoles`, lazy `loadStaff` checking `isActive`), and machine-readable **OpenAPI 3.0 / Swagger UI** (`/api-docs`, `/api-docs.json`). All `BigInt` primary keys serialize cleanly as JSON strings.

2. **Superadmin Web Console (`Next.js 14.2` + `React 18` + `TypeScript` + `TanStack Query v5` + `Zustand v5` + `Recharts v3`):**
   - Mobile-first PWA console managing branches, staff roles, service/perfume catalogs, membership tiers, promotions, orders, attendance QR codes, and financial `/reports`.
   - Enforces the exact backend 4-status contract (`DI_PROSES`, `SELESAI`, `DIAMBIL`, `CANCELLED`), renders zero-filled **31-day daily closing series** (`calendarDays(from, to, 31)`) with `Recharts`, and exports 6-sheet `.xlsx`/`.csv` workbooks (`Ringkasan`, `Per Status`, `Per Pembayaran`, `Per Kasir`, `Per Cabang`, `Transaksi`).

3. **Staff Operations Android App (`Ionic 8` + `Vue 3` + `Capacitor 8.5` Android APK):**
   - Counter intake, QRIS checkout, and anti-spoofing branch attendance combining `@capacitor-mlkit/barcode-scanning` with a custom native Android plugin (`NativeWifi`) verifying physical branch Wi-Fi SSID and BSSID, tested with Vitest and Cypress.

## Relational Schema & Financial Accounting Invariants (Akrual vs. Kas)

The Prisma schema (`prisma/schema.prisma`) models **17 relational tables** and **11 domain enums** backed by composite reporting indexes (`orders_created_at_branch_id_status_idx`, `order_payments_paid_at_status_idx`, `orders_payment_status_status_idx`, `orders_customer_id_status_idx`):

- **Zero IEEE-754 Float Drift:** Monetary sums execute strictly in PostgreSQL `GROUP BY` / CTE queries (`Prisma.$queryRaw`) cast to `numeric(20,2)::text`, while Node.js reconciliation arithmetic operates on exact **`BigInt` integer cents** (`subtractDecimalStrings`).
- **Cash vs. Accrual Separation (Pemisahan Kas vs. Akrual):** Accrual turnover (`newOrderValue = o.total_amount + o.membership_amount_used`, excluding `CANCELLED`) groups by `o.created_at` in explicit `Asia/Jakarta` (`WIB`) timezone. Cash-In (`cashIn`) aggregates `order_payments` (`status = 'PAID'`, `method <> 'MEMBERSHIP'`) grouped by actual settlement timestamp `p.paid_at`, split cleanly into `fromNewOrders` vs. `fromPreviousOrders`.
- **Prepaid Deposit Isolation (Pemisahan Deposit Membership):** Membership balance redemptions (`method = 'MEMBERSHIP'`) are excluded from cash-in (cash was collected upon prepaid tier top-up) and audited separately under `membershipUsed`.
- **Automated Reconciliation Invariant:** Across 13 parallel SQL queries (`Promise.all`), the report engine enforces `newOrderValue = paidOnNewOrders + membershipUsed + outstanding`, emitting exact `difference` and `isBalanced: difference === '0.00'`.
- **Point-in-Time Receivables Aging:** Historical outstanding balances are recomputed from `order_payments` where `paid_at < period.toUtc` (never trusting mutable `orders.under_payment`) across `0-7`, `8-14`, `15-30`, and `30+` day buckets.
- **Multi-Attempt Ledger & Promotion Engine:** `OrderPayment` records `FULL`, `DOWN_PAYMENT`, and `SETTLEMENT` attempts with `amount`, `feeAmount` (1% QRIS fee), and `grossAmount`. Canonical Indonesian phone identity links customer history while keeping immutable receipt snapshots; `Promotion` supports `DISCOUNT`, `FREE_SERVICE` (`Decimal(8,2)`), and `GIFT` with `NTH_WASH` uniqueness enforced via `@@unique([promotionId, customerId, washNumber])`.

## Curated Code Highlights

### 1. Cash-vs-Accrual SQL CTE & Exact BigInt Reconciliation (`londri-be/src/modules/report/engine.js`)

```js
function localDate(column) {
  return Prisma.sql`((${Prisma.raw(column)} AT TIME ZONE 'UTC') AT TIME ZONE ${TIMEZONE})::date`;
}

function money(expr) {
  return Prisma.sql`COALESCE(${expr}, 0)::numeric(20,2)::text`;
}

function paymentsInPeriod(period) {
  return Prisma.sql`
    p.status = 'PAID'
    AND p.paid_at >= ${period.fromUtc}
    AND p.paid_at < ${period.toUtc}
    AND p.method <> 'MEMBERSHIP'`;
}

function subtractDecimalStrings(a, ...rest) {
  const toCents = (s) => {
    const [int, frac = ''] = String(s).split('.');
    const neg = int.startsWith('-');
    const digits = (neg ? int.slice(1) : int) + frac.padEnd(2, '0').slice(0, 2);
    const cents = BigInt(digits || '0');
    return neg ? -cents : cents;
  };
  const result = rest.reduce((acc, v) => acc - toCents(v), toCents(a));
  const neg = result < 0n;
  const abs = (neg ? -result : result).toString().padStart(3, '0');
  return `${neg ? '-' : ''}${abs.slice(0, -2)}.${abs.slice(-2)}`;
}
```

### 2. Multi-Attempt Payment Ledger Schema (`londri-be/prisma/schema.prisma`)

```prisma
model OrderPayment {
  id          BigInt         @id @default(autoincrement())
  orderId     BigInt         @map("order_id")
  reference   String         @unique @db.VarChar(120)
  purpose     PaymentPurpose // FULL | DOWN_PAYMENT | SETTLEMENT
  method      PaymentMethod  // CASH | TRANSFER | QRIS | MEMBERSHIP
  amount      Decimal        @db.Decimal(12, 2)
  feeAmount   Decimal        @default(0) @map("fee_amount") @db.Decimal(12, 2)
  grossAmount Decimal?       @map("gross_amount") @db.Decimal(12, 2)
  status      PaymentStatus  @default(PENDING)
  paidAt      DateTime?      @map("paid_at")
  order       Order          @relation(fields: [orderId], references: [id], onDelete: Cascade)

  @@index([paidAt, status], map: "order_payments_paid_at_status_idx")
  @@map("order_payments")
}
```

### 3. Native Android Wi-Fi BSSID Anti-Spoofing Guard (`londri-staff/src/services/attendance.ts`)

```ts
export function normalizeBssid(value: string): string {
  const hex = value.replace(/[^0-9a-f]/gi, '').toUpperCase();
  return hex.length === 12 ? hex.match(/.{2}/g)!.join(':') : value.trim().toUpperCase();
}

export async function getWifiInfo(plugin: NativeWifiPlugin = NativeWifi): Promise<WifiInfo> {
  const info = await plugin.getWifiInfo();
  const ssid = info.ssid.trim().replace(/^"(.*)"$/, '$1');
  const bssid = normalizeBssid(info.bssid || '');
  const unavailableSsid = !ssid || ssid.toLowerCase() === '<unknown ssid>';
  const unavailableBssid = !bssid || bssid === '02:00:00:00:00:00';
  if (unavailableSsid || unavailableBssid) {
    throw new Error('Branch Wi-Fi telemetry unavailable; enable location permission and connect to branch Wi-Fi.');
  }
  return { ssid, bssid };
}
```
