use rand::Rng;
use serde::{Deserialize, Serialize};
use std::io::{self, Read};

#[derive(Deserialize)]
struct Input {
    // params desde el front: { "choice": "head" | "tail" }
    choice: String,
}

#[derive(Serialize)]
struct Output {
    success: bool,
    user_guess: String,
    random_number: u32,
    server_result: String,
    message: String,
}

fn normalize_choice(s: &str) -> Option<&'static str> {
    match s.to_ascii_lowercase().as_str() {
        "head" | "heads" => Some("head"),
        "tail" | "tails" => Some("tail"),
        _ => None,
    }
}

fn main() {
    // 1) leer JSON de stdin (lo entrega Livy)
    let mut buf = String::new();
    if let Err(e) = io::stdin().read_to_string(&mut buf) {
        let out = Output {
            success: false,
            user_guess: String::new(),
            random_number: 0,
            server_result: String::new(),
            message: format!("Failed to read stdin: {e}"),
        };
        println!("{}", serde_json::to_string(&out).unwrap());
        return;
    }

    let parsed: Input = match serde_json::from_str(&buf) {
        Ok(v) => v,
        Err(e) => {
            let out = Output {
                success: false,
                user_guess: String::new(),
                random_number: 0,
                server_result: String::new(),
                message: format!("Invalid JSON input: {e}"),
            };
            println!("{}", serde_json::to_string(&out).unwrap());
            return;
        }
    };

    let Some(user_guess_norm) = normalize_choice(&parsed.choice) else {
        let out = Output {
            success: false,
            user_guess: parsed.choice,
            random_number: 0,
            server_result: String::new(),
            message: "choice must be 'head' or 'tail'".to_string(),
        };
        println!("{}", serde_json::to_string(&out).unwrap());
        return;
    };

    // 2) RNG y resultado
    let mut rng = rand::thread_rng();
    let random_number: u32 = rng.gen();
    let server_result = if random_number % 2 == 0 { "head" } else { "tail" };

    // 3) armar salida (sin asserts, sin prints extra)
    let win = user_guess_norm == server_result;
    let message = if win {
        format!("You WIN! '{}' == '{}'", user_guess_norm, server_result)
    } else {
        format!("You LOSE! You guessed '{}' but it was '{}'", user_guess_norm, server_result)
    };

    let out = Output {
        success: win,
        user_guess: user_guess_norm.to_string(),
        random_number,
        server_result: server_result.to_string(),
        message,
    };

    // 4) imprimir SOLO JSON (una línea)
    println!("{}", serde_json::to_string(&out).unwrap());
}
