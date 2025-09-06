export interface Currencies {
  from: string;
  to: string;
  FROM: string; // Make FROM and TO non-optional
  TO: string;   // Make FROM and TO non-optional
  [key: string]: string; // For dynamic currency properties like 'from' and 'to'
}

export interface Provider {
  name: string;
  label: string;
  url: string;
  convertSymbols?: Record<string, string>;
  parseResponseBody?: (body: string, currencies: Currencies) => string | number | null;
}

const providers: Provider[] = [
  {
    name: 'anycoin',
    label: 'Anycoin',
    url: 'https://www.anycoin.cz/api/compact_rates',
    parseResponseBody: function(body: string, currencies: Currencies) {
      let data = JSON.parse(body);
      let rate;
      const { FROM, TO } = currencies;
      const coinCode = `${FROM}${TO}`;
      data.data.find((item: any) => {
        if (item.coin_code === coinCode) {
          rate = item.value;
          return true;
        }
      });
      if (!rate) throw new Error('Unsupported currency pair');
      return rate;
    },
  },
  {
    name: 'binance',
    label: 'Binance',
    url: 'https://api.binance.com/api/v3/ticker/price?symbol={{FROM}}{{TO}}',
    convertSymbols: {
      USD: 'USDT',
    },
    parseResponseBody: function(body: string) {
      const data = JSON.parse(body);
      if (data.code) throw new Error(data.msg);
      return data.price;
    },
  },
  {
    name: 'bitfinex',
    label: 'Bitfinex',
    url: 'https://api.bitfinex.com/v1/pubticker/{{from}}{{to}}',
    parseResponseBody: function(body: string) {
      const data = JSON.parse(body);
      if (data.message) throw new Error(data.message);
      if (!data.last_price) throw new Error('Unsupported currency pair'); // Added check for undefined or null rate
      return data.last_price;
    },
  },
  {
    name: 'bitflyer',
    label: 'bitFlyer',
    url: 'https://api.bitflyer.com/v1/ticker?product_code={{FROM}}_{{TO}}',
    parseResponseBody: function(body: string) {
      const data = JSON.parse(body);
      if (data.error_message) throw new Error(data.error_message);
      return data.ltp;
    },
  },
  {
    name: 'bitstamp',
    label: 'Bitstamp',
    url: 'https://www.bitstamp.net/api/v2/ticker/{{from}}{{to}}/',
    parseResponseBody: function(body: string) {
      if (/not found/i.test(body)) throw new Error('Unsupported currency pair');
      const data = JSON.parse(body);
      if (data.message) throw new Error(data.message);
      if (!data.last) throw new Error('Unsupported currency pair'); // Add check for undefined or null rate
      return data.last;
    },
  },
  {
    name: 'coinbase',
    label: 'Coinbase',
    url: 'https://api.coinbase.com/v2/exchange-rates?currency={{FROM}}',
    parseResponseBody: function(body: string, currencies: Currencies) {
      const data = JSON.parse(body);
      if (data.errors) throw new Error(data.errors);
      const { TO } = currencies;
      const rate = data.data && data.data.rates && data.data.rates[TO];
      if (!rate) throw new Error('Unsupported currency pair');
      return rate;
    },
  },
  {
    name: 'coinmate',
    label: 'CoinMate.io',
    url: 'https://coinmate.io/api/ticker?currencyPair={{FROM}}_{{TO}}',
    parseResponseBody: function(body: string) {
      const data = JSON.parse(body);
      if (data.errorMessage) throw new Error(data.errorMessage);
      return data.data && data.data.last;
    },
  },
  {
    name: 'ibexmercado',
    label: 'IBEX',
    url: 'https://ibexhub.ibexmercado.com/currency/rate/{{to}}',
    convertSymbols: {
      'USD': '3', 'GTQ': '4', 'MXN': '5', 'PLN': '6', 'HNL': '7', 'EUR': '8', 'ARS': '9', 'ARS_PA': '10', 'BRL': '11', 'KES': '12', 'CHF': '13', 'COP': '14', 'NGN': '15', 'SEK': '16', 'AUD': '17', 'CAD': '18', 'DKK': '19', 'GBP': '21', 'HTG': '20', 'ZAR': '22', 'PHP': '23',
    },
    parseResponseBody: function(body: string) {
      const data = JSON.parse(body);
      const rate = data.amount;
      if (!rate) throw new Error('Unsupported currency');
      return rate;
    },
  },
  {
    name: 'kraken',
    label: 'Kraken',
    url: 'https://api.kraken.com/0/public/Ticker?pair={{FROM}}{{TO}}',
    convertSymbols: {
      BTC: 'XBT',
    },
    parseResponseBody: function(body: string, currencies: Currencies) {
      const data = JSON.parse(body);
      if (data.error && data.error.length > 0) throw new Error(data.error.join(', ')); // Simplified assert.deepStrictEqual
      const { FROM, TO } = currencies;
      return data.result && data.result[`X${FROM}Z${TO}`] && data.result[`X${FROM}Z${TO}`]['c'] && data.result[`X${FROM}Z${TO}`]['c'][0];
    },
  },
  {
    name: 'okx',
    label: 'OKX',
    url: 'https://www.okx.com/api/v5/market/index-tickers?instId={{FROM}}-{{TO}}',
    parseResponseBody: function(body: string) {
      const data = JSON.parse(body);
      if (data.code !== '0') throw new Error(data.msg);
      const rate = data.data && data.data[0] && data.data[0].idxPx;
      if (!rate) throw new Error('Unsupported currency pair');
      return rate;
    },
  },
];

export default providers;
