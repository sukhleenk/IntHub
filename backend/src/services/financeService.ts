import axios from 'axios';
import { withRetry } from '../utils/retry';
import { NormalizedRecord } from '../types';

const BASE_URL = 'https://www.alphavantage.co/query';

interface GlobalQuoteResponse {
  'Global Quote': {
    '01. symbol': string;
    '05. price': string;
    '09. change': string;
    '10. change percent': string;
    '07. latest trading day': string;
    '06. volume': string;
    '02. open': string;
    '03. high': string;
    '04. low': string;
  };
}

export async function fetchFinanceData(
  apiKey: string,
  symbols: string[]
): Promise<{ raw: GlobalQuoteResponse; normalized: NormalizedRecord }[]> {
  const results: { raw: GlobalQuoteResponse; normalized: NormalizedRecord }[] = [];

  for (const symbol of symbols) {
    const raw = await withRetry(
      async () => {
        const res = await axios.get<GlobalQuoteResponse>(BASE_URL, {
          params: { function: 'GLOBAL_QUOTE', symbol, apikey: apiKey },
          timeout: 10000,
        });

        if (!res.data['Global Quote'] || !res.data['Global Quote']['05. price']) {
          throw new Error(`No data returned for symbol: ${symbol}`);
        }

        return res.data;
      },
      `finance:${symbol}`,
      { maxAttempts: 3, baseDelayMs: 3000 }
    );

    const quote = raw['Global Quote'];
    const price = parseFloat(quote['05. price']);
    const change = parseFloat(quote['09. change']);
    const changePercent = quote['10. change percent'].replace('%', '');

    const normalized: NormalizedRecord = {
      title: quote['01. symbol'],
      value: price,
      unit: 'USD',
      category: 'finance',
      timestamp: new Date(quote['07. latest trading day']).toISOString(),
      metadata: {
        change,
        changePercent: parseFloat(changePercent),
        volume: parseInt(quote['06. volume'], 10),
        open: parseFloat(quote['02. open']),
        high: parseFloat(quote['03. high']),
        low: parseFloat(quote['04. low']),
      },
    };

    results.push({ raw, normalized });
  }

  return results;
}
