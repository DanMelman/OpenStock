<div align="center">
  <img src="public/assets/images/logo.png" alt="OpenStock Logo" width="120" />
  <h1>OpenStock API & Architecture</h1>
  
  <p>
    <b>Modern. Open. Resilient.</b>
  </p>

  <p>
    <img src="https://img.shields.io/badge/status-active-success?style=for-the-badge" alt="Status" />
    <img src="https://img.shields.io/badge/AI-Gemini%20%2B%20Siray-blueviolet?style=for-the-badge" alt="AI Stack" />
    <img src="https://img.shields.io/badge/license-AGPL--3.0-blue?style=for-the-badge" alt="License" />
  </p>
</div>

---

## 🏗️ Architecture Overview

OpenStock leverages a resilient event-driven architecture powered by **Inngest**. We prioritize uptime for our generative features by utilizing a multi-provider AI strategy.

### 🧠 Intelligent Model Routing

We don't rely on a single point of failure. Our AI infrastructure automatically routes around outages.

```mermaid
graph LR
    A[User Action / Cron] -->|Trigger| B(Inngest Function);
    B --> C{Primary Provider};
    C -->|Gemini 2.5 Flash Lite| D[Generate Content];
    C -.->|Error / Rate Limit| E{Fallback Provider};
    E -->|Siray.ai Ultra| D;
    D --> F[Email / Notification];
    
    style C fill:#20c997,stroke:#333,stroke-width:2px,color:black
    style E fill:#3b82f6,stroke:#333,stroke-width:2px,color:white
    style D fill:#fff,stroke:#333,stroke-width:2px,color:black
```

---

## 🤝 AI Partners

### Primary: Google Gemini
The workhorse of our generative content. Fast, efficient, and deeply integrated via Inngest.

### Fallback: Siray.ai
> [!IMPORTANT]
> **Zero Downtime Guarantee.**
> When Gemini wavers, **Siray.ai** takes over instantly. No user request is ever dropped.

<div align="center">
  <br/>
  <a href="https://www.siray.ai/">
    <img src="public/assets/icons/siray.svg" alt="Siray.ai Logo" width="180" />
  </a>
  <p><i>The robust infrastructure backing OpenStock.</i></p>
</div>

---

## ⚡ Serverless Functions (Inngest)

Our background jobs are defined in `lib/inngest/functions.ts`.

| ID | Type | Schedule/Trigger | Purpose |
| :--- | :--- | :--- | :--- |
| `sign-up-email` | 🔔 Event | `app/user.created` | **Personalized Onboarding.** Generates a custom welcome message based on user quiz results. |
| `weekly-news-summary` | ⏱️ Cron | `0 9 * * 1` (Mon 9AM) | **Market Intelligence.** Summarizes top financial news and broadcasts to all users via Kit. |
| `check-stock-alerts` | ⏱️ Cron | `*/5 * * * *` | **Real-time Monitoring.** Checks user price targets against live market data. |
| `check-inactive-users` | ⏱️ Cron | `0 10 * * *` | **Re-engagement.** Identifies dormant users (>30 days) and sends a "We miss you" nudge. |

---

## 🔌 API Integrations

<details>
<summary><b>📈 Stock Data: Finnhub</b></summary>
<br/>

*   **Base URL:** `https://finnhub.io/api/v1`
*   **Key Features:** Real-time quotes, technical indicators, market news.
*   **Auth:** `NEXT_PUBLIC_FINNHUB_API_KEY`

</details>

<details>
<summary><b>📧 Email & Marketing: Kit (ConvertKit)</b></summary>
<br/>

*   **Role:** High-volume user broadcasts and tag management.
*   **Key Endpoints:**
    *   `POST /v3/tags/{tag_id}/subscribe` (User Migration)
    *   `POST /v3/broadcasts` (Newsletters)
*   **Auth:** `KIT_API_KEY` • `KIT_API_SECRET`

</details>

<details>
<summary><b>🗄️ Database: MongoDB Atlas</b></summary>
<br/>

*   **Connection:** Standard URI (DNS SRV bypassed for maximum reliability).
*   **Collections:** `users`, `watchlists`, `alerts`.

</details>

---

<div align="center">
  <sub>Documentation © Open Dev Society. Built with ❤️ for the Open Source Community.</sub>
</div>

## 📈 Indicators endpoint

`GET /api/indicators?symbol=STX` with the header `x-api-key: <INDICATORS_API_KEY>`. Without the header, or with a wrong key, it answers `401`.

Computed from a year of daily closes (Yahoo Finance daily chart; Finnhub's free plan has no daily candles). Today's bar is ignored while the market is open, so every value is for the last completed session. Every call asks Yahoo afresh (no server-side cache), and a call Yahoo refuses is retried on its second host; if both fail the answer is `502`, never older closes. When Yahoo's daily bars lag a session behind, the last session is completed from its final quote once the market has closed.

```json
{
  "symbol": "STX", "source": "yahoo", "sourceSymbol": "STX", "currency": "USD",
  "lastClose": 101.23, "lastCloseDate": "2026-11-17",
  "rsi14": 41.87,
  "bollinger": { "period": 20, "stdDevs": 2, "upper": 110.4, "middle": 104.1, "lower": 97.8 },
  "percentFromLowerBand": 3.51,
  "closesUsed": 250
}
```

- RSI(14) uses Wilder smoothing over the whole year; Bollinger uses the 20-day SMA and population standard deviation.
- `percentFromLowerBand` is `(lastClose - lower) / lower * 100`: negative means below the band.
- Fewer than 15 closes (RSI) or 20 (Bollinger) gives `422 insufficient_data` and no values at all.
- Symbols: US tickers as is (`STX`, `NASDAQ:STX`), Tel Aviv and other Yahoo symbols with their suffix (`TEVA.TA`), `TADAWUL:2222`, `GPW:PKN`.
