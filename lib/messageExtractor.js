/**
 * Service-specific message extractors for TEE function outputs
 * Extracts meaningful data from cleaned log messages
 */

/**
 * Extract meaningful data from service messages based on service type
 * @param {string} cleanMessage - Cleaned message from TEE function
 * @param {string} serviceType - Type of service
 * @param {boolean} isSuccess - Whether this was a successful response
 * @returns {Object} Extracted data with user-friendly message
 */
export function extractServiceMessage(cleanMessage, serviceType, isSuccess) {
  switch (serviceType) {
    case "sequence":
    case "next_number":
      return extractSequenceMessage(cleanMessage, isSuccess);

    case "time-aware":
      return extractTimeAwareMessage(cleanMessage, isSuccess);

    case "coin-toss":
      return extractCoinTossMessage(cleanMessage, isSuccess);

    case "price-feed":
      return extractPriceFeedMessage(cleanMessage, isSuccess);

    // Nota: card-battle se extrae desde JSON (ver funciones abajo).
    default:
      return {
        userFriendlyMessage: isSuccess
          ? "Operation completed successfully!"
          : "Operation failed",
        rawData: cleanMessage,
      };
  }
}

/**
 * Extract data from sequence/next_number service
 */
function extractSequenceMessage(cleanMessage, isSuccess) {
  if (isSuccess) {
    const successMatch = cleanMessage.match(
      /✅ Success! Number (\d+) is certified as correct/
    );
    if (successMatch) {
      return {
        userFriendlyMessage: `🎉 Correct! You got it right! The answer is indeed ${successMatch[1]}.`,
        number: parseInt(successMatch[1]),
        correct: true,
      };
    }
    return {
      userFriendlyMessage: "🎉 Correct! You got the right answer!",
      correct: true,
    };
  } else {
    const errorMatch = cleanMessage.match(
      /You've got the wrong number! Expected (\d+), got (\d+)/
    );
    if (errorMatch) {
      const expected = errorMatch[1];
      const actual = errorMatch[2];
      return {
        userFriendlyMessage: `Wrong answer! 🤔 Expected ${expected}, but you entered ${actual}. Try again!`,
        expected: parseInt(expected),
        actual: parseInt(actual),
        correct: false,
      };
    }
    return {
      userFriendlyMessage: "Incorrect answer! Try again!",
      correct: false,
    };
  }
}

/**
 * Extract data from time-aware service
 */
function extractTimeAwareMessage(cleanMessage, isSuccess) {
  if (isSuccess) {
    const successMatch = cleanMessage.match(
      /✅ Success! You correctly identified (\d+) minutes left/
    );
    if (successMatch) {
      return {
        userFriendlyMessage: `🎉 Correct! You calculated the time correctly! ${successMatch[1]} minutes remaining.`,
        minutes: parseInt(successMatch[1]),
        correct: true,
      };
    }
    return {
      userFriendlyMessage: "🎉 Correct! You calculated the time correctly!",
      correct: true,
    };
  } else {
    const errorMatch = cleanMessage.match(
      /Expected (\d+) minutes left, but you said (\d+)/
    );
    if (errorMatch) {
      const expected = errorMatch[1];
      const actual = errorMatch[2];
      return {
        userFriendlyMessage: `Wrong time calculation! ⏰ Expected ${expected} minutes, but you entered ${actual}. Try again!`,
        expected: parseInt(expected),
        actual: parseInt(actual),
        correct: false,
      };
    }
    return {
      userFriendlyMessage: "Incorrect time calculation! Try again!",
      correct: false,
    };
  }
}

/**
 * Extract data from coin-toss service
 */
function extractCoinTossMessage(cleanMessage, isSuccess) {
  if (isSuccess) {
    const winMatch = cleanMessage.match(
      /🎉 You WIN! Your guess '(\w+)' matches the server result '(\w+)'/
    );
    if (winMatch) {
      const guess = winMatch[1];
      const result = winMatch[2];
      return {
        userFriendlyMessage: `🎉 You Won! You guessed ${
          guess === "head" ? "heads" : "tails"
        } and the coin landed on ${result === "head" ? "heads" : "tails"}!`,
        userGuess: guess === "head" ? "heads" : "tails",
        coinResult: result === "head" ? "heads" : "tails",
        won: true,
      };
    }
    return { userFriendlyMessage: "🎉 You Won!", won: true };
  } else {
    const loseMatch = cleanMessage.match(
      /You LOSE! You guessed '(\w+)' but the coin landed on '(\w+)'/
    );
    if (loseMatch) {
      const guess = loseMatch[1];
      const result = loseMatch[2];
      return {
        userFriendlyMessage: `💔 You Lost! You guessed ${
          guess === "head" ? "heads" : "tails"
        } and the coin landed on ${result === "head" ? "heads" : "tails"}!`,
        userGuess: guess === "head" ? "heads" : "tails",
        coinResult: result === "head" ? "heads" : "tails",
        won: false,
      };
    }
    if (
      cleanMessage.includes("RA service execution failed") ||
      cleanMessage.includes("INVALID_PARAMS")
    ) {
      return {
        userFriendlyMessage: "💔 You Lost! The coin had other plans.",
        won: false,
      };
    }
    return {
      userFriendlyMessage: "💔 You Lost! Better luck next time!",
      won: false,
    };
  }
}

