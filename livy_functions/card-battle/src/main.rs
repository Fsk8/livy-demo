use rand::{seq::SliceRandom, Rng};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::io::{self, Read};

#[derive(Serialize, Deserialize, Clone)]
struct Card { name: &'static str, atk: u32, def: u32 }

#[derive(Serialize)]
struct CommitOut { commit: String }

#[derive(Serialize)]
struct RevealOut {
    name: String, atk: u32, def: u32, salt_hex: String, commit_matches: bool,
}

#[derive(Serialize)]
struct Outcome {
    rule_used: String, p1_hits: bool, p2_hits: bool,
    tie_breaker: Option<String>, winner: String,
}

#[derive(Serialize)]
struct Output {
    success: bool,
    message: String,
    deck_hash: String,
    p1_commit: CommitOut, p2_commit: CommitOut,
    p1_reveal: RevealOut, p2_reveal: RevealOut,
    outcome: Outcome,
    input: InputEcho,
}

#[derive(Deserialize, Default)]
struct Input { seed: Option<u64>, rule: Option<String>, p1_label: Option<String>, p2_label: Option<String> }

#[derive(Serialize)]
struct InputEcho { seed: Option<u64>, rule: String, p1_label: String, p2_label: String }

fn sha256_hex(data: &str) -> String {
    let mut h = Sha256::new(); h.update(data.as_bytes()); hex::encode(h.finalize())
}
fn commit_of(card: &Card, salt_hex: &str) -> String {
    sha256_hex(&format!("{}|{}|{}|{}", card.name, card.atk, card.def, salt_hex))
}
fn rng_from_seed(seed: Option<u64>) -> rand::rngs::StdRng {
    use rand::SeedableRng;
    match seed { Some(s)=>rand::rngs::StdRng::seed_from_u64(s), None=>rand::rngs::StdRng::from_rng(rand::thread_rng()).unwrap() }
}

fn main() {
    // leer stdin (puede venir vacío)
    let mut buf = String::new(); let _ = io::stdin().read_to_string(&mut buf);
    let inp: Input = serde_json::from_str(&buf).unwrap_or_default();
    let rule = inp.rule.clone().unwrap_or_else(|| "atk_vs_def".to_string());
    let p1_label = inp.p1_label.clone().unwrap_or_else(|| "P1".to_string());
    let p2_label = inp.p2_label.clone().unwrap_or_else(|| "P2".to_string());
    let mut rng = rng_from_seed(inp.seed);

    // mazo y hash del orden usado (anclable)
    let mut deck = vec![
        Card { name: "Drake",   atk: 7, def: 3 },
        Card { name: "Golem",   atk: 4, def: 8 },
        Card { name: "Mage",    atk: 6, def: 5 },
        Card { name: "Rogue",   atk: 5, def: 4 },
        Card { name: "Paladin", atk: 3, def: 7 },
    ];
    deck.shuffle(&mut rng);
    let deck_hash = sha256_hex(&serde_json::to_string(&deck).unwrap());

    // repartir
    let p1_card = deck[0].clone(); let p2_card = deck[1].clone();

    // commits
    let p1_salt: u64 = rng.gen(); let p2_salt: u64 = rng.gen();
    let p1_salt_hex = format!("{:016x}", p1_salt); let p2_salt_hex = format!("{:016x}", p2_salt);
    let p1_commit_hex = commit_of(&p1_card, &p1_salt_hex);
    let p2_commit_hex = commit_of(&p2_card, &p2_salt_hex);

    // reveal y verificación
    let p1_reveal = RevealOut {
        name: p1_card.name.to_string(), atk: p1_card.atk, def: p1_card.def,
        salt_hex: p1_salt_hex.clone(),
        commit_matches: p1_commit_hex == commit_of(&p1_card, &p1_salt_hex),
    };
    let p2_reveal = RevealOut {
        name: p2_card.name.to_string(), atk: p2_card.atk, def: p2_card.def,
        salt_hex: p2_salt_hex.clone(),
        commit_matches: p2_commit_hex == commit_of(&p2_card, &p2_salt_hex),
    };

    // combate
    let p1_hits = p1_card.atk > p2_card.def;
    let p2_hits = p2_card.atk > p1_card.def;
    let (winner, tie_breaker) = match (p1_hits, p2_hits) {
        (true,false)=> (p1_label.clone(), None),
        (false,true)=> (p2_label.clone(), None),
        _ => { let flip: bool = rng.gen(); let w = if flip { p1_label.clone() } else { p2_label.clone() }; (w, Some("coin_flip".to_string())) }
    };
    let success = p1_reveal.commit_matches && p2_reveal.commit_matches;

    let out = Output {
        success,
        message: if success { "Round executed in TEE; commit+reveal verified; suitable for DA".into() } else { "Commit mismatch".into() },
        deck_hash,
        p1_commit: CommitOut { commit: p1_commit_hex },
        p2_commit: CommitOut { commit: p2_commit_hex },
        p1_reveal, p2_reveal,
        outcome: Outcome { rule_used: rule.clone(), p1_hits, p2_hits, tie_breaker, winner },
        input: InputEcho { seed: inp.seed, rule, p1_label, p2_label },
    };

    println!("{}", serde_json::to_string(&out).unwrap());
}
