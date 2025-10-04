use serde::{Deserialize, Serialize};
use std::io::{self, Read};

#[derive(Deserialize, Default)]
struct Input {
    // params esperados: { "symbol": "BTC-USD" }  (opcional)
    symbol: Option<String>,
}

// por si alguna integración envolviera en { "params": { ... } }
#[derive(Deserialize)]
struct Wrapper {
    params: Option<Input>,
}

#[derive(Serialize)]
struct Out {
    success: bool,
    symbol: String,
    price: Option<String>,
    source: &'static str,
    message: String,
}

#[tokio::main]
async fn main() {
    // 1) Lee stdin completo (puede venir vacío en la consola)
    let mut buf = String::new();
    let _ = io::stdin().read_to_string(&mut buf);

    // 2) Intenta parsear como Wrapper, luego como Input, o default
    let input = parse_input(&buf);

    // 3) Normaliza símbolo (default BTC-USD)
    let mut sym = input.symbol.unwrap_or_else(|| "BTC-USD".to_string());
    sym = sym.trim().to_string();
    if let Some(pos) = sym.find(' ') {
        // quita adornos tipo " (default)"
        sym.truncate(pos);
    }
    if sym.is_empty() {
        sym = "BTC-USD".to_string();
    }

    // 4) Mapea pares comunes a CoinGecko
    //    (para demo, soportamos BTC-USD y ETH-USD; otros caen a BTC-USD)
    let (id, vs) = match sym.as_str() {
        "BTC-USD" | "BTCUSD" => ("bitcoin", "usd"),
        "ETH-USD" | "ETHUSD" => ("ethereum", "usd"),
        _ => ("bitcoin", "usd"),
    };

    // 5) Pide a CoinGecko (más permisivo que Coinbase)
    let url = format!(
        "https://api.coingecko.com/api/v3/simple/price?ids={id}&vs_currencies={vs}"
    );

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(8))
        .build()
        .unwrap();

    let out = match client.get(&url).send().await {
        Ok(resp) if resp.status().is_success() => {
            match resp.json::<serde_json::Value>().await {
                Ok(v) => {
                    let price = v.get(id)
                        .and_then(|m| m.get(vs))
                        .and_then(|x| x.as_f64())
                        .map(|n| n.to_string());
                    Out {
                        success: price.is_some(),
                        symbol: sym,
                        price,
                        source: "coingecko",
                        message: "OK".into(),
                    }
                }
                Err(e) => Out {
                    success: false,
                    symbol: sym,
                    price: None,
                    source: "coingecko",
                    message: format!("Invalid JSON from upstream: {e}"),
                },
            }
        }
        Ok(resp) => Out {
            success: false,
            symbol: sym,
            price: None,
            source: "coingecko",
            message: format!("Upstream status: {}", resp.status()),
        },
        Err(e) => Out {
            success: false,
            symbol: sym,
            price: None,
            source: "coingecko",
            message: format!("HTTP request failed: {e}"),
        },
    };

    // 6) SIEMPRE imprimir UN SOLO JSON
    println!("{}", serde_json::to_string(&out).unwrap());
}

fn parse_input(buf: &str) -> Input {
    if buf.trim().is_empty() {
        return Input::default();
    }
    // 1) { "params": { "symbol": "BTC-USD" } }
    if let Ok(w) = serde_json::from_str::<Wrapper>(buf) {
        if let Some(p) = w.params {
            return p;
        }
    }
    // 2) { "symbol": "BTC-USD" }
    if let Ok(i) = serde_json::from_str::<Input>(buf) {
        return i;
    }
    // 3) default si nada parsea
    Input::default()
}
