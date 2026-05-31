const fs = require('fs');
const solc = require('solc');
const ethers = require('ethers');

async function main() {
  // 1. Compile Contract
  console.log("Compiling contract...");
  const source = fs.readFileSync('contracts/EduRecords.sol', 'utf8');

  const input = {
    language: 'Solidity',
    sources: {
      'EduRecords.sol': {
        content: source,
      },
    },
    settings: {
      evmVersion: "paris",
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode'],
        },
      },
    },
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input)));
  if (output.errors) {
    let hasError = false;
    output.errors.forEach(err => {
      console.error(err.formattedMessage);
      if (err.severity === 'error') hasError = true;
    });
    if (hasError) process.exit(1);
  }

  const contractFile = output.contracts['EduRecords.sol']['EduRecords'];
  const abi = contractFile.abi;
  const bytecode = contractFile.evm.bytecode.object;

  // 2. Connect to Geth and Deploy
  console.log("Connecting to local Geth network...");
  // Using ethers v6 JsonRpcProvider
  const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');

  const accounts = await provider.listAccounts();
  const deployer = accounts[0]; // The unlocked account
  console.log("Deployer account:", deployer.address);

  const factory = new ethers.ContractFactory(abi, bytecode, await provider.getSigner(deployer.address));
  console.log("Deploying...");
  
  // Try sending the transaction since account is unlocked
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  
  const address = await contract.getAddress();
  console.log("Contract deployed at:", address);

  // 3. Save ABI and Address
  const data = {
    address: address,
    abi: abi
  };
  fs.writeFileSync('../contractData.json', JSON.stringify(data, null, 2));
  console.log("contractData.json saved.");
}

main().catch(console.error);
