const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const file of ['bitcore-lib.js', 'bitcore-lib.min.js']) {
  const sandbox = { crypto: webcrypto, console, TextEncoder, TextDecoder };
  sandbox.window = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'dist', file), 'utf8'), sandbox, { filename: file });
  const { Address, Networks, PrivateKey, Script } = sandbox.bitcore;
  const address = new PrivateKey().toAddress(Networks.mainnet);
  assert(Address.isValid(address.toString(), Networks.mainnet));
  assert.equal(Script.fromAddress(address).toAddress(Networks.mainnet).toString(), address.toString());
  assert.equal(vm.runInNewContext(`
    const pqKey = new bitcore.PQ.PrivateKey();
    const pqAddress = pqKey.toAddress(bitcore.Networks.regtest);
    const message = new TextEncoder().encode('Verge browser smoke test');
    const signature = pqKey.sign(message);
    bitcore.Address.isValid(pqAddress.toString(), bitcore.Networks.regtest) &&
      bitcore.Script.fromAddress(pqAddress).toAddress().toString() === pqAddress.toString() &&
      pqKey.toPublicKey().verify(message, signature);
  `, sandbox), true);
  console.log(file + ' passed legacy and PQ browser tests');
}
