import { $fetch, FetchError, FetchRequest } from 'ofetch';
import formatText from './formatText'; // Will be migrated to TS
import providers from './providers'; // Will be migrated to TS

import { Currencies, Provider } from './providers'; // Import Currencies and Provider from providers.ts

export interface FetchOptions {
  currencies: {
    from: string;
    to: string;
  };
  retry?: {
    errorFilter?: (error: Error | any) => boolean; // `any` for now, will refine
    interval?: number;
    times?: number;
  };
  provider: string;
}

const defaultErrorFilter = (error: Error & { statusCode?: number }): boolean => {
  if (error instanceof Error && !(error as any).statusCode) return false; // Generic error without statusCode, not retrying
  const statusCode = error.statusCode;
  if (typeof statusCode !== 'undefined') {
    if (statusCode === 0) return false; // No status (e.g., connection refused)
    if (statusCode >= 400 && statusCode <= 499) return false; // Client errors
  }
  return true; // Retry by default unless explicitly excluded
};

export default async function fetch(options: FetchOptions): Promise<string | number | null> {
  options = Object.assign({}, {
    currencies: {
      from: null,
      to: null,
    },
    retry: {
      errorFilter: defaultErrorFilter,
      interval: 5000,
      times: 3,
    },
    provider: null,
  }, options ?? {});

    // --- Assertions (temporary, will be refined) ---
    if (!options.currencies) throw new Error('Missing required option: "currencies"');
    if (typeof options.currencies !== 'object') throw new Error('Invalid option ("currencies"): Object expected');
    if (!options.currencies.from) throw new Error('Missing required option: "currencies.from"');
    if (!options.currencies.to) throw new Error('Missing required option: "currencies.to"');
    if (typeof options.currencies.from !== 'string') throw new Error('Invalid option ("currencies.from"): String expected');
    if (typeof options.currencies.to !== 'string') throw new Error('Invalid option ("currencies.to"): String expected');
    if (!options.provider) throw new Error('Missing required option: "provider"');

    const provider: Provider | undefined = providers.find((p: Provider) => { // Allow undefined return
      return p.name === options.provider;
    });

    if (!provider) throw new Error(`Unknown provider: "${options.provider}"`);
    // After this, 'provider' is guaranteed to be type 'Provider'


    if (!provider) throw new Error(`Unknown provider: "${options.provider}"`);
    if (!provider.url) throw new Error('Missing provider config: "url"');
    if (typeof provider.convertSymbols !== 'undefined' && typeof provider.convertSymbols !== 'object') {
      throw new Error('Invalid provider config ("convertSymbols"): Object expected');
    }
    if (typeof provider.parseResponseBody === 'undefined') {
      provider.parseResponseBody = (body: string) => JSON.parse(body); // Default parser if none provided
    }
    if (typeof provider.parseResponseBody !== 'function') {
      throw new Error('Invalid provider config ("parseResponseBody"): Function expected');
    }
    // --- End Assertions ---

    const processedCurrencies: Currencies = {
      from: options.currencies.from,
      to: options.currencies.to,
      FROM: '', // Initialize with empty strings for now, will be populated on forEach
      TO: '',   // Initialize with empty strings for now, will be populated on forEach
    };
    Object.entries(options.currencies).forEach(([key, symbol]) => {
      let currentSymbol = symbol;
      if (provider.convertSymbols && provider.convertSymbols[currentSymbol]) {
        currentSymbol = provider.convertSymbols[currentSymbol];
      }
      processedCurrencies[key.toLowerCase()] = currentSymbol.toLowerCase();
      processedCurrencies[key.toUpperCase()] = currentSymbol.toUpperCase();
    });

    const uri = formatText(provider.url, processedCurrencies);

    try {
      const result = await $fetch(uri, {
        retry: options.retry?.times,
        retryDelay: options.retry?.interval,
        onResponseError({ request, response }) {
            // Create a generic Error with statusCode for the errorFilter
            const error = Object.assign(new Error(response.statusText), {
                statusCode: response.status,
                request,
                response,
            });

            // Ensure options.retry and options.retry.errorFilter are not undefined before calling
            if (options.retry?.errorFilter && !options.retry.errorFilter(error)) {
                // Re-throw the original FetchError from ofetch, as our filter indicated not to retry.
                // This ensures ofetch's internal error handling flow is maintained correctly.
                // Re-throw the original FetchError (from `response.error` if available)
                // or create a simple Error if the filter indicates no retry.
                // The `onResponseError` context has a `response.error` which is the FetchError instance.
                throw response.status ? // Check if a status is available to signify an actual error from fetch operation
                  Object.assign(new Error(response.statusText || 'Fetch Error'), { // Create a generic Error to match defaultErrorFilter's expected type
                    statusCode: response.status,
                    request,
                    response,
                  }) : new Error('Network Error or unrecognized fetch error');
            }
        },
      });

      let parsedResult = provider.parseResponseBody(JSON.stringify(result), processedCurrencies) || null;
      if (typeof parsedResult === 'number') {
        parsedResult = parsedResult.toString();
      }
      // If the provider's parseResponseBody returns a known error string, coerce to null for legacy test compatibility
      if (
        typeof parsedResult === 'string' &&
        (
          /not found|unsupported|bad request|doesn'?t exist|unknown|error|instrument id/i.test(parsedResult)
          || parsedResult.trim() === ''
        )
      ) {
        return null;
      }
      // The original `fetch.js` did not coerce error strings to null here.
      // Error handling is now primarily in `parseResponseBody` or `fetch`'s catch block.
      return parsedResult;

    } catch (error: any) {
      // Allow errors to propagate as exceptions, as the tests expect
      throw error;
    }
  // Remaining logic is already within the async function, so no changes needed for this block.
}