/**
 * Extract data from price-feed service
 */
function extractPriceFeedMessage(cleanMessage, isSuccess) {
  if (isSuccess) {
    try {
      const jsonMatch = cleanMessage.match(/JSON Output:\s*(\{[\s\S]*\})/);
      if (jsonMatch) {
        const jsonData = JSON.parse(jsonMatch[1]);
        return {
          userFriendlyMessage: `💰 Successfully fetched ${
            jsonData.symbol
          } price: $${
            jsonData.price_usd?.toLocaleString() || jsonData.raw_price
          }`,
          priceData: jsonData,
          symbol: jsonData.symbol,
          price: jsonData.price_usd || parseFloat(jsonData.raw_price),
          timestamp: jsonData.timestamp,
          source: jsonData.source,
          certified: jsonData.certified,
        };
      }
      const priceMatch = cleanMessage.match(/Price \(USD\): \$([0-9,]+\.?\d*)/);
      const symbolMatch = cleanMessage.match(/Symbol: ([A-Z-]+)/);
      if (priceMatch) {
        return {
          userFriendlyMessage: `💰 Successfully fetched price: $${priceMatch[1]}`,
          price: parseFloat(priceMatch[1].replace(/,/g, "")),
          symbol: symbolMatch ? symbolMatch[1] : "Unknown",
          certified: true,
        };
      }
    } catch {}
    return {
      userFriendlyMessage: "💰 Successfully fetched price data",
      certified: true,
    };
  } else {
    return {
      userFriendlyMessage: "Failed to fetch price data. Please try again.",
      certified: false,
    };
  }
}

/* ============================================================
 *  🔥 Card Battle helpers (desde el JSON de output)
 * ============================================================
 */

// Intenta parsear strings con JSON embebido
function tryParseJSON(x) {
  if (typeof x !== "string") return null;
  try {
    return JSON.parse(x);
  } catch {
    return null;
  }
}

// Busca un objeto "output" estructurado en varias rutas comunes
export function findStructuredOutput(response) {
  if (!response) return null;
  const candidates = [
    response.output,
    response.output?.output,
    response.output?.data,
    response.output?.result,
  ];

  for (const c of candidates) {
    if (!c) continue;
    if (typeof c === "object") return c;
    const parsed = tryParseJSON(c);
    if (parsed && typeof parsed === "object") return parsed;
  }
  return null;
}

// Normaliza distintas variantes de claves
function pick(obj, keys) {
  for (const k of keys) {
    if (obj && Object.prototype.hasOwnProperty.call(obj, k)) return obj[k];
  }
  return undefined;
}

/**
 * Extrae la info útil del servicio de cartas directamente
 * desde el JSON de output del TEE (tolerante a variantes).
 *
 * @param {Object} anyOutput - objeto de output ya localizado
 * @returns {Object|null} { p1, p2, winner, p1Hits, p2Hits, tieBreaker, deckHash }
 */
export function extractCardBattleFromOutput(anyOutput) {
  if (!anyOutput || typeof anyOutput !== "object") return null;

  const deckHash = pick(anyOutput, ["deck_hash", "deckHash"]);

  const p1r = pick(anyOutput, ["p1_reveal", "p1Reveal", "p1", "player1"]);
  const p2r = pick(anyOutput, ["p2_reveal", "p2Reveal", "p2", "player2"]);

  const outcome =
    pick(anyOutput, ["outcome", "result", "battle", "resolution"]) || {};

  const winner = pick(outcome, ["winner", "Winner", "victor"]);
  const p1Hits = !!pick(outcome, [
    "p1_hits",
    "p1Hits",
    "player1Hits",
    "p1_hits?",
  ]);
  const p2Hits = !!pick(outcome, [
    "p2_hits",
    "p2Hits",
    "player2Hits",
    "p2_hits?",
  ]);
  const tieBreaker = pick(outcome, ["tie_breaker", "tieBreaker", "tiebreaker"]);

  function normalizeReveal(r) {
    if (!r) return null;
    const name = pick(r, ["name", "card", "cardName"]) ?? "???";
    const atk = Number(pick(r, ["atk", "ATK", "attack", "Attack"]));
    const def = Number(pick(r, ["def", "DEF", "defense", "Defense"]));
    const ok = !!pick(r, ["commit_matches", "commitMatches", "commitOk"]);
    return { name, atk, def, ok };
  }

  const p1 = normalizeReveal(p1r);
  const p2 = normalizeReveal(p2r);

  if (!p1 || !p2 || winner == null) {
    // si falta algo crítico, devolvemos null para que la UI no renderice vacío
    return null;
  }

  return { p1, p2, winner, p1Hits, p2Hits, tieBreaker, deckHash };
}
