const { ethers } = require("ethers");
const fs = require("fs");

async function main() {
  // Connect to the local geth node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

  // Admin wallet (which has ETH and owns the contract)
  const adminPrivateKey = "0xd062a84dd60202286611e24d37f137d968429a63925ebdbc5a2e47317ae1f346";
  const adminWallet = new ethers.Wallet(adminPrivateKey, provider);

  // Generate a brand new random account
  const newWallet = ethers.Wallet.createRandom();
  console.log("=== NEW ACCOUNT DETAILS ===");
  console.log("Address:", newWallet.address);
  console.log("Private Key:", newWallet.privateKey);

  // Fund the new account with 10 ETH
  console.log("\nFunding new account with 10 ETH...");
  const tx1 = await adminWallet.sendTransaction({
    to: newWallet.address,
    value: ethers.parseEther("10.0")
  });
  await tx1.wait();
  console.log("Funding complete! Tx Hash:", tx1.hash);

  // Authorize the new account on the smart contract
  const contractAddress = "0xA38273cD18Ab69D77F007CD3A6c2621963532dd1";
  const abi = [
    "function authorizeIssuer(address issuer) external",
    "function authorizedIssuers(address) view returns (bool)"
  ];
  const contract = new ethers.Contract(contractAddress, abi, adminWallet);

  console.log("\nAuthorizing new account to issue records...");
  const tx2 = await contract.authorizeIssuer(newWallet.address);
  await tx2.wait();
  console.log("Authorization complete! Tx Hash:", tx2.hash);

  const isAuth = await contract.authorizedIssuers(newWallet.address);
  console.log("Is the new account an authorized issuer?", isAuth);
}

main().catch(console.error);
