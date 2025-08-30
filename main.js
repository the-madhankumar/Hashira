const fs = require("fs");

// -------- Parse numbers with explicit base --------
function parseNumber(base, value) {
  return parseInt(value, parseInt(base));
}

// -------- Fast exponentiation (modular power) --------
function modPow(base, exp, mod) {
  let res = 1n;
  let b = BigInt(base % mod);
  let e = BigInt(exp);
  let m = BigInt(mod);
  while (e > 0) {
    if (e & 1n) res = (res * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return res;
}

// -------- Lagrange interpolation at x=0 --------
function lagrangeInterpolateSecret(shares, k, prime) {
  let secret = 0n;
  let P = BigInt(prime);

  for (let i = 0; i < k; i++) {
    let xi = BigInt(shares[i][0]);
    let yi = BigInt(shares[i][1]);

    let num = 1n, den = 1n;
    for (let j = 0; j < k; j++) {
      if (i === j) continue;
      let xj = BigInt(shares[j][0]);
      num = (num * ((-xj + P) % P)) % P;     // (0 - xj)
      den = (den * ((xi - xj + P) % P)) % P; // (xi - xj)
    }

    // Fermat’s little theorem for modular inverse
    let inv = modPow(den, P - 2n, P);
    let term = (yi * num) % P;
    term = (term * inv) % P;
    secret = (secret + term) % P;
  }
  return (secret + P) % P;
}

// -------- MAIN --------
if (process.argv.length < 3) {
  console.error(`Usage: node shamir.js <json_file>`);
  process.exit(1);
}

const filePath = process.argv[2];
const raw = fs.readFileSync(filePath, "utf8");
const data = JSON.parse(raw);

const n = data.keys.n;
const k = data.keys.k;
console.log(`n=${n} k=${k}`);

// Collect shares from keys (ignoring "keys" object)
let shares = [];
for (const key in data) {
  if (key === "keys") continue;
  const base = data[key].base;
  const value = data[key].value;
  const x = parseInt(key, 10);          // the JSON key is x
  const y = parseNumber(base, value);   // convert value according to its base
  shares.push([x, y]);
}

console.log("Parsed shares:", shares);

const prime = 7919; // must be > all values
const secret = lagrangeInterpolateSecret(shares, k, prime);

console.log(`Reconstructed secret = ${secret}`);

console.log("Checking shares:");
for (let sh of shares) {
  console.log(`Share (x=${sh[0]}, y=${sh[1]}) read OK`);
}
