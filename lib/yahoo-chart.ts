// The network call behind /api/indicators: a year of daily bars from Yahoo's chart API.

const YAHOO_HOSTS = ["query1.finance.yahoo.com", "query2.finance.yahoo.com"];

// Always a fresh call to Yahoo. The Next data cache used to sit here (revalidate: 300), and it is stale-while-
// revalidate: a scan that calls once or twice a day got the copy from the previous call, and when the background
// refresh failed (Yahoo throttles cloud IPs) the old closes kept being served for days, with no error anywhere.
// A refused or failed call is retried once on Yahoo's second host; if both fail the caller gets a 502, never old data.
export async function fetchDailyChart(yahooSymbol: string): Promise<Response> {
    let last: Response | undefined;
    let lastError: unknown;
    for (const host of YAHOO_HOSTS) {
        try {
            const res = await fetch(
                `https://${host}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=1y`,
                { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store", signal: AbortSignal.timeout(8000) },
            );
            if (res.ok || res.status === 404) return res;
            console.warn("Indicators upstream answered", res.status, host, yahooSymbol);
            last = res;
        } catch (e) {
            console.warn("Indicators upstream failed", host, yahooSymbol, e);
            lastError = e;
        }
    }
    if (last) return last;
    throw lastError;
}
